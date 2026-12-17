import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

// Fail fast with a readable message instead of a confusing crash later.
const missing = ['MONGODB_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`\n❌ Missing required environment variable(s): ${missing.join(', ')}`);
  console.error('   Copy backend/.env.example to backend/.env and fill them in.\n');
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('\n❌ JWT_SECRET is too short. Use at least 32 random characters (see .env.example).\n');
  process.exit(1);
}

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Starter doctors + beds are inserted on first start when those collections are empty.
  seedReferenceData: process.env.SEED_REFERENCE_DATA !== 'false',
  // Comma-separated list -> array of allowed browser origins.
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  admin: {
    name: process.env.ADMIN_NAME || 'Administrator',
    username: (process.env.ADMIN_USERNAME || 'admin').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || '',
  },
};
