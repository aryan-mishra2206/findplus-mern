import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

/** validate(schema) parses req.body with a Zod schema and replaces it with the clean result. */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(result.error); // handled by errorHandler -> 422
  req[source] = result.data;
  next();
};

/** Rejects malformed ObjectIds early so they never reach the database layer. */
export const validateObjectId =
  (...params) =>
  (req, _res, next) => {
    for (const p of params) {
      if (!mongoose.isValidObjectId(req.params[p])) return next(ApiError.badRequest(`Invalid ${p}.`));
    }
    next();
  };
