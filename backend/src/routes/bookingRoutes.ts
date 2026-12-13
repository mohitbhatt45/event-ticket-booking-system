import { RequestHandler, Router } from 'express';
import { currentUser } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { idParamSchema, parse } from '../validation';

export function bookingRoutes(bookings: BookingService, authenticate: RequestHandler): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', (req, res) => {
    res.json(bookings.listForUser(currentUser(req).id));
  });

  router.post('/:id/cancel', (req, res) => {
    const id = parse(idParamSchema, req.params.id);
    res.json(bookings.cancel(currentUser(req).id, id));
  });

  return router;
}
