import { Db, fromCents, toCents } from '../db';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

interface BookingEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: string;
  e_starts_at: string;
}

const toBooking = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPrice: fromCents(row.unit_price_cents),
  totalPrice: fromCents(row.total_price_cents),
  bookedAt: row.booked_at,
  status: row.status,
  cancelledAt: row.cancelled_at,
});

const toBookingWithEvent = (row: BookingEventRow): BookingWithEvent => ({
  ...toBooking(row),
  event: {
    id: row.event_id,
    code: row.e_code,
    name: row.e_name,
    venue: row.e_venue,
    category: row.e_category,
    startsAt: row.e_starts_at,
  },
});

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  bookedAt: string;
}

export class BookingRepository {
  constructor(private readonly db: Db) {}

  create(input: NewBooking): BookingRecord {
    const unitCents = toCents(input.unitPrice);
    const result = this.db
      .prepare(
        `INSERT INTO bookings
           (user_id, event_id, tickets, unit_price_cents, total_price_cents, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
      )
      .run(
        input.userId,
        input.eventId,
        input.tickets,
        unitCents,
        unitCents * input.tickets,
        input.bookedAt,
      );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): BookingRecord | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as
      | BookingRow
      | undefined;
    return row && toBooking(row);
  }

  /** Newest bookings first. */
  findByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
                e.category AS e_category, e.starts_at AS e_starts_at
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as unknown as BookingEventRow[];
    return rows.map(toBookingWithEvent);
  }

  countConfirmedForEvent(eventId: number): number {
    const row = this.db
      .prepare(`SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status = 'confirmed'`)
      .get(eventId) as { n: number };
    return row.n;
  }

  /** Flips confirmed -> cancelled. Returns false if it was not confirmed (guards double cancel). */
  markCancelled(id: number, cancelledAt: string): boolean {
    return (
      this.db
        .prepare(
          `UPDATE bookings SET status = 'cancelled', cancelled_at = ?
           WHERE id = ? AND status = 'confirmed'`,
        )
        .run(cancelledAt, id).changes > 0
    );
  }

  /** Removes an event's bookings (only used when none are still confirmed). */
  deleteByEvent(eventId: number): void {
    this.db.prepare('DELETE FROM bookings WHERE event_id = ?').run(eventId);
  }
}
