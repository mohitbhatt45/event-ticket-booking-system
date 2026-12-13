import { createTestContext, TestContext } from './helpers';

describe('authentication', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = createTestContext();
  });
  afterEach(() => ctx.dispose());

  const validUser = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token without the password hash', async () => {
      const res = await ctx.api().post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha',
        email: 'asha@example.com',
        role: 'user',
      });
      expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const res = await ctx.api().post('/api/auth/register').send({ ...validUser, role: 'admin' });
      expect(res.body.user.role).toBe('user');
    });

    it('rejects a duplicate email regardless of letter case', async () => {
      await ctx.api().post('/api/auth/register').send(validUser);
      const res = await ctx
        .api()
        .post('/api/auth/register')
        .send({ ...validUser, email: 'ASHA@Example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it.each([
      ['a missing name', { ...validUser, name: '' }],
      ['an invalid email', { ...validUser, email: 'not-an-email' }],
      ['a short password', { ...validUser, password: 'short' }],
    ])('rejects %s', async (_label, body) => {
      const res = await ctx.api().post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await ctx.api().post('/api/auth/register').send(validUser);
    });

    it('returns a token for correct credentials', async () => {
      const res = await ctx
        .api()
        .post('/api/auth/login')
        .send({ email: 'asha@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('gives the same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await ctx
        .api()
        .post('/api/auth/login')
        .send({ email: 'asha@example.com', password: 'wrong-password' });
      const unknownEmail = await ctx
        .api()
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
    });
  });

  describe('protected routes', () => {
    it('rejects requests without a token', async () => {
      const res = await ctx.api().get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects a malformed or tampered token', async () => {
      const res = await ctx.api().get('/api/events').set('Authorization', 'Bearer not.a.token');
      expect(res.status).toBe(401);
    });

    it('accepts a valid token', async () => {
      const user = await ctx.registerUser();
      const res = await ctx.api().get('/api/events').set(ctx.bearer(user));
      expect(res.status).toBe(200);
    });
  });
});
