import { AppError } from '../utils/AppError.js';

export function requireJsonBody(req, res, next) {
  const isObject = req.body && typeof req.body === 'object' && !Array.isArray(req.body);
  if (!isObject) throw new AppError(400, 'Request body must be a JSON object');
  next();
}
