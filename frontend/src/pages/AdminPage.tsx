import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { Empty, ErrorNote, Loading, SuccessNote } from '../components/Feedback';
import EventFormDialog from '../components/EventFormDialog';
import Modal from '../components/Modal';
import { formatDateTime, formatPrice } from '../lib/format';

type Dialog =
  | { kind: 'form'; event?: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api.searchEvents({ includePast: true }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load events');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const done = (message: string) => {
    setDialog(null);
    setError(null);
    setNotice(message);
    load();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Manage events</h1>
        <button className="btn-primary" onClick={() => setDialog({ kind: 'form' })}>
          Add event
        </button>
      </div>

      {notice && <SuccessNote>{notice}</SuccessNote>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {events === null && !error && <Loading label="Loading events" />}
      {events?.length === 0 && <Empty title="No events yet" hint="Add the first one." />}

      {events && events.length > 0 && (
        <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-ink/10 text-ink-soft">
              <tr>
                <th className="p-3 font-semibold">Event</th>
                <th className="p-3 font-semibold">When</th>
                <th className="p-3 font-semibold">Price</th>
                <th className="p-3 font-semibold">Seats left</th>
                <th className="p-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-b border-ink/5 last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-xs text-ink-faint">
                      {event.code} · {event.venue}
                    </p>
                  </td>
                  <td className="p-3">{formatDateTime(event.startsAt)}</td>
                  <td className="p-3">{formatPrice(event.price)}</td>
                  <td className="p-3">{event.seatsAvailable}</td>
                  <td className="space-x-2 p-3 text-right">
                    <button className="btn-quiet" onClick={() => setDialog({ kind: 'form', event })}>
                      Edit
                    </button>
                    <button className="btn-quiet" onClick={() => setDialog({ kind: 'seats', event })}>
                      Add seats
                    </button>
                    <button className="btn-danger" onClick={() => setDialog({ kind: 'delete', event })}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === 'form' && (
        <EventFormDialog event={dialog.event} onClose={() => setDialog(null)} onSaved={done} />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog event={dialog.event} onClose={() => setDialog(null)} onSaved={done} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog event={dialog.event} onClose={() => setDialog(null)} onDeleted={done} />
      )}
    </main>
  );
}

function AddSeatsDialog({
  event,
  onClose,
  onSaved,
}: {
  event: EventItem;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [seats, setSeats] = useState(10);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.addSeats(event.id, seats);
      onSaved(`${event.name} now has ${updated.seatsAvailable} seats available.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats');
    }
  };

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="seats" className="mb-1 block text-sm font-semibold">
            Seats to add
          </label>
          <input
            id="seats"
            type="number"
            min={1}
            step={1}
            className="input"
            value={Number.isNaN(seats) ? '' : seats}
            onChange={(e) => setSeats(e.target.valueAsNumber)}
          />
          <p className="mt-1 text-xs text-ink-faint">Currently {event.seatsAvailable} available</p>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={!Number.isInteger(seats) || seats < 1}>
            Add seats
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteDialog({
  event,
  onClose,
  onDeleted,
}: {
  event: EventItem;
  onClose: () => void;
  onDeleted: (message: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    try {
      await api.deleteEvent(event.id);
      onDeleted(`Deleted ${event.name}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the event');
    }
  };

  return (
    <Modal title={`Delete ${event.name}?`} onClose={onClose}>
      <p className="text-sm text-ink-soft">
        This removes the event permanently. Events that still have confirmed bookings cannot be deleted.
      </p>
      {error && (
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-quiet" onClick={onClose}>
          Keep event
        </button>
        <button className="btn-primary" onClick={remove}>
          Delete event
        </button>
      </div>
    </Modal>
  );
}
