import mongoose from 'mongoose';

export async function connectToDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env first.');
  }
  // Fail after 5 seconds instead of the default 30 when MongoDB is not running.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}
