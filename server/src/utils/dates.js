// Renewal dates are plain "YYYY-MM-DD" strings. They mean a calendar day, not a
// moment in time, so storing them as text avoids time zone shifts. This format
// also sorts and compares correctly as text.

const DAY_MS = 24 * 60 * 60 * 1000;

export function isValidDate(text) {
  const date = new Date(`${text}T00:00:00Z`);
  // "2026-02-31" would roll over to March, so check that it comes back unchanged.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// The calendar day of a moment in time, in the app's time zone.
export function toDay(moment) {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.TIME_ZONE || 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(moment);
}

export function today() {
  return toDay(new Date());
}

export function addDays(date, days) {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

// Lists "count" months as "YYYY-MM", starting with the given one.
export function listMonths(firstMonth, count) {
  const [year, month] = firstMonth.split('-').map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, month - 1 + index, 1)).toISOString().slice(0, 7),
  );
}

// Returns the next renewal date: one month or one year later.
export function nextRenewalDate(date, billingCycle) {
  const [year, month, day] = date.split('-').map(Number);
  const monthsToAdd = billingCycle === 'yearly' ? 12 : 1;

  // Day 0 of a month is the last day of the month before it.
  const lastDay = new Date(Date.UTC(year, month + monthsToAdd, 0)).getUTCDate();
  // 31 January plus one month becomes 28 February, not 3 March.
  const next = new Date(Date.UTC(year, month - 1 + monthsToAdd, Math.min(day, lastDay)));
  return next.toISOString().slice(0, 10);
}
