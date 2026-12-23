import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Subscription } from '../src/models/Subscription.js';
import { addDays, listMonths, today } from '../src/utils/dates.js';

const TEST_URI = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/keeporlapse-test';

const app = createApp();
const thisMonth = today().slice(0, 7);
const monthsFromNow = (count) => listMonths(thisMonth, count + 1).at(-1);

const add = (overrides) =>
  Subscription.create({
    name: 'Figma',
    owner: 'Asha',
    cost: 1000,
    billingCycle: 'monthly',
    renewalDate: today(),
    ...overrides,
  });
const getDashboard = async () => (await request(app).get('/api/dashboard')).body;

beforeAll(() => mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 }));
beforeEach(() => Subscription.deleteMany({}));
afterAll(async () => {
  await Subscription.deleteMany({});
  await mongoose.disconnect();
});

describe('dashboard', () => {
  it('returns zeros when there is no data', async () => {
    const body = await getDashboard();
    expect(body).toMatchObject({
      activeCount: 0,
      monthlySpend: 0,
      yearlySavings: 0,
      decisions: { undecided: 0, keep: 0, cancel: 0 },
      renewingSoon: { pastDue: 0, thisWeek: 0, thisMonth: 0 },
    });
    expect(body.upcomingCharges).toHaveLength(12);
    expect(body.savingsHistory).toHaveLength(6);
  });

  it('adds up spend, planned spend and savings', async () => {
    await add({ cost: 1000 });
    await add({ cost: 6000, billingCycle: 'yearly', decision: 'cancel' });
    await add({ cost: 200, decision: 'cancel', endedAt: new Date() });

    expect(await getDashboard()).toMatchObject({
      activeCount: 2,
      monthlySpend: 1500,
      plannedMonthlySpend: 1000,
      yearlySavings: 2400,
      decisions: { undecided: 1, keep: 0, cancel: 1 },
    });
  });

  it('groups renewals by how soon they are', async () => {
    for (const days of [-1, 0, 7, 8, 30, 31]) await add({ renewalDate: addDays(today(), days) });
    expect((await getDashboard()).renewingSoon).toEqual({ pastDue: 1, thisWeek: 2, thisMonth: 2 });
  });

  it('puts each charge in the month it renews', async () => {
    await add({ cost: 100, renewalDate: `${thisMonth}-10` });
    await add({
      cost: 5000,
      billingCycle: 'yearly',
      renewalDate: `${monthsFromNow(3)}-10`,
      decision: 'cancel',
    });

    const { upcomingCharges } = await getDashboard();
    expect(upcomingCharges[0]).toEqual({ month: thisMonth, ifAllRenew: 100, planned: 100 });
    expect(upcomingCharges[3]).toEqual({ month: monthsFromNow(3), ifAllRenew: 5100, planned: 100 });
    expect(upcomingCharges.every(({ planned }) => planned === 100)).toBe(true);
  });

  it('counts savings from the month a subscription ended', async () => {
    await add({ cost: 100, endedAt: new Date() });
    const { savingsHistory } = await getDashboard();
    expect(savingsHistory.map(({ yearlySavings }) => yearlySavings)).toEqual([0, 0, 0, 0, 0, 1200]);
    expect(savingsHistory.at(-1).month).toBe(thisMonth);
  });
});
