import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongoUri, {
      autoIndex: true,
    });
    const hostInfo = mongoose.connection.host;
    const dbName = mongoose.connection.name;
    console.log(`[DB] Terhubung ke MongoDB (${hostInfo}/${dbName})`);
  } catch (err) {
    console.error(`[DB] Gagal terhubung ke MongoDB: ${err.message}`);
    process.exit(1);
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
