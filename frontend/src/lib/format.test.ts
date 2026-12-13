import type { BookingWithEvent, EventItem } from '../api/types';
import { canCancel, eventStatus, formatPrice, hasStarted, toLocalInputValue } from './format';

const NOW = new Date('2030-01-01T10:00:00Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'E1',
  name: 'Show',
  venue: 'Hall',
  category: 'concert',
  startsAt: '2030-01-05T10:00:00Z',
  price: 100,
  seatsAvailable: 50,
  ...overrides,
});

describe('eventStatus', () => {
  it('is open for a future event with plenty of seats', () => {
    expect(eventStatus(event(), NOW)).toBe('open');
  });
  it('flags few seats left at the threshold', () => {
    expect(eventStatus(event({ seatsAvailable: 10 }), NOW)).toBe('few-left');
    expect(eventStatus(event({ seatsAvailable: 11 }), NOW)).toBe('open');
  });
  it('is sold out at zero seats', () => {
    expect(eventStatus(event({ seatsAvailable: 0 }), NOW)).toBe('sold-out');
  });
  it('treats an event starting exactly now as started, even when sold out', () => {
    expect(eventStatus(event({ startsAt: NOW.toISOString(), seatsAvailable: 0 }), NOW)).toBe('started');
  });
});

describe('hasStarted', () => {
  it('compares against the given time', () => {
    expect(hasStarted('2030-01-01T09:59:59Z', NOW)).toBe(true);
    expect(hasStarted('2030-01-01T10:00:01Z', NOW)).toBe(false);
  });
});

describe('canCancel', () => {
  const booking = (status: 'confirmed' | 'cancelled', startsAt: string) =>
    ({ status, event: { startsAt } }) as BookingWithEvent;

  it('allows only confirmed bookings for events that have not started', () => {
    expect(canCancel(booking('confirmed', '2030-01-05T10:00:00Z'), NOW)).toBe(true);
    expect(canCancel(booking('cancelled', '2030-01-05T10:00:00Z'), NOW)).toBe(false);
    expect(canCancel(booking('confirmed', '2029-12-31T10:00:00Z'), NOW)).toBe(false);
  });
});

describe('formatPrice', () => {
  it('drops decimals for whole amounts and keeps two otherwise', () => {
    expect(formatPrice(1200)).toBe('₹1,200');
    expect(formatPrice(499.5)).toBe('₹499.50');
  });
});

describe('toLocalInputValue', () => {
  it('produces a value accepted by datetime-local inputs', () => {
    expect(toLocalInputValue('2030-01-05T10:00:00Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
