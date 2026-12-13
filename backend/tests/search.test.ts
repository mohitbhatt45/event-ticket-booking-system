import { createTestContext, TestContext, Actor } from './helpers';

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let admin: Actor;
  let user: Actor;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await ctx.createAdmin();
    user = await ctx.registerUser();

    await ctx.createEvent(admin, {
      code: 'A', name: 'Rock Night', venue: 'City Arena', category: 'concert',
      startsAt: '2030-01-10T18:00:00.000Z', price: 500,
    });
    await ctx.createEvent(admin, {
      code: 'B', name: 'Tech Summit', venue: 'Convention Hall', category: 'conference',
      startsAt: '2030-02-10T09:00:00.000Z', price: 3000,
    });
    await ctx.createEvent(admin, {
      code: 'C', name: 'Derby Day', venue: 'City Stadium', category: 'sports',
      startsAt: '2030-03-10T15:00:00.000Z', price: 250,
    });
  });
  afterEach(() => ctx.dispose());

  const codes = (res: { body: { code: string }[] }) => res.body.map((e) => e.code);
  const search = (query: Record<string, string>) =>
    ctx.api().get('/api/events/search').query(query).set(ctx.bearer(user));

  it('returns every upcoming event when no filter is given', async () => {
    expect(codes(await search({}))).toEqual(['A', 'B', 'C']);
  });

  it('filters by name, case-insensitively and partially', async () => {
    expect(codes(await search({ name: 'summit' }))).toEqual(['B']);
  });

  it('filters by venue', async () => {
    expect(codes(await search({ venue: 'city' }))).toEqual(['A', 'C']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'Sports' }))).toEqual(['C']);
  });

  it('filters by price range, inclusive on both ends', async () => {
    expect(codes(await search({ minPrice: '250', maxPrice: '500' }))).toEqual(['A', 'C']);
  });

  it('filters by date range; a bare end date includes the whole day', async () => {
    expect(codes(await search({ dateFrom: '2030-02-01', dateTo: '2030-02-10' }))).toEqual(['B']);
  });

  it('combines filters with AND', async () => {
    expect(codes(await search({ venue: 'city', maxPrice: '300' }))).toEqual(['C']);
  });

  it('supports a free-text q across name, venue and code', async () => {
    expect(codes(await search({ q: 'hall' }))).toEqual(['B']);
  });

  it('hides past events unless includePast=true', async () => {
    ctx.setNow('2030-01-15T00:00:00.000Z');
    expect(codes(await search({}))).toEqual(['B', 'C']);
    expect(codes(await search({ includePast: 'true' }))).toEqual(['A', 'B', 'C']);
  });

  it('is not vulnerable to SQL injection through filters', async () => {
    const res = await search({ name: "'; DROP TABLE events; --" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(codes(await search({}))).toEqual(['A', 'B', 'C']);
  });

  it.each([
    ['an inverted price range', { minPrice: '10', maxPrice: '5' }],
    ['an inverted date range', { dateFrom: '2030-05-01', dateTo: '2030-04-01' }],
    ['a non-numeric price', { minPrice: 'cheap' }],
    ['an invalid date', { dateFrom: 'soon' }],
  ])('rejects %s', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
  });
});
