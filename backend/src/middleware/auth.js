import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

/** Requires a valid "Authorization: Bearer <token>" header and attaches the user to req.user. */
export const protect = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please sign in to continue');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }

  // Re-check the database so deleted accounts lose access immediately.
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'This account no longer exists');

  req.user = user;
  next();
});

/** Use after `protect`: requireRole('admin') -> 403 for anyone else. */
export const requireRole =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : next(new HttpError(403, 'You do not have permission to do this'));
