import { createTestContext, TestContext } from './helpers';

describe('error handling', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = createTestContext();
  });
  afterEach(() => ctx.dispose());

  it('answers unknown routes with a JSON 404', async () => {
    const res = await ctx.api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('answers malformed JSON with a 400 instead of a stack trace', async () => {
    const res = await ctx
      .api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('exposes a health endpoint', async () => {
    const res = await ctx.api().get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });
});
