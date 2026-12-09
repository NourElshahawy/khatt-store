// Unit tests for functions/api/track.js (find your order by number + email) against the fake Supabase REST.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, orderNumber, LOOKUP_LIMIT } from '../../functions/api/track.js';
import { hashIp } from '../../functions/api/order.js';
import { makeFakeRest } from '../fake_rest.js';

const ENV = { SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', IP_SALT: 'pepper' };
const ORDER = { id: 1, order_no: 7, ref_code: 'abc2345', view_token: 'v'.repeat(32), email: 'Laila@Example.com', status: 'new',
  full_name: 'Laila Svensson', phone: '+46 70 123 4567', address: 'Drottninggatan 1', city: 'Stockholm', country: 'SE' };

function setup({ rows = [ORDER], clock } = {}) {
  const db = { reservations: rows.map(r => ({ ...r })) };
  const t = { now: clock || Date.parse('2026-12-09T12:00:00Z') };
  const calls = [];
  const f = makeFakeRest(db, { now: () => t.now, calls });
  const send = async (b, { ip = '203.0.113.7', raw, env = ENV } = {}) => {
    const req = new Request('https://khatt-store.pages.dev/api/track', {
      method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: raw ?? JSON.stringify(b) });
    const res = await handle(req, env, f);
    return { status: res.status, json: await res.json() };
  };
  return { db, send, t, calls };
}

test('number and email that match give the normal tracking link and nothing else', async () => {
  const { send } = setup();
  for (const order_no of ['KH-0007', 'kh 7', '7', '0007', 'KH-٠٠٠٧']) {
    const r = await setup().send({ order_no, email: ' laila@example.COM ' });
    assert.equal(r.status, 200, order_no);
    assert.deepEqual(r.json, { url: `/track?o=abc2345&t=${'v'.repeat(32)}` });
  }
  const body = JSON.stringify((await send({ order_no: 'KH-0007', email: 'laila@example.com' })).json);
  for (const secret of ['Drottninggatan', '+46', 'Svensson', 'Stockholm']) assert.ok(!body.includes(secret), secret);
});

test('every mismatch gets the same answer', async () => {
  const cases = [
    { order_no: 'KH-0007', email: 'other@example.com' },   // right number, wrong email
    { order_no: 'KH-0008', email: 'laila@example.com' },   // wrong number, right email
    { order_no: 'KH-0099', email: 'nobody@example.com' },  // neither
    { order_no: 'banana', email: 'laila@example.com' },    // not a number
    { order_no: 'KH-0007', email: 'laila' },               // not an email
    { order_no: 7, email: 'laila@example.com' },           // not a string
    {},
  ];
  const answers = new Set();
  for (const c of cases) {
    const r = await setup().send(c);
    answers.add(JSON.stringify([r.status, r.json]));
  }
  assert.deepEqual([...answers], [JSON.stringify([404, { error: 'not_found' }])]);
});

test('an order without a tracking token is not found', async () => {
  const r = await setup({ rows: [{ ...ORDER, view_token: null }] }).send({ order_no: 'KH-0007', email: 'laila@example.com' });
  assert.deepEqual([r.status, r.json.error], [404, 'not_found']);
});

test('five tries an hour per connection, counted whatever they contain', async () => {
  const { send, t, db } = setup();
  for (let i = 0; i < LOOKUP_LIMIT; i++) assert.equal((await send({ order_no: 'KH-0001', email: 'x@example.com' })).status, 404);
  // the sixth try is refused even with the right details
  assert.deepEqual(Object.values(await send({ order_no: 'KH-0007', email: 'laila@example.com' })), [429, { error: 'rate_limited' }]);
  // another connection is not affected
  assert.equal((await send({ order_no: 'KH-0007', email: 'laila@example.com' }, { ip: '198.51.100.9' })).status, 200);
  // tries are stored by hashed IP only
  assert.ok(db.track_lookups.every(x => /^[0-9a-f]{64}$/.test(x.ip_hash)));
  const mine = await hashIp('203.0.113.7', 'pepper');
  assert.ok(db.track_lookups.some(x => x.ip_hash === mine));
  assert.ok(!JSON.stringify(db.track_lookups).includes('203.0.113.7'));
  // an hour later it works again
  t.now += 61 * 60e3;
  assert.equal((await send({ order_no: 'KH-0007', email: 'laila@example.com' })).status, 200);
});

test('the try is counted before the order is looked up', async () => {
  const { send, calls } = setup();
  await send({ order_no: 'KH-0007', email: 'laila@example.com' });
  const paths = calls.map(c => new URL(c.url).pathname);
  assert.ok(paths[0].endsWith('/rpc/track_lookup_hit'), paths.join(' '));
  assert.ok(paths[1].endsWith('/reservations'));
  assert.match(calls[1].url, /select=ref_code,view_token,email&/);
});

test('missing secrets, bad bodies and other methods are refused', async () => {
  assert.equal((await setup().send({ order_no: '7', email: 'laila@example.com' }, { env: { IP_SALT: 'x' } })).status, 500);
  assert.equal((await setup().send(null, { raw: '{oops' })).status, 400);
  assert.equal((await setup().send(null, { raw: 'x'.repeat(3000) })).status, 413);
  const res = await handle(new Request('https://k.dev/api/track', { method: 'GET' }), ENV, makeFakeRest({}));
  assert.equal(res.status, 405);
});

test('order numbers are read the way customers write them', () => {
  assert.equal(orderNumber('KH-0042'), 42);
  assert.equal(orderNumber('kh42'), 42);
  assert.equal(orderNumber(' KH - 42 '), 42);
  assert.equal(orderNumber('۴۲'), 42);
  assert.equal(orderNumber('KH-0000'), null);
  assert.equal(orderNumber('42; drop table'), null);
  assert.equal(orderNumber('12345678'), null);
});
