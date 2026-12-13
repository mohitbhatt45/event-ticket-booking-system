import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app';
import { Db, openDatabase } from '../src/db';
import { UserRepository } from '../src/repositories/userRepository';

export const INITIAL_NOW = '2030-01-01T10:00:00.000Z';

export interface Actor {
  id: number;
  token: string;
}

/**
 * A fully wired app on a throwaway on-disk SQLite file with a controllable clock.
 * Each test context is isolated; call `dispose()` in afterEach.
 */
export function createTestContext() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tickets-test-'));
  const db: Db = openDatabase(path.join(dir, 'test.db'));
  let now = new Date(INITIAL_NOW);

  const app = createApp({
    db,
    config: { jwtSecret: 'test-secret-test-secret', jwtExpiresIn: '1h', corsOrigin: '*' },
    clock: () => now,
    bcryptRounds: 4, // fast hashing; production default is 10
  });
  const api = () => request(app);

  async function registerUser(email = 'user@example.com', name = 'Test User'): Promise<Actor> {
    const res = await api()
      .post('/api/auth/register')
      .send({ name, email, password: 'password123' });
    return { id: res.body.user.id, token: res.body.token };
  }

  async function createAdmin(email = 'admin@example.com'): Promise<Actor> {
    new UserRepository(db).create({
      name: 'Admin',
      email,
      passwordHash: bcrypt.hashSync('password123', 4),
      role: 'admin',
    });
    const res = await api().post('/api/auth/login').send({ email, password: 'password123' });
    return { id: res.body.user.id, token: res.body.token };
  }

  const bearer = (actor: Actor) => ({ Authorization: `Bearer ${actor.token}` });

  /** Creates an event via the API; defaults to one week after the initial clock time. */
  async function createEvent(admin: Actor, overrides: Record<string, unknown> = {}) {
    const res = await api()
      .post('/api/events')
      .set(bearer(admin))
      .send({
        code: 'EVT-1',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        startsAt: '2030-01-08T18:00:00.000Z',
        price: 500,
        seatsAvailable: 10,
        ...overrides,
      });
    if (res.status !== 201) throw new Error(`createEvent failed: ${JSON.stringify(res.body)}`);
    return res.body as { id: number; seatsAvailable: number; price: number };
  }

  return {
    app,
    db,
    api,
    bearer,
    registerUser,
    createAdmin,
    createEvent,
    setNow: (iso: string) => {
      now = new Date(iso);
    },
    dispose: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export type TestContext = ReturnType<typeof createTestContext>;
