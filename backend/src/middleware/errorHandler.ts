import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors';

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
  });
};

/** Single place where thrown errors become HTTP responses. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message, details: err.details } });
  }

  const known = err as { type?: string; code?: string; errcode?: number };
  if (known.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  }
  // Safety net for a unique-constraint race the service-level pre-checks cannot see.
  // 2067 = SQLITE_CONSTRAINT_UNIQUE
  if (known.errcode === 2067) {
    return res
      .status(409)
      .json({ error: { code: 'CONFLICT', message: 'That value is already in use' } });
  }

  console.error(err);
  return res
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' } });
};
