import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export function validateObjectId(req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid subscription id');
  next();
}
