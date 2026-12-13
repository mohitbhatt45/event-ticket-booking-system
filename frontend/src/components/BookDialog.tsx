import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { formatPrice } from '../lib/format';
import { ErrorNote } from './Feedback';
import Modal from './Modal';

interface BookDialogProps {
  event: EventItem;
  onClose: () => void;
  /** Called after a successful booking so the list can refresh seat counts. */
  onBooked: (message: string) => void;
}

export default function BookDialog({ event, onClose, onBooked }: BookDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const booking = await api.bookEvent(event.id, tickets);
      onBooked(`Booked ${booking.tickets} ticket(s) for ${event.name}. Total ${formatPrice(booking.totalPrice)}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="tickets" className="mb-1 block text-sm font-semibold">
            Number of tickets
          </label>
          <input
            id="tickets"
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            className="input"
            value={Number.isNaN(tickets) ? '' : tickets}
            onChange={(e) => setTickets(e.target.valueAsNumber)}
          />
          <p className="mt-1 text-xs text-ink-faint">{event.seatsAvailable} seats available</p>
        </div>

        <p className="flex items-baseline justify-between border-t border-ink/10 pt-3">
          <span className="text-sm text-ink-soft">Total</span>
          <span className="font-display text-2xl font-bold">
            {formatPrice(valid ? event.price * tickets : 0)}
          </span>
        </p>

        {error && <ErrorNote>{error}</ErrorNote>}

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={!valid || busy}>
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
