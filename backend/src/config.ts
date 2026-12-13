import 'dotenv/config';

export interface Config {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  databasePath: string;
  corsOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const jwtSecret = env.JWT_SECRET;
  if (
  !jwtSecret ||
  jwtSecret.length < 16 ||
  jwtSecret === 'change-me-to-a-long-random-string'
) {
  throw new Error('JWT_SECRET must be a secure, non-default string of at least 16 characters');

  }
  return {
    port: Number(env.PORT ?? 4000),
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '1d',
    databasePath: env.DATABASE_PATH ?? './data/tickets.db',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}
