import { Router } from 'express';
import * as subscriptions from '../controllers/subscriptionController.js';
import { requireJsonBody } from '../middleware/requireJsonBody.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

export const subscriptionRoutes = Router();

// Runs for every route below that has an :id in its path.
subscriptionRoutes.param('id', validateObjectId);

subscriptionRoutes.get('/', subscriptions.list);
subscriptionRoutes.get('/stats', subscriptions.stats); // must stay above "/:id"
subscriptionRoutes.get('/:id', subscriptions.get);
subscriptionRoutes.post('/', requireJsonBody, subscriptions.create);
subscriptionRoutes.patch('/:id', requireJsonBody, subscriptions.update);
subscriptionRoutes.patch('/:id/decision', requireJsonBody, subscriptions.decide);
subscriptionRoutes.post('/:id/renew', subscriptions.renew);
subscriptionRoutes.post('/:id/end', subscriptions.end);
subscriptionRoutes.delete('/:id', subscriptions.remove);
