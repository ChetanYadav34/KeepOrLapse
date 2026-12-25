import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Subscription } from '../src/models/Subscription.js';
import { subscriptionsToCsv } from '../src/utils/csv.js';
import { addDays, nextRenewalDate, today } from '../src/utils/dates.js';

// A separate database, so running the tests never touches your real data.
const TEST_URI = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/keeporlapse-test';
const BASE = '/api/subscriptions';

const app = createApp();
const inDays = (days) => addDays(today(), days);
const valid = () => ({
  name: 'Figma',
  owner: 'Asha',
  cost: 1200,
  billingCycle: 'monthly',
  renewalDate: inDays(10),
});

async function add(overrides = {}) {
  const res = await request(app).post(BASE).send({ ...valid(), ...overrides });
  expect(res.status).toBe(201);
  return res.body;
}
const list = (query) => request(app).get(BASE).query(query);
const names = async (query) => (await list(query)).body.map((subscription) => subscription.name);
const decide = (id, decision, reason) =>
  request(app).patch(`${BASE}/${id}/decision`).send({ decision, reason });
const renew = (id) => request(app).post(`${BASE}/${id}/renew`);
const end = (id) => request(app).post(`${BASE}/${id}/end`);

beforeAll(() => mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 }));
beforeEach(() => Subscription.deleteMany({}));
afterAll(async () => {
  await Subscription.deleteMany({});
  await mongoose.disconnect();
});

