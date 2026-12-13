import cors from 'cors';
import express, { Express } from 'express';
import { Config } from './config';
import { createTransactionRunner, Db } from './db';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { Clock } from './types';

export interface AppDependencies {
  db: Db;
  config: Pick<Config, 'jwtSecret' | 'jwtExpiresIn' | 'corsOrigin'>;
  clock?: Clock;
  bcryptRounds?: number;
}

/** Composition root: builds the object graph and mounts the HTTP routes. */
export function createApp({
  db,
  config,
  clock = () => new Date(),
  bcryptRounds,
}: AppDependencies): Express {
  const transaction = createTransactionRunner(db);

  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const bookings = new BookingRepository(db);

  const authService = new AuthService(users, config, bcryptRounds);
  const eventService = new EventService(events, bookings, transaction, clock);
  const bookingService = new BookingService(events, bookings, transaction, clock);
  const requireLogin = authenticate(authService);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventRoutes(eventService, bookingService, requireLogin));
  app.use('/api/bookings', bookingRoutes(bookingService, requireLogin));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
