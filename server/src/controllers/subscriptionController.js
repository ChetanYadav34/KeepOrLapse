import * as subscriptionService from '../services/subscriptionService.js';
import { subscriptionsToCsv } from '../utils/csv.js';

// Express 5 passes rejected promises to the error handler by itself,
// so these functions do not need try/catch.

export async function list(req, res) {
  res.json(await subscriptionService.listSubscriptions(req.query));
}

export async function exportCsv(req, res) {
  const subscriptions = await subscriptionService.listSubscriptions(req.query);
  res.type('text/csv').attachment('subscriptions.csv').send(subscriptionsToCsv(subscriptions));
}

export async function get(req, res) {
  res.json(await subscriptionService.getSubscription(req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await subscriptionService.createSubscription(req.body));
}

export async function update(req, res) {
  res.json(await subscriptionService.updateSubscription(req.params.id, req.body));
}

export async function decide(req, res) {
  res.json(await subscriptionService.decide(req.params.id, req.body));
}

export async function renew(req, res) {
  res.json(await subscriptionService.renew(req.params.id));
}

export async function end(req, res) {
  res.json(await subscriptionService.end(req.params.id));
}

export async function remove(req, res) {
  await subscriptionService.deleteSubscription(req.params.id);
  res.status(204).end();
}
