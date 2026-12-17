import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000, // give up after 10s instead of hanging forever
    });
    console.log(`✅ MongoDB connected (database: ${mongoose.connection.name})`);
  } catch (err) {
    console.error('\n❌ Could not connect to MongoDB:', err.message);
    console.error('   Common causes:');
    console.error('   1. Wrong username/password in MONGODB_URI (special characters in the password must be URL-encoded)');
    console.error('   2. Your IP address is not allowed: Atlas → Network Access → Add IP Address');
    console.error('   3. Missing database name: the URI should contain ".mongodb.net/shapecare?"\n');
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => console.log('✅ MongoDB reconnected'));
}
