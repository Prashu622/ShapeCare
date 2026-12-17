import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { USERNAME_RE, validatePassword } from '../utils/validators.js';

// Usernames nobody may self-register (the seeded admin account is created separately).
const RESERVED = new Set(['admin', 'administrator', 'root', 'superuser', 'system']);

// Compared against when the username doesn't exist, so response time doesn't reveal valid usernames.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const publicUser = (u) => ({ id: u._id, name: u.name, username: u.username, role: u.role });

/** POST /api/auth/register — public sign-up. ALWAYS creates a "staff" account. */
export const register = asyncHandler(async (req, res) => {
  const { name, username, password } = req.body || {};

  // typeof checks also block NoSQL-injection payloads such as { "username": { "$ne": null } }.
  if (typeof name !== 'string' || name.trim().length < 2) throw new HttpError(400, 'Enter your full name');
  if (typeof username !== 'string' || !USERNAME_RE.test(username.trim()))
    throw new HttpError(400, 'Username must be 3-20 letters, numbers or underscores');
  const passwordError = validatePassword(password);
  if (passwordError) throw new HttpError(400, passwordError);

  const uname = username.trim().toLowerCase();
  if (RESERVED.has(uname)) throw new HttpError(400, 'This username is reserved. Please choose another.');
  if (await User.exists({ username: uname })) throw new HttpError(409, 'Username is already taken');

  // Note: any "role" sent by the client is deliberately ignored.
  const user = await User.create({ name: name.trim(), username: uname, password, role: 'staff' });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password)
    throw new HttpError(400, 'Enter your username and password');

  const user = await User.findOne({ username: username.trim().toLowerCase() }).select('+password');
  const passwordOk = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  // One generic message for both cases, so attackers can't tell which usernames exist.
  if (!user || !passwordOk) throw new HttpError(401, 'Invalid username or password');

  res.json({ token: signToken(user), user: publicUser(user) });
});

/** GET /api/auth/me — used by the frontend to restore a session after a page refresh. */
export const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});
