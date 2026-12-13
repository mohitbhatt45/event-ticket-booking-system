import { ChangeEvent } from 'react';
import type { EventFilters } from '../api/types';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

const empty: EventFilters = {};

export default function FilterBar({ filters, onChange }: FilterBarProps) {
  const field =
    (key: keyof EventFilters) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onChange({ ...filters, [key]: e.target.value });

  const active = Object.values(filters).some((v) => v);

  return (
    <form
      role="search"
      aria-label="Filter events"
      onSubmit={(e) => e.preventDefault()}
      className="grid gap-3 rounded-lg bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6"
    >
      <div className="lg:col-span-2">
        <label htmlFor="f-q" className="mb-1 block text-sm font-semibold">
          Name or venue
        </label>
        <input id="f-q" className="input" placeholder="Search events" value={filters.q ?? ''} onChange={field('q')} />
      </div>
      <div>
        <label htmlFor="f-cat" className="mb-1 block text-sm font-semibold">
          Category
        </label>
        <select id="f-cat" className="input capitalize" value={filters.category ?? ''} onChange={field('category')}>
          <option value="">All</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-from" className="mb-1 block text-sm font-semibold">
          From date
        </label>
        <input id="f-from" type="date" className="input" value={filters.dateFrom ?? ''} onChange={field('dateFrom')} />
      </div>
      <div>
        <label htmlFor="f-to" className="mb-1 block text-sm font-semibold">
          To date
        </label>
        <input id="f-to" type="date" className="input" value={filters.dateTo ?? ''} onChange={field('dateTo')} />
      </div>
      <div className="flex items-end gap-2">
        <div>
          <label htmlFor="f-min" className="mb-1 block text-sm font-semibold">
            Min ₹
          </label>
          <input id="f-min" type="number" min={0} className="input" value={filters.minPrice ?? ''} onChange={field('minPrice')} />
        </div>
        <div>
          <label htmlFor="f-max" className="mb-1 block text-sm font-semibold">
            Max ₹
          </label>
          <input id="f-max" type="number" min={0} className="input" value={filters.maxPrice ?? ''} onChange={field('maxPrice')} />
        </div>
      </div>
      {active && (
        <div className="sm:col-span-2 lg:col-span-6">
          <button type="button" className="text-sm font-semibold text-stub underline" onClick={() => onChange(empty)}>
            Clear filters
          </button>
        </div>
      )}
    </form>
  );
}
