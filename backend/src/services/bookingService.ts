import { TransactionRunner } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRecord, BookingWithEvent, Clock } from '../types';

export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly transaction: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  /**
   * Books `tickets` seats for the user. Rules are checked in a fixed order so
   * callers always see the most fundamental problem first:
   * valid count -> event exists -> not started -> enough seats.
   */
  book(userId: number, eventId: number, tickets: unknown): BookingRecord {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw badRequest('INVALID_TICKET_COUNT', 'tickets must be a whole number of at least 1');
    }

    return this.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) throw notFound('Event');

      const now = this.clock();
      if (new Date(event.startsAt) <= now) {
        throw conflict('EVENT_STARTED', 'This event has already started and cannot be booked');
      }
      if (event.seatsAvailable === 0) {
        throw conflict('SOLD_OUT', 'This event is sold out');
      }
      if (!this.events.reserveSeats(eventId, tickets)) {
        throw conflict(
          'INSUFFICIENT_SEATS',
          `Only ${event.seatsAvailable} seat(s) left, you asked for ${tickets}`,
        );
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        unitPrice: event.price,
        bookedAt: now.toISOString(),
      });
    });
  }

  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.findByUser(userId);
  }

  /** Cancels the user's own confirmed booking before its event starts and frees the seats. */
  cancel(userId: number, bookingId: number): BookingRecord {
    return this.transaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw notFound('Booking');
      if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings');
      if (booking.status === 'cancelled') {
        throw conflict('ALREADY_CANCELLED', 'This booking is already cancelled');
      }

      const now = this.clock();
      const event = this.events.findById(booking.eventId)!;
      if (new Date(event.startsAt) <= now) {
        throw conflict('EVENT_STARTED', 'This event has already started; booking cannot be cancelled');
      }

      this.bookings.markCancelled(bookingId, now.toISOString());
      this.events.addSeats(booking.eventId, booking.tickets);
      return this.bookings.findById(bookingId)!;
    });
  }
}
