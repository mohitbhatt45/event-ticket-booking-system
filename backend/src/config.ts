import 'dotenv/config';

const DEFAULT_JWT_SECRET = 'change-me-to-a-long-random-string';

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
    jwtSecret === DEFAULT_JWT_SECRET
  ) {
    throw new Error(
      'JWT_SECRET must be a secure, non-default string of at least 16 characters'
    );
  }

  return {
    port: Number(env.PORT ?? 4000),
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '1d',
    databasePath: env.DATABASE_PATH ?? './data/tickets.db',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}