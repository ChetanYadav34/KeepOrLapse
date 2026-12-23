import express from 'express';
import { showDashboard } from './controllers/dashboardController.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { subscriptionRoutes } from './routes/subscriptionRoutes.js';

// Builds the app without starting it, so tests can use it without a real port.
export function createApp() {
  const app = express();

  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.get('/api/dashboard', showDashboard);
  app.use('/api/subscriptions', subscriptionRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
