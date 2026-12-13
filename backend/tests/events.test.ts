import { createTestContext, TestContext, Actor } from './helpers';

describe('events', () => {
  let ctx: TestContext;
  let admin: Actor;
  let user: Actor;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await ctx.createAdmin();
    user = await ctx.registerUser();
  });
  afterEach(() => ctx.dispose());

  const newEvent = {
    code: 'evt-100',
    name: 'Jazz Evening',
    venue: 'Blue Room',
    category: 'Concert',
    startsAt: '2030-02-01T19:00:00.000Z',
    price: 999.5,
    seatsAvailable: 40,
  };

  describe('POST /api/events', () => {
    it('lets an admin create an event, normalising code and category', async () => {
      const res = await ctx.api().post('/api/events').set(ctx.bearer(admin)).send(newEvent);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        code: 'EVT-100',
        category: 'concert',
        price: 999.5,
        seatsAvailable: 40,
      });
    });

    it('forbids regular users', async () => {
      const res = await ctx.api().post('/api/events').set(ctx.bearer(user)).send(newEvent);
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code, ignoring case', async () => {
      await ctx.createEvent(admin, { code: 'EVT-100' });
      const res = await ctx.api().post('/api/events').set(ctx.bearer(admin)).send(newEvent);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
      expect(res.body.error.message).toContain('EVT-100');
    });

    it('rejects an event that starts in the past', async () => {
      const res = await ctx
        .api()
        .post('/api/events')
        .set(ctx.bearer(admin))
        .send({ ...newEvent, startsAt: '2029-12-31T10:00:00.000Z' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_IN_PAST');
    });

    it.each([
      ['a negative price', { price: -1 }],
      ['a price with 3 decimals', { price: 10.123 }],
      ['fractional seats', { seatsAvailable: 2.5 }],
      ['negative seats', { seatsAvailable: -1 }],
      ['an unparseable date', { startsAt: 'next friday-ish' }],
      ['a blank venue', { venue: '  ' }],
      ['a code with spaces', { code: 'BAD CODE' }],
    ])('rejects %s', async (_label, patch) => {
      const res = await ctx
        .api()
        .post('/api/events')
        .set(ctx.bearer(admin))
        .send({ ...newEvent, ...patch });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await ctx.createEvent(admin, { code: 'LATE', startsAt: '2030-03-01T10:00:00.000Z' });
      await ctx.createEvent(admin, { code: 'SOON', startsAt: '2030-01-05T10:00:00.000Z' });
      await ctx.createEvent(admin, { code: 'GONE', startsAt: '2030-01-02T10:00:00.000Z' });

      ctx.setNow('2030-01-03T00:00:00.000Z'); // GONE has now started
      const res = await ctx.api().get('/api/events').set(ctx.bearer(user));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns one event or 404', async () => {
      const event = await ctx.createEvent(admin);
      const found = await ctx.api().get(`/api/events/${event.id}`).set(ctx.bearer(user));
      const missing = await ctx.api().get('/api/events/9999').set(ctx.bearer(user));

      expect(found.body.id).toBe(event.id);
      expect(missing.status).toBe(404);
    });

    it('rejects a non-numeric id', async () => {
      const res = await ctx.api().get('/api/events/abc').set(ctx.bearer(user));
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates only the supplied fields', async () => {
      const event = await ctx.createEvent(admin);
      const res = await ctx
        .api()
        .put(`/api/events/${event.id}`)
        .set(ctx.bearer(admin))
        .send({ name: 'Renamed', price: 750 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Renamed', price: 750, venue: 'City Arena' });
    });

    it('lets an event keep its own code', async () => {
      const event = await ctx.createEvent(admin, { code: 'KEEP' });
      const res = await ctx
        .api()
        .put(`/api/events/${event.id}`)
        .set(ctx.bearer(admin))
        .send({ code: 'keep', name: 'Same code, new name' });
      expect(res.status).toBe(200);
    });

    it("rejects changing the code to another event's code", async () => {
      await ctx.createEvent(admin, { code: 'TAKEN' });
      const other = await ctx.createEvent(admin, { code: 'OTHER' });
      const res = await ctx
        .api()
        .put(`/api/events/${other.id}`)
        .set(ctx.bearer(admin))
        .send({ code: 'TAKEN' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('rejects an empty update', async () => {
      const event = await ctx.createEvent(admin);
      const res = await ctx.api().put(`/api/events/${event.id}`).set(ctx.bearer(admin)).send({});
      expect(res.status).toBe(400);
    });

    it('does not let the seat count be changed through update', async () => {
      const event = await ctx.createEvent(admin, { seatsAvailable: 10 });
      await ctx
        .api()
        .put(`/api/events/${event.id}`)
        .set(ctx.bearer(admin))
        .send({ name: 'X', seatsAvailable: 9999 });
      const after = await ctx.api().get(`/api/events/${event.id}`).set(ctx.bearer(user));
      expect(after.body.seatsAvailable).toBe(10);
    });

    it('forbids regular users and 404s on unknown events', async () => {
      const event = await ctx.createEvent(admin);
      const forbidden = await ctx
        .api()
        .put(`/api/events/${event.id}`)
        .set(ctx.bearer(user))
        .send({ name: 'Hacked' });
      const missing = await ctx
        .api()
        .put('/api/events/9999')
        .set(ctx.bearer(admin))
        .send({ name: 'Ghost' });

      expect(forbidden.status).toBe(403);
      expect(missing.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event without bookings', async () => {
      const event = await ctx.createEvent(admin);
      const res = await ctx.api().delete(`/api/events/${event.id}`).set(ctx.bearer(admin));
      const after = await ctx.api().get(`/api/events/${event.id}`).set(ctx.bearer(user));

      expect(res.status).toBe(204);
      expect(after.status).toBe(404);
    });

    it('refuses to delete an event with confirmed bookings', async () => {
      const event = await ctx.createEvent(admin);
      await ctx
        .api()
        .post(`/api/events/${event.id}/book`)
        .set(ctx.bearer(user))
        .send({ tickets: 1 });
      const res = await ctx.api().delete(`/api/events/${event.id}`).set(ctx.bearer(admin));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });

    it('deletes an event whose bookings were all cancelled', async () => {
      const event = await ctx.createEvent(admin);
      const booking = await ctx
        .api()
        .post(`/api/events/${event.id}/book`)
        .set(ctx.bearer(user))
        .send({ tickets: 1 });
      await ctx.api().post(`/api/bookings/${booking.body.id}/cancel`).set(ctx.bearer(user));

      const res = await ctx.api().delete(`/api/events/${event.id}`).set(ctx.bearer(admin));
      expect(res.status).toBe(204);
    });

    it('forbids regular users', async () => {
      const event = await ctx.createEvent(admin);
      const res = await ctx.api().delete(`/api/events/${event.id}`).set(ctx.bearer(user));
      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to the current availability', async () => {
      const event = await ctx.createEvent(admin, { seatsAvailable: 10 });
      const res = await ctx
        .api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(ctx.bearer(admin))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it.each([[0], [-5], [1.5], ['10'], [null]])('rejects seats = %p', async (seats) => {
      const event = await ctx.createEvent(admin);
      const res = await ctx
        .api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(ctx.bearer(admin))
        .send({ seats });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_SEATS');
    });

    it('forbids regular users', async () => {
      const event = await ctx.createEvent(admin);
      const res = await ctx
        .api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(ctx.bearer(user))
        .send({ seats: 5 });
      expect(res.status).toBe(403);
    });
  });
});
