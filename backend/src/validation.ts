import { z } from 'zod';
import { badRequest } from './errors';

/** Parses `data` with `schema`, converting failures into a clear 400 AppError. */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issues = result.error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
  const first = issues[0];
  const message = first.field ? `${first.field}: ${first.message}` : first.message;
  throw badRequest('VALIDATION_ERROR', message, issues);
}

const trimmed = (label: string, max = 120) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

/** Accepts any date-time string JavaScript can parse and normalises it to ISO-8601 UTC. */
const isoDateTime = z
  .string({ error: 'startsAt is required' })
  .refine((value) => !Number.isNaN(Date.parse(value)), 'startsAt must be a valid date and time')
  .transform((value) => new Date(value).toISOString());

export const registerSchema = z.object({
  name: trimmed('name', 80),
  email: z
    .string({ error: 'email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('email must be a valid email address')),
  password: z
    .string({ error: 'password is required' })
    .min(8, 'password must be at least 8 characters')
    .max(72, 'password must be at most 72 characters'),
});

export const loginSchema = z.object({
  email: z.string({ error: 'email is required' }).trim().toLowerCase(),
  password: z.string({ error: 'password is required' }).min(1, 'password is required'),
});

const eventFields = {
  code: trimmed('code', 30)
    .regex(/^[A-Za-z0-9_-]+$/, 'code may only contain letters, digits, "-" and "_"')
    .transform((code) => code.toUpperCase()),
  name: trimmed('name'),
  venue: trimmed('venue'),
  category: trimmed('category', 40).transform((category) => category.toLowerCase()),
  startsAt: isoDateTime,
  price: z
    .number({ error: 'price must be a number' })
    .min(0, 'price cannot be negative')
    .max(10_000_000, 'price is too large')
    .refine((p) => Math.round(p * 100) / 100 === p, 'price can have at most 2 decimal places'),
};

const seats = z
  .number({ error: 'seatsAvailable must be a number' })
  .int('seatsAvailable must be a whole number')
  .min(0, 'seatsAvailable cannot be negative')
  .max(1_000_000, 'seatsAvailable is too large');

export const createEventSchema = z.object({ ...eventFields, seatsAvailable: seats });

export const updateEventSchema = z
  .object({
    code: eventFields.code.optional(),
    name: eventFields.name.optional(),
    venue: eventFields.venue.optional(),
    category: eventFields.category.optional(),
    startsAt: eventFields.startsAt.optional(),
    price: eventFields.price.optional(),
  })
  .refine((changes) => Object.values(changes).some((v) => v !== undefined), {
    message: 'Provide at least one field to update',
  });

/** A bare date ("2026-12-31") as an upper bound should include that whole day. */
const dateBoundary = (endOfDay: boolean) =>
  z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a valid date')
    .transform((value) => {
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
      const iso = dateOnly ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z` : value;
      return new Date(iso).toISOString();
    });

const price = z.coerce.number().min(0, 'must be 0 or more');

/** Query-string values arrive as strings; empty ones are treated as "not provided". */
const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);

export const searchSchema = z
  .object({
    q: z.preprocess(blankToUndefined, z.string().trim().optional()),
    name: z.preprocess(blankToUndefined, z.string().trim().optional()),
    venue: z.preprocess(blankToUndefined, z.string().trim().optional()),
    category: z.preprocess(blankToUndefined, z.string().trim().optional()),
    dateFrom: z.preprocess(blankToUndefined, dateBoundary(false).optional()),
    dateTo: z.preprocess(blankToUndefined, dateBoundary(true).optional()),
    minPrice: z.preprocess(blankToUndefined, price.optional()),
    maxPrice: z.preprocess(blankToUndefined, price.optional()),
    includePast: z.preprocess(blankToUndefined, z.enum(['true', 'false']).optional()),
  })
  .refine((f) => !f.dateFrom || !f.dateTo || f.dateFrom <= f.dateTo, {
    message: 'dateFrom must not be after dateTo',
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    message: 'minPrice must not be greater than maxPrice',
  });

export const idParamSchema = z.coerce
  .number({ error: 'id must be a positive whole number' })
  .int('id must be a positive whole number')
  .positive('id must be a positive whole number');
