import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import BookDialog from './BookDialog';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { bookEvent: vi.fn() } };
});

const event: EventItem = {
  id: 3,
  code: 'X',
  name: 'Derby',
  venue: 'Stadium',
  category: 'sports',
  startsAt: '2030-01-05T10:00:00Z',
  price: 250,
  seatsAvailable: 5,
};

const setup = () => {
  const onBooked = vi.fn();
  const onClose = vi.fn();
  render(<BookDialog event={event} onBooked={onBooked} onClose={onClose} />);
  return { onBooked, onClose, input: screen.getByLabelText(/number of tickets/i) };
};

beforeEach(() => {
  api.bookEvent = vi.fn();
});

describe('<BookDialog />', () => {
  it('shows the running total and books the chosen quantity', async () => {
    vi.mocked(api.bookEvent).mockResolvedValue({ tickets: 3, totalPrice: 750 } as never);
    const { onBooked, input } = setup();

    await userEvent.clear(input);
    await userEvent.type(input, '3');
    expect(screen.getByText('₹750')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(api.bookEvent).toHaveBeenCalledWith(3, 3);
    expect(onBooked).toHaveBeenCalled();
  });

  it.each(['0', '6'])('disables confirm for %s tickets', async (value) => {
    const { input } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, value);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('shows the server error and stays open when booking fails', async () => {
    // A plain function (not vi.fn) so vitest does not track the rejected promise as unhandled.
    api.bookEvent = async () => {
      throw new ApiError(409, 'SOLD_OUT', 'This event is sold out');
    };
    const { onBooked } = setup();

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out');
    expect(onBooked).not.toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const { onClose } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
