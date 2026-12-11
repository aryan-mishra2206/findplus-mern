import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

/** Connects to MongoDB (Atlas connection string comes from MONGODB_URI). */
export async function connectDB(uri = env.mongoUri) {
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    console.error(
      '     Check MONGODB_URI, your Atlas database user/password and the Atlas Network Access (IP allow-list).'
    );
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
