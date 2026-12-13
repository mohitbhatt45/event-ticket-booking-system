import { api, ApiError, setAuthToken, setUnauthorizedHandler } from './client';

const respond = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

afterEach(() => {
  vi.restoreAllMocks();
  setAuthToken(null);
  setUnauthorizedHandler(null);
});

describe('api client', () => {
  it('sends the bearer token and JSON body', async () => {
    const spy = respond(201, { id: 1 });
    setAuthToken('abc');
    await api.bookEvent(5, 2);

    const [url, init] = spy.mock.calls[0];
    expect(url).toBe('/api/events/5/book');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer abc');
    expect(init?.body).toBe(JSON.stringify({ tickets: 2 }));
  });

  it('turns error responses into ApiError with the server code and message', async () => {
    respond(409, { error: { code: 'SOLD_OUT', message: 'This event is sold out' } });
    await expect(api.bookEvent(1, 1)).rejects.toMatchObject({
      status: 409,
      code: 'SOLD_OUT',
      message: 'This event is sold out',
    });
  });

  it('builds the search query string, skipping empty filters', async () => {
    const spy = respond(200, []);
    await api.searchEvents({ q: 'rock', category: '', minPrice: '100', includePast: false });
    expect(spy.mock.calls[0][0]).toBe('/api/events/search?q=rock&minPrice=100');
  });

  it('handles 204 responses without a body', async () => {
    respond(204);
    await expect(api.deleteEvent(1)).resolves.toBeUndefined();
  });

  it('notifies when an authenticated request is rejected with 401', async () => {
    respond(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setAuthToken('stale');

    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalled();
  });

  it('does not treat wrong login credentials as an expired session', async () => {
    respond(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } });
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setAuthToken('whatever');

    await expect(api.login({ email: 'a@b.c', password: 'x' })).rejects.toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
  });

  it('reports network failures clearly', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.myBookings()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
