import { RequestHandler, Router } from 'express';
import { currentUser, requireAdmin } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import {
  createEventSchema,
  idParamSchema,
  parse,
  searchSchema,
  updateEventSchema,
} from '../validation';

export function eventRoutes(
  events: EventService,
  bookings: BookingService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Declared before "/:id" so "search" is not read as an id.
  router.get('/search', (req, res) => {
    const { includePast, ...filters } = parse(searchSchema, req.query);
    res.json(events.search({ ...filters, includePast: includePast === 'true' }));
  });

  router.get('/:id', (req, res) => {
    res.json(events.get(parse(idParamSchema, req.params.id)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(events.create(parse(createEventSchema, req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const id = parse(idParamSchema, req.params.id);
    res.json(events.update(id, parse(updateEventSchema, req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(parse(idParamSchema, req.params.id));
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const id = parse(idParamSchema, req.params.id);
    res.json(events.addSeats(id, req.body?.seats));
  });

  router.post('/:id/book', (req, res) => {
    const id = parse(idParamSchema, req.params.id);
    const booking = bookings.book(currentUser(req).id, id, req.body?.tickets);
    res.status(201).json(booking);
  });

  return router;
}
