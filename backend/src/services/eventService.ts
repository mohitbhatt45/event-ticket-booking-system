import { TransactionRunner } from '../db';
import { badRequest, conflict, notFound } from '../errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventChanges, EventRepository, NewEvent } from '../repositories/eventRepository';
import { Clock, EventRecord, EventSearchFilters } from '../types';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly transaction: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  create(input: NewEvent): EventRecord {
    if (new Date(input.startsAt) <= this.clock()) {
      throw badRequest('EVENT_IN_PAST', 'startsAt must be in the future');
    }
    this.assertCodeFree(input.code);
    return this.events.create(input);
  }

  /** All events that have not started yet, soonest first. */
  listUpcoming(): EventRecord[] {
    return this.events.search({}, this.clock());
  }

  search(filters: EventSearchFilters): EventRecord[] {
    return this.events.search(filters, this.clock());
  }

  get(id: number): EventRecord {
    return this.requireEvent(id);
  }

  update(id: number, changes: EventChanges): EventRecord {
    this.requireEvent(id);
    if (changes.code !== undefined) this.assertCodeFree(changes.code, id);
    return this.events.update(id, changes)!;
  }

  /**
   * Deleting an event that still has confirmed bookings would silently strand
   * customers, so it is refused. Cancelled bookings are removed with the event.
   */
  delete(id: number): void {
    this.requireEvent(id);
    if (this.bookings.countConfirmedForEvent(id) > 0) {
      throw conflict(
        'EVENT_HAS_BOOKINGS',
        'This event has confirmed bookings and cannot be deleted',
      );
    }
    this.transaction(() => {
      this.bookings.deleteByEvent(id);
      this.events.delete(id);
    });
  }

  addSeats(id: number, seats: unknown): EventRecord {
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
      throw badRequest('INVALID_SEATS', 'seats must be a whole number of at least 1');
    }
    this.requireEvent(id);
    this.events.addSeats(id, seats);
    return this.requireEvent(id);
  }

  private requireEvent(id: number): EventRecord {
    const event = this.events.findById(id);
    if (!event) throw notFound('Event');
    return event;
  }

  /** `exceptId` lets an event keep its own code when it is updated. */
  private assertCodeFree(code: string, exceptId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptId) {
      throw conflict('DUPLICATE_EVENT_CODE', `An event with code "${code}" already exists`);
    }
  }
}