describe('adding a subscription', () => {
  it('saves it as undecided with a first history entry', async () => {
    const created = await add();
    expect(created).toMatchObject({ ...valid(), decision: 'undecided', endedAt: null, daysLeft: 10 });

    const saved = await Subscription.findById(created._id);
    expect(saved.name).toBe('Figma');
    expect(saved.history).toHaveLength(1);
  });

  it('returns a message for each invalid field and saves nothing', async () => {
    const res = await request(app)
      .post(BASE)
      .send({ name: ' ', cost: 'abc', billingCycle: 'weekly', renewalDate: '2026-02-31' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toMatchObject({
      name: 'Tool name is required',
      cost: 'Must be a number',
      renewalDate: 'Enter a real date',
    });
    expect(Object.keys(res.body.error.fields).sort()).toEqual([
      'billingCycle',
      'cost',
      'name',
      'owner',
      'renewalDate',
    ]);
    expect(await Subscription.countDocuments()).toBe(0);
  });

  it('ignores a decision or end date sent by the client', async () => {
    const created = await add({ decision: 'keep', endedAt: new Date() });
    expect(created).toMatchObject({ decision: 'undecided', endedAt: null });
  });

  it('rejects broken JSON and a missing body', async () => {
    const broken = await request(app).post(BASE).set('Content-Type', 'application/json').send('{"name":');
    expect(broken.status).toBe(400);
    expect((await request(app).post(BASE)).status).toBe(400);
  });
});

describe('listing subscriptions', () => {
  it('shows active ones, next renewal first, without history', async () => {
    await add({ name: 'Later', renewalDate: inDays(50) });
    await add({ name: 'Sooner', renewalDate: inDays(5) });
    const { body } = await list({});
    expect(body.map((subscription) => subscription.name)).toEqual(['Sooner', 'Later']);
    expect(body[0]).not.toHaveProperty('history');
  });

  it('asks for a decision up to and including 30 days before renewal', async () => {
    await add({ name: 'Overdue', renewalDate: inDays(-2) });
    await add({ name: 'Day 30', renewalDate: inDays(30) });
    await add({ name: 'Day 31', renewalDate: inDays(31) });
    const decided = await add({ name: 'Decided' });
    await decide(decided._id, 'keep');

    expect(await names({ view: 'needs-decision' })).toEqual(['Overdue', 'Day 30']);
    expect(await names({ view: 'keep' })).toEqual(['Decided']);
  });

  it('searches name and owner, treating special characters as plain text', async () => {
    await add({ name: 'Zoom (EU)', owner: 'Meera' });
    expect(await names({ search: 'meera' })).toEqual(['Zoom (EU)']);
    expect(await names({ search: '(eu)' })).toEqual(['Zoom (EU)']);
    expect(await names({ search: '.*' })).toEqual([]);
  });

  it('rejects an unknown view', async () => {
    expect((await list({ view: 'everything' })).status).toBe(400);
    expect((await list({ view: 'constructor' })).status).toBe(400);
  });
});

describe('exporting subscriptions', () => {
  it('returns CSV with an attachment filename', async () => {
    await add();
    const response = await request(app).get(`${BASE}/export`);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^text\/csv(?:;|$)/);
    expect(response.headers['content-disposition']).toBe('attachment; filename=subscriptions.csv');
  });

  it('uses the same view and search filters as the list', async () => {
    const match = await add({ name: 'Search Figma' });
    await decide(match._id, 'keep');
    const wrongView = await add({ name: 'Search Cancelled' });
    await decide(wrongView._id, 'cancel');
    const wrongSearch = await add({ name: 'Other Figma' });
    await decide(wrongSearch._id, 'keep');

    const filters = { view: 'keep', search: 'Search' };
    const listed = await list(filters);
    const exported = await request(app).get(`${BASE}/export`).query(filters);

    expect(listed.body.map(({ name }) => name)).toEqual(['Search Figma']);
    expect(exported.text).toBe(subscriptionsToCsv(listed.body));
  });

  it('quotes cells, protects formula-leading text, and preserves costs and dates', async () => {
    await add({
      name: 'Comma, "quote"\nand newline',
      owner: '=owner',
      cost: 9876,
      renewalDate: '2026-02-28',
      purpose: '+purpose',
    });
    for (const name of ['=formula', '+formula', '-formula', '@formula']) await add({ name });

    const { text } = await request(app).get(`${BASE}/export`);

    expect(text).toContain('"Comma, ""quote""\nand newline"');
    expect(text).toContain("\"'=owner\"");
    expect(text).toContain("\"'+purpose\"");
    for (const name of ['=formula', '+formula', '-formula', '@formula']) {
      expect(text).toContain(`"'${name}"`);
    }
    expect(text).toContain('"9876","monthly","2026-02-28"');
  });

  it('returns the quoted header row when no subscriptions match', async () => {
    const { text } = await request(app).get(`${BASE}/export`).query({ view: 'keep' });

    expect(text).toBe(
      '"Name","Owner","Cost","Billing cycle","Renewal date","Purpose","Decision","Ended at"\r\n',
    );
  });
});

describe('one subscription', () => {
  it('returns 404 for an unknown id and 400 for a malformed one', async () => {
    const unknownId = new mongoose.Types.ObjectId();
    expect((await request(app).get(`${BASE}/${unknownId}`)).status).toBe(404);
    expect((await request(app).get(`${BASE}/not-an-id`)).status).toBe(400);
  });

  it('updates details and validates them', async () => {
    const { _id } = await add();
    const updated = await request(app).patch(`${BASE}/${_id}`).send({ cost: 1500 });
    expect(updated.body).toMatchObject({ cost: 1500, name: 'Figma' });

    const invalid = await request(app).patch(`${BASE}/${_id}`).send({ cost: 0 });
    expect(invalid.status).toBe(400);
    expect((await Subscription.findById(_id)).cost).toBe(1500);
  });

  it('deletes it', async () => {
    const { _id } = await add();
    expect((await request(app).delete(`${BASE}/${_id}`)).status).toBe(204);
    expect((await request(app).delete(`${BASE}/${_id}`)).status).toBe(404);
  });
});

describe('deciding', () => {
  it('saves the decision and reason, and allows a change of mind', async () => {
    const { _id } = await add();
    const cancelled = await decide(_id, 'cancel', 'Nobody uses it');
    expect(cancelled.body.decision).toBe('cancel');
    expect(cancelled.body.history.at(-1).message).toBe('Decided to cancel: Nobody uses it');

    expect((await decide(_id, 'keep')).body.decision).toBe('keep');
  });

  it('rejects an unknown decision and a reason that is too long', async () => {
    const { _id } = await add();
    expect((await decide(_id, 'maybe')).status).toBe(400);
    expect((await decide(_id, 'keep', 'x'.repeat(301))).status).toBe(400);
  });
});

describe('renewing', () => {
  it('moves the date forward and asks for a new decision', async () => {
    const { _id } = await add({ renewalDate: today() });
    await decide(_id, 'keep');
    const { body } = await renew(_id);
    expect(body).toMatchObject({
      renewalDate: nextRenewalDate(today(), 'monthly'),
      decision: 'undecided',
    });
    expect(body.history.at(-1).message).toBe(`Renewed on ${today()}`);
  });

  it('records when a renewal happened without a decision', async () => {
    const { _id } = await add({ renewalDate: today() });
    expect((await renew(_id)).body.history.at(-1).message).toMatch(/without a decision$/);
  });

  it('refuses before the renewal date, or when marked cancel', async () => {
    const early = await add({ renewalDate: inDays(1) });
    expect((await renew(early._id)).status).toBe(409);

    const cancelled = await add({ renewalDate: today() });
    await decide(cancelled._id, 'cancel');
    expect((await renew(cancelled._id)).status).toBe(409);
  });
});

describe('ending', () => {
  it('only works after a cancel decision, and then locks the record', async () => {
    const { _id } = await add();
    expect((await end(_id)).status).toBe(409);

    await decide(_id, 'cancel');
    const ended = await end(_id);
    expect(ended.body.endedAt).not.toBeNull();

    expect(await names({})).toEqual([]);
    expect(await names({ view: 'ended' })).toEqual(['Figma']);
    expect((await decide(_id, 'keep')).status).toBe(409);
    expect((await request(app).patch(`${BASE}/${_id}`).send({ cost: 5 })).status).toBe(409);
  });
});

describe('simultaneous changes', () => {
  it('refuses the second save when two people change the same subscription', async () => {
    const { _id } = await add();
    const first = await Subscription.findById(_id);
    const second = await Subscription.findById(_id);
    first.decision = 'keep';
    second.decision = 'cancel';
    await first.save();
    await expect(second.save()).rejects.toThrow(mongoose.Error.VersionError);
  });
});
