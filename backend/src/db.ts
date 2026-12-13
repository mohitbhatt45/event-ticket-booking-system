import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

/**
 * Money is stored as integer minor units (paise/cents) to avoid floating point
 * drift; repositories convert at the boundary.
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'))
);

CREATE TABLE IF NOT EXISTS events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT    NOT NULL UNIQUE,
  name            TEXT    NOT NULL,
  venue           TEXT    NOT NULL,
  category        TEXT    NOT NULL,
  starts_at       TEXT    NOT NULL,
  price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL REFERENCES users(id),
  event_id          INTEGER NOT NULL REFERENCES events(id),
  tickets           INTEGER NOT NULL CHECK (tickets >= 1),
  unit_price_cents  INTEGER NOT NULL,
  total_price_cents INTEGER NOT NULL,
  booked_at         TEXT    NOT NULL,
  status            TEXT    NOT NULL CHECK (status IN ('confirmed','cancelled')),
  cancelled_at      TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings(event_id);
`;

/**
 * Opens (creating if needed) a file-backed SQLite database and applies the schema.
 * Uses Node's built-in `node:sqlite`, so there is no native package to compile.
 */
export function openDatabase(filePath: string): Db {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

export const toCents = (amount: number): number => Math.round(amount * 100);
export const fromCents = (cents: number): number => cents / 100;

/** Runs `fn` inside a SQLite transaction: commits on return, rolls back on throw. */
export type TransactionRunner = <T>(fn: () => T) => T;

export const createTransactionRunner =
  (db: Db): TransactionRunner =>
  (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };
