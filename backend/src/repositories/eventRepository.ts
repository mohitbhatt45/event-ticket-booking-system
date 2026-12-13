import { Db, fromCents, toCents } from '../db';
import { EventRecord, EventSearchFilters } from '../types';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  price_cents: number;
  seats_available: number;
}

const toEvent = (row: EventRow): EventRecord => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  price: fromCents(row.price_cents),
  seatsAvailable: row.seats_available,
});

export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export type EventChanges = Partial<Omit<NewEvent, 'seatsAvailable'>>;

/** Maps API field names to their columns. Whitelisting keeps SQL free of user input. */
const UPDATABLE_COLUMNS: Record<keyof EventChanges, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  price: 'price_cents',
};

export class EventRepository {
  constructor(private readonly db: Db) {}

  create(input: NewEvent): EventRecord {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.code,
        input.name,
        input.venue,
        input.category,
        input.startsAt,
        toCents(input.price),
        input.seatsAvailable,
      );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  update(id: number, changes: EventChanges): EventRecord | undefined {
    const entries = Object.entries(changes).filter(([, value]) => value !== undefined) as [
      keyof EventChanges,
      string | number,
    ][];
    if (entries.length > 0) {
      const assignments = entries.map(([key]) => `${UPDATABLE_COLUMNS[key]} = ?`).join(', ');
      const values = entries.map(([key, value]) =>
        key === 'price' ? toCents(value as number) : value,
      );
      this.db.prepare(`UPDATE events SET ${assignments} WHERE id = ?`).run(...values, id);
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }

  /** Increases availability unconditionally (add-seats and cancellations). */
  addSeats(id: number, seats: number): void {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
      .run(seats, id);
  }

  /**
   * Atomically takes seats. The WHERE clause makes the check-and-decrement a
   * single statement, so concurrent bookings can never oversell.
   * Returns false when not enough seats remain.
   */
  reserveSeats(id: number, seats: number): boolean {
    return (
      this.db
        .prepare(
          `UPDATE events SET seats_available = seats_available - ?
           WHERE id = ? AND seats_available >= ?`,
        )
        .run(seats, id, seats).changes > 0
    );
  }

  search(filters: EventSearchFilters, now: Date): EventRecord[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (!filters.includePast) {
      conditions.push('starts_at > ?');
      params.push(now.toISOString());
    }
    if (filters.q) {
      conditions.push('(name LIKE ? OR venue LIKE ? OR code LIKE ?)');
      const pattern = `%${filters.q}%`;
      params.push(pattern, pattern, pattern);
    }
    if (filters.name) {
      conditions.push('name LIKE ?');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      conditions.push('venue LIKE ?');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.dateFrom) {
      conditions.push('starts_at >= ?');
      params.push(filters.dateFrom);
    }
    if (filters.dateTo) {
      conditions.push('starts_at <= ?');
      params.push(filters.dateTo);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('price_cents >= ?');
      params.push(toCents(filters.minPrice));
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('price_cents <= ?');
      params.push(toCents(filters.maxPrice));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC, id ASC`)
      .all(...params) as unknown as EventRow[];
    return rows.map(toEvent);
  }
}
