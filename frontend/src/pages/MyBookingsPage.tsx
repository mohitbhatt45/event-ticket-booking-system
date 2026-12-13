import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { Empty, ErrorNote, Loading, SuccessNote } from '../components/Feedback';
import Modal from '../components/Modal';
import { canCancel, formatDateTime, formatPrice } from '../lib/format';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<BookingWithEvent | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your bookings');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!toCancel) return;
    setBusy(true);
    try {
      await api.cancelBooking(toCancel.id);
      setNotice(`Cancelled your booking for ${toCancel.event.name}.`);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the booking');
    } finally {
      setBusy(false);
      setToCancel(null);
      load();
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold">My bookings</h1>

      {notice && <SuccessNote>{notice}</SuccessNote>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {bookings === null && !error && <Loading label="Loading your bookings" />}
      {bookings?.length === 0 && (
        <Empty title="No bookings yet" hint="Book an event and it will show up here." />
      )}

      <ul className="space-y-3">
        {bookings?.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-lg bg-white p-4 shadow-sm">
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-bold">{b.event.name}</p>
              <p className="text-sm text-ink-soft">
                {b.event.venue} · {formatDateTime(b.event.startsAt)}
              </p>
              <p className="mt-1 text-sm">
                {b.tickets} × {formatPrice(b.unitPrice)} ={' '}
                <strong>{formatPrice(b.totalPrice)}</strong>
              </p>
              <p className="text-xs text-ink-faint">Booked {formatDateTime(b.bookedAt)}</p>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                b.status === 'confirmed' ? 'bg-ok-tint text-ok' : 'bg-ink/10 text-ink-soft'
              }`}
            >
              {b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
            </span>
            {canCancel(b) && (
              <button className="btn-danger" onClick={() => setToCancel(b)}>
                Cancel
              </button>
            )}
          </li>
        ))}
      </ul>

      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => setToCancel(null)}>
          <p className="text-sm text-ink-soft">
            {toCancel.tickets} ticket(s) for <strong>{toCancel.event.name}</strong> will be released.
            This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-quiet" onClick={() => setToCancel(null)}>
              Keep booking
            </button>
            <button className="btn-primary" onClick={confirmCancel} disabled={busy}>
              {busy ? 'Cancelling…' : 'Cancel booking'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
