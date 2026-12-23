// Adds sample subscriptions to an empty database: npm run seed
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectToDatabase } from './config/db.js';
import { Subscription } from './models/Subscription.js';
import { addDays, today } from './utils/dates.js';

const inDays = (days) => addDays(today(), days);
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const history = [{ message: 'Subscription added' }];

const samples = [
  {
    name: 'Figma',
    owner: 'Asha',
    cost: 4200,
    billingCycle: 'monthly',
    renewalDate: inDays(4),
    purpose: 'Design files and handover to developers.',
    history,
  },
  {
    name: 'Postman',
    owner: 'Ravi',
    cost: 28000,
    billingCycle: 'yearly',
    renewalDate: inDays(12),
    purpose: 'Shared API collections for the backend team.',
    decision: 'cancel',
    history: [...history, { message: 'Decided to cancel: only two people still use it' }],
  },
  {
    name: 'Zoom',
    owner: 'Meera',
    cost: 1300,
    billingCycle: 'monthly',
    renewalDate: inDays(-1),
    purpose: 'Client calls.',
    decision: 'keep',
    history: [...history, { message: 'Decided to keep: needed for client calls' }],
  },
  {
    name: 'GitHub Team',
    owner: 'Ravi',
    cost: 36000,
    billingCycle: 'yearly',
    renewalDate: inDays(140),
    purpose: 'Private repositories and code review.',
    history,
  },
  {
    name: 'Notion',
    owner: 'Meera',
    cost: 1600,
    billingCycle: 'monthly',
    renewalDate: inDays(9),
    purpose: 'Team wiki and meeting notes.',
    history,
  },
  {
    name: 'Sentry',
    owner: 'Ravi',
    cost: 2200,
    billingCycle: 'monthly',
    renewalDate: inDays(22),
    purpose: 'Error tracking for the web app.',
    history,
  },
  {
    name: 'Trello Premium',
    owner: 'Asha',
    cost: 900,
    billingCycle: 'monthly',
    renewalDate: inDays(-40),
    purpose: 'Replaced by GitHub Projects.',
    decision: 'cancel',
    endedAt: daysAgo(45),
    history: [...history, { message: 'Decided to cancel' }, { message: 'Cancelled with the vendor' }],
  },
  {
    name: 'Canva Pro',
    owner: 'Meera',
    cost: 6000,
    billingCycle: 'yearly',
    renewalDate: inDays(-95),
    purpose: 'Social media images. The team moved to Figma.',
    decision: 'cancel',
    endedAt: daysAgo(100),
    history: [...history, { message: 'Decided to cancel' }, { message: 'Cancelled with the vendor' }],
  },
];

try {
  await connectToDatabase(process.env.MONGODB_URI);
  if ((await Subscription.countDocuments()) > 0) {
    console.log('The database already has subscriptions, so nothing was added.');
  } else {
    await Subscription.create(samples);
    console.log(`Added ${samples.length} sample subscriptions.`);
  }
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
