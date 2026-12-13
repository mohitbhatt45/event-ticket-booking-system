export type Role = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserWithHash extends User {
  passwordHash: string;
}

export interface EventRecord {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  /** ISO-8601 UTC timestamp of the start of the event. */
  startsAt: string;
  /** Ticket price in major currency units, e.g. 499.5 */
  price: number;
  seatsAvailable: number;
}

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Price per ticket at the time of booking, frozen. */
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
}

/** Booking joined with the event fields the UI needs to render it. */
export interface BookingWithEvent extends BookingRecord {
  event: Pick<EventRecord, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

/** Injectable clock so time-dependent rules are testable. */
export type Clock = () => Date;
