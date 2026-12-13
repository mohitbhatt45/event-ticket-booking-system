import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EventItem } from '../api/types';
import EventCard from './EventCard';

const NOW = new Date('2030-01-01T10:00:00Z');
const base: EventItem = {
  id: 7,
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: '2030-01-05T10:00:00Z',
  price: 500,
  seatsAvailable: 40,
};

describe('<EventCard />', () => {
  it('enables Book for an open event and passes the event to the handler', async () => {
    const onBook = vi.fn();
    render(<EventCard event={base} onBook={onBook} now={NOW} />);

    await userEvent.click(screen.getByRole('button', { name: /book tickets for rock night/i }));
    expect(onBook).toHaveBeenCalledWith(base);
  });

  it('disables Book and says so when sold out', () => {
    render(<EventCard event={{ ...base, seatsAvailable: 0 }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeDisabled();
    expect(screen.getAllByText('Sold out').length).toBeGreaterThan(0);
  });

  it('disables Book when the event has already started', () => {
    render(<EventCard event={{ ...base, startsAt: '2029-12-31T10:00:00Z' }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeDisabled();
    expect(screen.getByText('Already started')).toBeInTheDocument();
  });

  it('warns when few seats remain but keeps booking enabled', () => {
    render(<EventCard event={{ ...base, seatsAvailable: 3 }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled();
  });
});
