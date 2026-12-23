import { DECISION_WINDOW_DAYS } from '../config/constants.js';
import { Subscription } from '../models/Subscription.js';
import { AppError } from '../utils/AppError.js';
import { addDays, nextRenewalDate, today } from '../utils/dates.js';

const EDITABLE_FIELDS = ['name', 'owner', 'cost', 'billingCycle', 'renewalDate', 'purpose'];
const MAX_REASON_LENGTH = 300;

// Copies only the fields a client may set, so nobody can send their own
// decision, endedAt or history in the request body.
function pickEditableFields(body) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]),
  );
}

function needsDecisionFilter() {
  return {
    endedAt: null,
    decision: 'undecided',
    renewalDate: { $lte: addDays(today(), DECISION_WINDOW_DAYS) },
  };
}

// The database filter behind each option in the "Show" menu.
const VIEW_FILTERS = {
  active: () => ({ endedAt: null }),
  'needs-decision': needsDecisionFilter,
  keep: () => ({ endedAt: null, decision: 'keep' }),
  cancel: () => ({ endedAt: null, decision: 'cancel' }),
  ended: () => ({ endedAt: { $ne: null } }),
};

// Escapes characters that have a special meaning in a regular expression,
// so a search for "Figma (EU)" matches that text literally.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function listSubscriptions({ view = 'active', search = '' }) {
  if (!Object.hasOwn(VIEW_FILTERS, view)) throw new AppError(400, 'Unknown view');
  if (typeof search !== 'string') throw new AppError(400, 'Search must be text');

  const filter = VIEW_FILTERS[view]();
  if (search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: pattern }, { owner: pattern }];
  }
  // The list does not show the history, so leave it out of the response.
  return Subscription.find(filter).select('-history').sort({ renewalDate: 1, name: 1 });
}

export async function getSubscription(id) {
  const subscription = await Subscription.findById(id);
  if (!subscription) throw new AppError(404, 'Subscription not found');
  return subscription;
}

// Ended subscriptions are kept as a record, so they cannot change any more.
async function getActiveSubscription(id) {
  const subscription = await getSubscription(id);
  if (subscription.endedAt) throw new AppError(409, 'This subscription has already ended');
  return subscription;
}

export function createSubscription(body) {
  return Subscription.create({
    ...pickEditableFields(body),
    history: [{ message: 'Subscription added' }],
  });
}

export async function updateSubscription(id, body) {
  const subscription = await getActiveSubscription(id);
  subscription.set(pickEditableFields(body));
  return subscription.save();
}

export async function decide(id, { decision, reason = '' }) {
  if (decision !== 'keep' && decision !== 'cancel') {
    throw new AppError(400, 'Decision must be keep or cancel');
  }
  if (typeof reason !== 'string' || reason.length > MAX_REASON_LENGTH) {
    throw new AppError(400, `Reason must be text of ${MAX_REASON_LENGTH} characters or fewer`);
  }

  const subscription = await getActiveSubscription(id);
  const label = decision === 'keep' ? 'Decided to keep' : 'Decided to cancel';
  subscription.decision = decision;
  subscription.history.push({ message: reason.trim() ? `${label}: ${reason.trim()}` : label });
  return subscription.save();
}

// Records that the vendor charged for another period, then starts the next one.
export async function renew(id) {
  const subscription = await getActiveSubscription(id);
  if (subscription.decision === 'cancel') {
    throw new AppError(409, 'This subscription is marked cancel. Change the decision to keep first.');
  }
  if (subscription.renewalDate > today()) {
    throw new AppError(409, `This subscription does not renew until ${subscription.renewalDate}`);
  }

  const suffix = subscription.decision === 'undecided' ? ' without a decision' : '';
  subscription.history.push({ message: `Renewed on ${subscription.renewalDate}${suffix}` });
  subscription.renewalDate = nextRenewalDate(subscription.renewalDate, subscription.billingCycle);
  subscription.decision = 'undecided';
  return subscription.save();
}

// Records that the subscription was really cancelled with the vendor.
export async function end(id) {
  const subscription = await getActiveSubscription(id);
  if (subscription.decision !== 'cancel') {
    throw new AppError(409, 'Mark this subscription cancel before ending it');
  }

  subscription.endedAt = new Date();
  subscription.history.push({ message: 'Cancelled with the vendor' });
  return subscription.save();
}

export async function deleteSubscription(id) {
  const subscription = await Subscription.findByIdAndDelete(id);
  if (!subscription) throw new AppError(404, 'Subscription not found');
}

export async function getStats() {
  // Converts every cost to a yearly amount so the two billing cycles can be added up.
  const yearlyCost = { $cond: [{ $eq: ['$billingCycle', 'yearly'] }, '$cost', { $multiply: ['$cost', 12] }] };

  const [totals, needsDecision] = await Promise.all([
    Subscription.aggregate([
      { $group: { _id: { $eq: ['$endedAt', null] }, count: { $sum: 1 }, yearly: { $sum: yearlyCost } } },
    ]),
    Subscription.countDocuments(needsDecisionFilter()),
  ]);

  const active = totals.find((group) => group._id === true);
  const ended = totals.find((group) => group._id === false);
  return {
    activeCount: active?.count ?? 0,
    needsDecision,
    monthlySpend: (active?.yearly ?? 0) / 12,
    yearlySavings: ended?.yearly ?? 0,
  };
}
