import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export function notFound(req, res) {
  res.status(404).json({ error: { message: 'Route not found' } });
}

// Turns Mongoose's validation error into { name: 'Tool name is required', ... }.
function fieldErrors(error) {
  return Object.fromEntries(
    Object.entries(error.errors).map(([field, { name, kind, message }]) => [
      field,
      // A CastError means the value has the wrong type, e.g. "abc" for a cost.
      name === 'CastError' ? `Must be a ${kind === 'Number' ? 'number' : 'text value'}` : message,
    ]),
  );
}

// Every error response has the same shape: { error: { message, fields? } }.
// Express recognises error handlers by their four arguments, so keep "next".
export function errorHandler(error, req, res, next) {
  if (error instanceof mongoose.Error.ValidationError) {
    return res
      .status(400)
      .json({ error: { message: 'Please fix the highlighted fields', fields: fieldErrors(error) } });
  }
  if (error instanceof mongoose.Error.VersionError) {
    return res
      .status(409)
      .json({ error: { message: 'This subscription was just changed by someone else. Reload and try again.' } });
  }
  if (error instanceof AppError) {
    return res.status(error.status).json({ error: { message: error.message } });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request body is too large' } });
  }

  console.error(error);
  return res.status(500).json({ error: { message: 'Something went wrong on the server' } });
}
