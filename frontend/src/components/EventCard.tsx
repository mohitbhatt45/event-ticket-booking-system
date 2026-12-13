import type { EventItem } from '../api/types';
import { EventStatus, eventStatus, formatDateTime, formatPrice } from '../lib/format';

const STATUS_LABEL: Record<EventStatus, string | null> = {
  started: 'Already started',
  'sold-out': 'Sold out',
  'few-left': null, // rendered with the seat count below
  open: null,
};

const STATUS_STYLE: Record<EventStatus, string> = {
  started: 'bg-ink/10 text-ink-soft',
  'sold-out': 'bg-bad-tint text-bad',
  'few-left': 'bg-warn-tint text-warn',
  open: 'bg-ok-tint text-ok',
};

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

/** One event drawn as a ticket: details on the left, price and action on the stub. */
export default function EventCard({ event, onBook, now }: EventCardProps) {
  const status = eventStatus(event, now);
  const bookable = status === 'open' || status === 'few-left';
  const seatsLabel =
    STATUS_LABEL[status] ??
    (status === 'few-left'
      ? `Only ${event.seatsAvailable} left`
      : `${event.seatsAvailable} seats available`);

  return (
    <article
      className="ticket flex flex-col overflow-hidden rounded-xl shadow-sm sm:flex-row"
      style={{ ['--notch-x' as string]: 'calc(100% - 11rem)' }}
    >
      <div className="flex-1 p-5">
        <p className="text-sm font-semibold capitalize text-stub">{event.category}</p>
        <h3 className="mt-1 text-xl font-bold leading-snug">{event.name}</h3>
        <p className="mt-2 text-sm text-ink-soft">{event.venue}</p>
        <p className="text-sm text-ink-soft">{formatDateTime(event.startsAt)}</p>
        <p className="mt-3 text-xs text-ink-faint">Code {event.code}</p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-dashed border-ink/25 p-5 sm:w-44 sm:flex-col sm:items-stretch sm:justify-center sm:border-l sm:border-t-0">
        <div>
          <p className="font-display text-2xl font-bold">{formatPrice(event.price)}</p>
          <span
            className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}
          >
            {seatsLabel}
          </span>
        </div>
        <button
          className="btn-primary"
          disabled={!bookable}
          onClick={() => onBook(event)}
          aria-label={`Book tickets for ${event.name}`}
        >
          {bookable ? 'Book' : status === 'sold-out' ? 'Sold out' : 'Closed'}
        </button>
      </div>
    </article>
  );
}
