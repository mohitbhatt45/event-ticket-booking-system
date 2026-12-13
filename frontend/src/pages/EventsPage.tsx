import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { EventFilters, EventItem } from '../api/types';
import BookDialog from '../components/BookDialog';
import EventCard from '../components/EventCard';
import { Empty, ErrorNote, Loading, SuccessNote } from '../components/Feedback';
import FilterBar from '../components/FilterBar';
import { useDebounced } from '../lib/useDebounced';

export default function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>({});
  const debounced = useDebounced(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (signal?: { cancelled: boolean }) => {
    try {
      const result = await api.searchEvents(debounced);
      if (!signal?.cancelled) {
        setEvents(result);
        setError(null);
      }
    } catch (err) {
      if (!signal?.cancelled) {
        setError(err instanceof ApiError ? err.message : 'Could not load events');
      }
    }
  }, [debounced]);

  useEffect(() => {
    // Ignore responses from superseded requests so a slow earlier search cannot overwrite a newer one.
    const signal = { cancelled: false };
    load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  const handleBooked = (message: string) => {
    setSelected(null);
    setNotice(message);
    load();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold">Upcoming events</h1>
        <p className="mt-1 text-ink-soft">Choose an event and book as many seats as you need.</p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {notice && <SuccessNote>{notice}</SuccessNote>}
      {error && <ErrorNote>{error}</ErrorNote>}

      {events === null && !error && <Loading label="Loading events" />}
      {events?.length === 0 && (
        <Empty title="No events match" hint="Try a different search or clear the filters." />
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {events?.map((event) => (
          <EventCard key={event.id} event={event} onBook={setSelected} />
        ))}
      </div>

      {selected && (
        <BookDialog event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />
      )}
    </main>
  );
}
