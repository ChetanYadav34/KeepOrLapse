import express from 'express';
import { createApp } from './app.js';
import { connectToDatabase } from './config/db.js';

// The entry point on Vercel. Local development uses server.js instead.
// Vercel starts instances on demand and never calls listen(), so each request
// makes sure the database is connected. Mongoose reuses a connection that is already open.
const app = express();

app.use(async (req, res, next) => {
  try {
    await connectToDatabase(process.env.MONGODB_URI);
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    return res.status(503).json({ error: { message: 'The database is not available. Try again soon.' } });
  }
  next();
});
app.use(createApp());

export default app;
