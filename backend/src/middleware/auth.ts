import { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../errors';
import { AuthService } from '../services/authService';
import { User } from '../types';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches `req.user`. */
export const authenticate =
  (auth: AuthService) => (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw unauthorized();
    req.user = auth.authenticate(token);
    next();
  };

/** Must run after `authenticate`. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') throw forbidden('Admin access required');
  next();
};

/** Returns the authenticated user; only call from handlers behind `authenticate`. */
export const currentUser = (req: Request): User => {
  if (!req.user) throw unauthorized();
  return req.user;
};
