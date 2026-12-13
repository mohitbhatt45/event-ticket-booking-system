import type { BookingWithEvent, EventItem } from '../api/types';

/** Seats at or below this count are flagged as "few left". */
export const FEW_SEATS_THRESHOLD = 10;

export const formatPrice = (amount: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

export const formatDateTime = (iso: string): string =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

/** "2026-12-25T18:30:00Z" -> "2026-12-25T18:30" for <input type="datetime-local">, in local time. */
export const toLocalInputValue = (iso: string): string => {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export type EventStatus = 'started' | 'sold-out' | 'few-left' | 'open';

export const hasStarted = (iso: string, now: Date = new Date()): boolean =>
  new Date(iso) <= now;

/** Single source of truth for whether the Book button is enabled and what badge to show. */
export function eventStatus(event: EventItem, now: Date = new Date()): EventStatus {
  if (hasStarted(event.startsAt, now)) return 'started';
  if (event.seatsAvailable === 0) return 'sold-out';
  if (event.seatsAvailable <= FEW_SEATS_THRESHOLD) return 'few-left';
  return 'open';
}

export const canCancel = (booking: BookingWithEvent, now: Date = new Date()): boolean =>
  booking.status === 'confirmed' && !hasStarted(booking.event.startsAt, now);
