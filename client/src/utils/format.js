const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatMoney(amount) {
  return rupees.format(amount);
}

// A short form for chart axes, where space is tight: ₹1.5L means 1,50,000.
const compactRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatShortMoney(amount) {
  return compactRupees.format(amount);
}

export function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

// Renewal dates are calendar days ("2026-03-15"), so format them in UTC.
// Otherwise a user west of UTC would see the day before.
export function formatDay(date) {
  return new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });
}

// "2026-03" becomes "Mar", or "Mar 2026" with the year.
export function formatMonth(month, { withYear = false } = {}) {
  return new Date(`${month}-01`).toLocaleDateString('en-IN', {
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

export function describeDaysLeft(days) {
  if (days === 0) return 'Renews today';
  if (days === 1) return 'Renews tomorrow';
  if (days === -1) return 'Was due yesterday';
  return days > 0 ? `Renews in ${days} days` : `Was due ${-days} days ago`;
}
