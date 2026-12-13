import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { toLocalInputValue } from '../lib/format';
import { CATEGORIES } from './FilterBar';
import { ErrorNote } from './Feedback';
import Modal from './Modal';

interface Props {
  /** Present when editing; absent when creating. */
  event?: EventItem;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Create/edit form. Seat count is only editable on create; afterwards admins use "Add seats". */
export default function EventFormDialog({ event, onClose, onSaved }: Props) {
  const editing = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? CATEGORIES[0],
    startsAt: event ? toLocalInputValue(event.startsAt) : '',
    price: event ? String(event.price) : '',
    seatsAvailable: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const details = {
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
      };
      if (event) await api.updateEvent(event.id, details);
      else await api.createEvent({ ...details, seatsAvailable: Number(form.seatsAvailable) });
      onSaved(editing ? `Saved changes to ${form.name}.` : `Created ${form.name}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the event');
    } finally {
      setBusy(false);
    }
  };

  const text = (id: keyof typeof form, label: string, extra: object = {}) => (
    <div>
      <label htmlFor={`ev-${id}`} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      <input id={`ev-${id}`} className="input" required value={form[id]} onChange={set(id)} {...extra} />
    </div>
  );

  return (
    <Modal title={editing ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {text('code', 'Event code', { maxLength: 30 })}
        {text('name', 'Name')}
        {text('venue', 'Venue')}
        <div>
          <label htmlFor="ev-category" className="mb-1 block text-sm font-semibold">
            Category
          </label>
          <input id="ev-category" className="input" list="category-options" required value={form.category} onChange={set('category')} />
          <datalist id="category-options">
            {CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        {text('startsAt', 'Date and time', { type: 'datetime-local' })}
        {text('price', 'Ticket price (₹)', { type: 'number', min: 0, step: '0.01' })}
        {!editing && text('seatsAvailable', 'Seats available', { type: 'number', min: 0, step: 1 })}

        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
