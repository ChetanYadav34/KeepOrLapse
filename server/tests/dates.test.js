import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isValidDate, nextRenewalDate } from '../src/utils/dates.js';

describe('nextRenewalDate', () => {
  it.each([
    ['2026-03-15', 'monthly', '2026-04-15'],
    ['2026-12-10', 'monthly', '2027-01-10'],
    ['2026-01-31', 'monthly', '2026-02-28'],
    ['2026-03-15', 'yearly', '2027-03-15'],
    ['2028-02-29', 'yearly', '2029-02-28'],
  ])('%s renewed %s becomes %s', (date, cycle, expected) => {
    expect(nextRenewalDate(date, cycle)).toBe(expected);
  });
});

describe('date helpers', () => {
  it('rejects dates that do not exist or have the wrong format', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2026-02-31')).toBe(false);
    expect(isValidDate('28/02/2026')).toBe(false);
    expect(isValidDate('')).toBe(false);
  });

  it('counts days across a month end', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
    expect(daysBetween('2026-02-02', '2026-01-30')).toBe(-3);
  });
});
