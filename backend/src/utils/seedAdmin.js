import { env } from '../config/env.js';
import User from '../models/User.js';
import { validatePassword } from './validators.js';

/**
 * Creates the first admin from the ADMIN_* env vars if (and only if) no admin exists.
 * Safe to run on every start. This is how the deployed app gets its demo login
 * without needing shell access on the hosting platform.
 */
export async function seedAdmin() {
  try {
    if (await User.exists({ role: 'admin' })) return;

    const { name, username, password } = env.admin;
    const problem = password ? validatePassword(password) : 'ADMIN_PASSWORD is not set';
    if (problem) {
      console.warn(`⚠️  No admin account exists and none was created: ${problem}.`);
      return;
    }

    await User.create({ name, username, password, role: 'admin' });
    console.log(`✅ Admin account created (username: "${username}")`);
  } catch (err) {
    console.warn('⚠️  Could not create the admin account:', err.message);
  }
}
