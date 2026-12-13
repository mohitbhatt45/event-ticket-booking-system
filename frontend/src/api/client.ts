import type {  /// <reference types="vite/client" />
  Booking,
  BookingWithEvent,
  EventFilters,
  EventInput,
  EventItem,
  User,
} from './types';

/** Error thrown for any non-2xx response; `code` matches the backend's stable error codes. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

/** Registers a callback fired when the server rejects the current token (expired session). */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(authToken && { Authorization: `Bearer ${authToken}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // A 401 on a protected call means the stored session is no longer valid.
    if (response.status === 401 && authToken && path !== '/auth/login') onUnauthorized?.();
    throw new ApiError(
      response.status,
      data?.error?.code ?? 'UNKNOWN',
      data?.error?.message ?? 'Something went wrong',
    );
  }
  return data as T;
}

const toQuery = (filters: EventFilters): string => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== false) params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
};

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User; token: string }>('POST', '/auth/register', input),
  login: (input: { email: string; password: string }) =>
    request<{ user: User; token: string }>('POST', '/auth/login', input),

  searchEvents: (filters: EventFilters = {}) =>
    request<EventItem[]>('GET', `/events/search${toQuery(filters)}`),
  createEvent: (input: EventInput) => request<EventItem>('POST', '/events', input),
  updateEvent: (id: number, input: Partial<Omit<EventInput, 'seatsAvailable'>>) =>
    request<EventItem>('PUT', `/events/${id}`, input),
  deleteEvent: (id: number) => request<void>('DELETE', `/events/${id}`),
  addSeats: (id: number, seats: number) =>
    request<EventItem>('POST', `/events/${id}/add-seats`, { seats }),

  bookEvent: (id: number, tickets: number) =>
    request<Booking>('POST', `/events/${id}/book`, { tickets }),
  myBookings: () => request<BookingWithEvent[]>('GET', '/bookings/me'),
  cancelBooking: (id: number) => request<Booking>('POST', `/bookings/${id}/cancel`),
};
