import { DECISIONS } from '../config/constants.js';
import { Subscription } from '../models/Subscription.js';
import { listMonths, nextRenewalDate, toDay, today } from '../utils/dates.js';

const MONTHS_AHEAD = 12;
const MONTHS_BACK = 6;

const toMonth = (day) => day.slice(0, 7);
const yearlyCost = ({ cost, billingCycle }) => (billingCycle === 'yearly' ? cost : cost * 12);
const sumYearly = (subscriptions) => subscriptions.reduce((total, item) => total + yearlyCost(item), 0);

// Adds up what the vendors will charge in each of the next 12 months.
// "ifAllRenew" counts everything. "planned" leaves out the ones marked cancel.
function getUpcomingCharges(active) {
  const months = listMonths(toMonth(today()), MONTHS_AHEAD);
  const charges = new Map(months.map((month) => [month, { month, ifAllRenew: 0, planned: 0 }]));
  const lastMonth = months.at(-1);

  for (const { cost, billingCycle, decision, renewalDate } of active) {
    let date = renewalDate;
    while (toMonth(date) <= lastMonth) {
      const entry = charges.get(toMonth(date)); // undefined for months already past
      if (entry) {
        entry.ifAllRenew += cost;
        if (decision !== 'cancel') entry.planned += cost;
      }
      date = nextRenewalDate(date, billingCycle);
    }
  }
  return [...charges.values()];
}

// For each of the last 6 months: the yearly cost of everything ended by then.
function getSavingsHistory(ended) {
  const thisMonth = toMonth(today());
  const [year, month] = thisMonth.split('-').map(Number);
  const firstMonth = new Date(Date.UTC(year, month - MONTHS_BACK, 1)).toISOString().slice(0, 7);

  return listMonths(firstMonth, MONTHS_BACK).map((current) => ({
    month: current,
    yearlySavings: sumYearly(ended.filter(({ endedAt }) => toMonth(toDay(endedAt)) <= current)),
  }));
}

export async function getDashboard() {
  // A team has tens of subscriptions, not millions, so it is simpler to load
  // them once and calculate here than to write several database aggregations.
  const all = await Subscription.find().select('-history');
  const active = all.filter(({ endedAt }) => endedAt === null);
  const ended = all.filter(({ endedAt }) => endedAt !== null);
  const countDue = (from, to) => active.filter(({ daysLeft }) => daysLeft >= from && daysLeft <= to).length;

  return {
    activeCount: active.length,
    monthlySpend: sumYearly(active) / 12,
    plannedMonthlySpend: sumYearly(active.filter(({ decision }) => decision !== 'cancel')) / 12,
    yearlySavings: sumYearly(ended),
    decisions: Object.fromEntries(
      DECISIONS.map((decision) => [decision, active.filter((item) => item.decision === decision).length]),
    ),
    renewingSoon: {
      pastDue: countDue(-Infinity, -1),
      thisWeek: countDue(0, 7),
      thisMonth: countDue(8, 30),
    },
    upcomingCharges: getUpcomingCharges(active),
    savingsHistory: getSavingsHistory(ended),
  };
}
