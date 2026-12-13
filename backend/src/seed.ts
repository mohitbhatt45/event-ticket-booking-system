/**
 * Provisions an admin account and a handful of sample events.
 * Usage: npm run seed   (optionally ADMIN_EMAIL / ADMIN_PASSWORD env vars)
 */
import bcrypt from 'bcryptjs';
import { loadConfig } from './config';
import { openDatabase } from './db';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const users = new UserRepository(db);
const events = new EventRepository(db);

const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';

if (!users.findByEmail(adminEmail)) {
  users.create({
    name: 'Admin',
    email: adminEmail,
    passwordHash: bcrypt.hashSync(adminPassword, 10),
    role: 'admin',
  });
  console.log(`Created admin ${adminEmail} / ${adminPassword}`);
}

const inDays = (days: number, hour: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};

const samples = [
  ['MUS-001', 'Indie Night Live', 'Blue Frog, Mumbai', 'concert', inDays(6, 14), 799, 120],
  ['TEC-002', 'DevConf India', 'Bangalore Intl Centre', 'conference', inDays(12, 4), 2499, 300],
  ['SPT-003', 'City Derby: FC Meerut vs Delhi United', 'Victoria Park Stadium', 'sports', inDays(3, 13), 450, 60],
  ['THR-004', 'The Last Train (play)', 'Prithvi Theatre, Mumbai', 'theatre', inDays(9, 13), 600, 80],
  ['MUS-005', 'Classical Evenings', 'Kamani Auditorium, Delhi', 'concert', inDays(20, 13), 1200, 5],
] as const;

for (const [code, name, venue, category, startsAt, price, seatsAvailable] of samples) {
  if (!events.findByCode(code)) {
    events.create({ code, name, venue, category, startsAt, price, seatsAvailable });
  }
}
console.log('Seed complete');
