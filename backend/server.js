import { env } from './src/config/env.js'; // must stay first: loads and validates .env
import mongoose from 'mongoose';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import { initModels } from './src/models/index.js';
import { seedAdmin } from './src/utils/seedAdmin.js';
import { seedReferenceData } from './src/utils/seedReferenceData.js';

await connectDB();
await initModels(); // builds indexes (unique UHID, no double-booking, no double-admission)
await seedAdmin();
await seedReferenceData();

const server = app.listen(env.port, () => {
  console.log(`🚀 SHAPECARE API running on http://localhost:${env.port}  (${env.isProd ? 'production' : 'development'})`);
});

// Clean shutdown (hosting platforms send SIGTERM on every redeploy).
const shutdown = (signal) => {
  console.log(`\n${signal} received — shutting down…`);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));
