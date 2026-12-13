import { Actor, createTestContext, TestContext } from './helpers';

describe('bookings', () => {
  let ctx: TestContext;
  let admin: Actor;
  let user: Actor;
  let eventId: number;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await ctx.createAdmin();
    user = await ctx.registerUser();
    ({ id: eventId } = await ctx.createEvent(admin, { price: 499.99, seatsAvailable: 10 }));
  });
  afterEach(() => ctx.dispose());

  const book = (actor: Actor, tickets: unknown, id = eventId) =>
    ctx.api().post(`/api/events/${id}/book`).set(ctx.bearer(actor)).send({ tickets });
  const cancel = (actor: Actor, bookingId: number) =>
    ctx.api().post(`/api/bookings/${bookingId}/cancel`).set(ctx.bearer(actor));
  const seatsLeft = async (id = eventId) =>
    (await ctx.api().get(`/api/events/${id}`).set(ctx.bearer(user))).body.seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('stores a confirmed booking and reduces the seats available', async () => {
      const res = await book(user, 3);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: user.id,
        eventId,
        tickets: 3,
        unitPrice: 499.99,
        totalPrice: 1499.97,
        status: 'confirmed',
        bookedAt: '2030-01-01T10:00:00.000Z',
      });
      expect(await seatsLeft()).toBe(7);
    });

    it('lets the last seats be booked, then reports the event as sold out', async () => {
      expect((await book(user, 10)).status).toBe(201);
      expect(await seatsLeft()).toBe(0);

      const res = await book(user, 1);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SOLD_OUT');
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      const res = await book(user, 11);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
      expect(res.body.error.message).toContain('10');
      expect(await seatsLeft()).toBe(10);
    });

    it.each([[0], [-2], [1.5], ['2'], [null], [undefined], [NaN]])(
      'rejects tickets = %p and leaves seats unchanged',
      async (tickets) => {
        const res = await book(user, tickets);

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('INVALID_TICKET_COUNT');
        expect(await seatsLeft()).toBe(10);
      },
    );

    it('rejects booking an event that has already started', async () => {
      ctx.setNow('2030-01-08T18:00:00.000Z'); // exactly at start time counts as started
      const res = await book(user, 1);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await book(user, 1, 9999)).status).toBe(404);
    });

    it('requires authentication', async () => {
      const res = await ctx.api().post(`/api/events/${eventId}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('never oversells when requests race for the last seats', async () => {
      const others = await Promise.all(
        [1, 2, 3, 4, 5].map((n) => ctx.registerUser(`buyer${n}@example.com`)),
      );
      const results = await Promise.all(others.map((buyer) => book(buyer, 3)));

      const confirmed = results.filter((r) => r.status === 201).length;
      expect(confirmed).toBe(3); // 3 x 3 = 9 of 10 seats
      expect(await seatsLeft()).toBe(1);
    });

    it('keeps the old total when the price changes after booking', async () => {
      const booking = await book(user, 2);
      await ctx
        .api()
        .put(`/api/events/${eventId}`)
        .set(ctx.bearer(admin))
        .send({ price: 1000 });

      const mine = await ctx.api().get('/api/bookings/me').set(ctx.bearer(user));
      expect(mine.body[0].id).toBe(booking.body.id);
      expect(mine.body[0].totalPrice).toBe(999.98);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the caller's bookings, newest first, with event details", async () => {
      const other = await ctx.registerUser('other@example.com');
      const first = await book(user, 1);
      ctx.setNow('2030-01-02T10:00:00.000Z');
      const second = await book(user, 2);
      await book(other, 1);

      const res = await ctx.api().get('/api/bookings/me').set(ctx.bearer(user));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { id: number }) => b.id)).toEqual([second.body.id, first.body.id]);
      expect(res.body[0].event).toMatchObject({ id: eventId, name: 'Rock Night' });
    });

    it('returns an empty list for a user with no bookings', async () => {
      const res = await ctx.api().get('/api/bookings/me').set(ctx.bearer(user));
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('marks the booking cancelled and returns its tickets to the event', async () => {
      const booking = await book(user, 4);
      expect(await seatsLeft()).toBe(6);

      ctx.setNow('2030-01-02T09:00:00.000Z');
      const res = await cancel(user, booking.body.id);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: 'cancelled',
        cancelledAt: '2030-01-02T09:00:00.000Z',
      });
      expect(await seatsLeft()).toBe(10);
    });

    it('cannot be done twice, and seats are only returned once', async () => {
      const booking = await book(user, 4);
      await cancel(user, booking.body.id);
      const again = await cancel(user, booking.body.id);

      expect(again.status).toBe(409);
      expect(again.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seatsLeft()).toBe(10);
    });

    it("forbids cancelling someone else's booking", async () => {
      const other = await ctx.registerUser('other@example.com');
      const booking = await book(user, 2);
      const res = await cancel(other, booking.body.id);

      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(8);
    });

    it('forbids even admins from cancelling a booking that is not theirs', async () => {
      const booking = await book(user, 2);
      expect((await cancel(admin, booking.body.id)).status).toBe(403);
    });

    it('rejects cancelling once the event has started', async () => {
      const booking = await book(user, 2);
      ctx.setNow('2030-01-08T18:00:01.000Z');
      const res = await cancel(user, booking.body.id);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft()).toBe(8);
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(user, 9999)).status).toBe(404);
    });
  });

  describe('seat bookkeeping across booking, cancelling and adding seats', () => {
    it('stays consistent', async () => {
      const a = await book(user, 6); // 4 left
      await ctx
        .api()
        .post(`/api/events/${eventId}/add-seats`)
        .set(ctx.bearer(admin))
        .send({ seats: 20 }); // 24
      await book(user, 4); // 20
      await cancel(user, a.body.id); // 26

      expect(await seatsLeft()).toBe(26);
    });
  });
});
