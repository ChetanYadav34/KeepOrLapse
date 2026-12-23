import { describe, expect, it } from 'vitest';
import { describeDaysLeft, formatDay, formatMoney, formatMonth } from './format.js';

describe('describeDaysLeft', () => {
  it.each([
    [12, 'Renews in 12 days'],
    [1, 'Renews tomorrow'],
    [0, 'Renews today'],
    [-1, 'Was due yesterday'],
    [-5, 'Was due 5 days ago'],
  ])('describes %d as "%s"', (days, expected) => {
    expect(describeDaysLeft(days)).toBe(expected);
  });
});

describe('formatting', () => {
  it('groups rupees the Indian way', () => {
    expect(formatMoney(150000)).toBe('₹1,50,000');
  });

  it('names a month, with or without its year', () => {
    expect(formatMonth('2027-01')).toBe('Jan');
    expect(formatMonth('2027-01', { withYear: true })).toBe('Jan 2027');
  });

  it('keeps the calendar day of a renewal date', () => {
    expect(formatDay('2026-03-15')).toBe('15 Mar 2026');
  });
});
