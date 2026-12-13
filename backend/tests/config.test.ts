import { loadConfig } from '../src/config';

describe('loadConfig', () => {
  it('requires a sufficiently long JWT secret', () => {
    expect(() => loadConfig({})).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('applies defaults', () => {
    const config = loadConfig({ JWT_SECRET: 'a-sufficiently-long-secret' });
    expect(config).toMatchObject({ port: 4000, jwtExpiresIn: '1d' });
  });

  it('reads overrides from the environment', () => {
    const config = loadConfig({ JWT_SECRET: 'a-sufficiently-long-secret', PORT: '8080' });
    expect(config.port).toBe(8080);
  });
    it('rejects the default example JWT secret', () => {
    expect(() =>
      loadConfig({
        JWT_SECRET: 'change-me-to-a-long-random-string',
      })
    ).toThrow(/JWT_SECRET/);
  });
});
