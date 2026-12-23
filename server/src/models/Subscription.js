import mongoose from 'mongoose';
import { BILLING_CYCLES, DECISIONS } from '../config/constants.js';
import { daysBetween, isValidDate, today } from '../utils/dates.js';

// History entries are embedded because they are only ever read with their subscription.
const historyEntrySchema = new mongoose.Schema({
  message: { type: String, required: true },
  at: { type: Date, default: Date.now },
});

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tool name is required'],
      trim: true,
      maxlength: [80, 'Tool name must be 80 characters or fewer'],
    },
    owner: {
      type: String,
      required: [true, 'Owner is required, so someone makes the decision'],
      trim: true,
      maxlength: [60, 'Owner must be 60 characters or fewer'],
    },
    cost: {
      type: Number,
      required: [true, 'Cost is required'],
      min: [1, 'Cost must be at least 1'],
      max: [10_000_000, 'Cost is too large'],
    },
    billingCycle: {
      type: String,
      required: [true, 'Billing cycle is required'],
      enum: { values: BILLING_CYCLES, message: 'Billing cycle must be monthly or yearly' },
    },
    renewalDate: {
      type: String,
      required: [true, 'Renewal date is required'],
      validate: { validator: isValidDate, message: 'Enter a real date' },
    },
    purpose: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Purpose must be 500 characters or fewer'],
    },
    // The decision is about the next renewal, so it resets after each one.
    decision: { type: String, enum: DECISIONS, default: 'undecided' },
    endedAt: { type: Date, default: null }, // null while the subscription is active
    history: [historyEntrySchema],
  },
  {
    timestamps: true,
    // Makes save() fail if someone else changed the subscription after we read it.
    optimisticConcurrency: true,
    toJSON: { virtuals: true },
  },
);

// Calculated on every read, not stored. Negative when the date has passed.
subscriptionSchema.virtual('daysLeft').get(function daysLeft() {
  return daysBetween(today(), this.renewalDate);
});

// Supports the default list: active subscriptions, next renewal first.
subscriptionSchema.index({ endedAt: 1, renewalDate: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
