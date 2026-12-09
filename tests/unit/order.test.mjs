// Unit tests for functions/api/order.js with a mocked fetch (fake Supabase REST + Turnstile).
// Run:  node --test tests/unit      (also run by the pytest suite)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, validate, hashIp, onRequest } from '../../functions/api/order.js';
import { makeFakeRest, TS_OK } from '../fake_rest.js';

const ENV = { SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', TURNSTILE_SECRET: 'ts_secret', IP_SALT: 'pepper' };
let uid = 0;
const newId = () => `00000000-0000-4000-8000-${String(++uid).padStart(12, '0')}`;

function body(over = {}) {
  return { client_order_id: newId(), turnstile: TS_OK, name_ar: 'ليلى', name_en: '', font: 'kufi', metal: 'silver', chain: '45',
    full_name: 'Laila Svensson', email: 'laila@example.com', phone: '+46 70 123 4567', country: 'SE', city: 'Stockholm',
    address: 'Drottninggatan 1', postal_code: '111 51', lang: 'en', gift: false, gift_note: '', ref: null, website: '', ...over };
}

function setup({ settings, rows = [], clock, tsHost = 'khatt-store.pages.dev' } = {}) {
  const db = { reservations: rows, site_settings: settings ? [{ id: 1, data: settings }] : [] };
  const t = { now: clock || Date.now() };
  const calls = [];
  const f = makeFakeRest(db, { now: () => t.now, calls, turnstileHost: tsHost });
  const send = async (b, { ip = '203.0.113.7', raw, ct = 'application/json', method = 'POST' } = {}) => {
    const req = new Request('https://khatt-store.pages.dev/api/order', {
      method, headers: { 'content-type': ct, 'cf-connecting-ip': ip }, body: method === 'GET' ? undefined : raw ?? JSON.stringify(b) });
    const res = await handle(req, ENV, f, () => t.now);
    return { status: res.status, json: await res.json() };
  };
  return { db, send, t, calls };
}

test('a valid order is saved with server prices, an order number and no raw IP', async () => {
  const { db, send } = setup();
  const r = await send(body({ country: 'PA', price: 1, shipping: 0, order_no: 999, status: 'paid' }));
  assert.equal(r.status, 201);
  assert.deepEqual([r.json.price, r.json.shipping, r.json.order_no], [49, 18, 1]);
  assert.match(r.json.ref, /^[a-z0-9]{7}$/);
  assert.equal(r.json.view_token.length, 32);
  const row = db.reservations[0];
  assert.equal(row.status, 'new');
  assert.equal(row.ip_hash, await hashIp('203.0.113.7', 'pepper'));
  assert.ok(!JSON.stringify(row).includes('203.0.113.7'), 'raw IP must not be stored');
});

test('Japan is on the country list and priced as rest of world', async () => {
  const r = await setup().send(body({ country: 'JP' }));
  assert.equal(r.status, 201);
  assert.equal(r.json.shipping, 20);
});

test('a country that is not on the list is refused', async () => {
  for (const country of ['XX', 'se', '', 'SE ', null]) {
    const r = await setup().send(body({ country }));
    assert.deepEqual([r.status, r.json.error, r.json.field], [400, 'invalid_field', 'country'], String(country));
  }
});

test('missing or wrong Turnstile token is refused before anything is written', async () => {
  for (const turnstile of [undefined, '', 'forged', 'x'.repeat(5000)]) {
    const { db, send } = setup();
    const r = await send(body({ turnstile }));
    assert.deepEqual([r.status, r.json.error], [403, 'captcha_failed']);
    assert.equal(db.reservations.length, 0);
  }
});

test('a Turnstile token solved on another site is refused', async () => {
  const r = await setup({ tsHost: 'evil.example' }).send(body());
  assert.deepEqual([r.status, r.json.error], [403, 'captcha_failed']);
});

test('Turnstile is checked with the secret, the token and the visitor IP', async () => {
  const { send, calls } = setup();
  await send(body());
  const v = calls.find(c => c.url.includes('siteverify'));
  assert.equal(v.body.get('secret'), 'ts_secret');
  assert.equal(v.body.get('response'), TS_OK);
  assert.equal(v.body.get('remoteip'), '203.0.113.7');
});

test('every field is trimmed and length-checked', async () => {
  const cases = [
    [{ name_ar: 'ا'.repeat(13) }, 'name_ar'], [{ name_ar: '', name_en: '' }, 'name'], [{ name_en: 'x'.repeat(41), name_ar: '' }, 'name_en'],
    [{ full_name: 'Al' }, 'full_name'], [{ full_name: 'x'.repeat(81) }, 'full_name'],
    [{ email: 'laila@' }, 'email'], [{ email: 'a@b.c'.padStart(255, 'a') }, 'email'],
    [{ phone: '12' }, 'phone'], [{ phone: '+46 70 123 4567<script>' }, 'phone'], [{ phone: '1'.repeat(25) }, 'phone'],
    [{ city: '  ' }, 'city'], [{ address: 'abc' }, 'address'], [{ address: 'x'.repeat(201) }, 'address'],
    [{ postal_code: '1'.repeat(17) }, 'postal_code'], [{ gift: true, gift_note: 'x'.repeat(201) }, 'gift_note'],
    [{ full_name: 'Laila‮Svensson' }, 'full_name'], [{ full_name: ['Laila'] }, 'full_name'],
    [{ font: 'comic' }, 'font'], [{ metal: 'platinum' }, 'metal'], [{ chain: '60' }, 'chain'],
    [{ client_order_id: 'abc' }, 'client_order_id'],
  ];
  for (const [over, field] of cases) {
    const r = await setup().send(body(over));
    assert.deepEqual([r.status, r.json.error, r.json.field], [400, 'invalid_field', field], JSON.stringify(over).slice(0, 80));
  }
  const ok = validate(body({ full_name: '  Laila   Svensson ', email: ' laila@example.com ', city: 'Stock\nholm', address: ' Drottninggatan 1\r\nFlat 2 ' }));
  assert.deepEqual([ok.row.full_name, ok.row.email, ok.row.city, ok.row.address], ['Laila Svensson', 'laila@example.com', 'Stock holm', 'Drottninggatan 1\nFlat 2']);
});

test('unknown fields, a gift note without gift and a bad referral are dropped', async () => {
  const { db, send } = setup();
  await send(body({ paid: 64, approval_token: 'a'.repeat(24), gift_note: 'hello', ref: 'DROP TABLE', lang: 'xx' }));
  const row = db.reservations[0];
  assert.deepEqual([row.paid, row.approval_token ?? null, row.gift_note, row.referred_by, row.lang], [0, null, null, null, 'en']);
});

test('oversized, non-JSON and wrong-method requests are refused', async () => {
  const { send } = setup();
  assert.equal((await send(null, { raw: '{"a":"' + 'x'.repeat(9000) + '"}' })).status, 413);
  assert.equal((await send(null, { raw: 'not json' })).status, 400);
  assert.equal((await send(null, { raw: '[1]' })).status, 400);
  assert.equal((await send(body(), { ct: 'text/plain' })).status, 415);
  assert.equal(onRequest().status, 405);
});

test('the honeypot field refuses the order', async () => {
  const { db, send } = setup();
  const r = await send(body({ website: 'http://spam.example' }));
  assert.equal(r.status, 400);
  assert.equal(db.reservations.length, 0);
});

test('a metal switched off in the dashboard is refused', async () => {
  const { db, send } = setup({ settings: { metals: ['silver'] } });
  const r = await send(body({ metal: 'gold' }));
  assert.deepEqual([r.status, r.json.error], [409, 'metal_unavailable']);
  assert.equal(db.reservations.length, 0);
  const on = setup({ settings: { metals: ['silver', 'gold'] } });
  const r2 = await on.send(body({ metal: 'gold' }));
  assert.deepEqual([r2.status, r2.json.price], [201, 69]);
});

test('a retry with the same client_order_id returns the same order, even with a spent Turnstile token', async () => {
  const { db, send } = setup();
  const b = body();
  const first = await send(b);
  const again = await send({ ...b, turnstile: 'spent-token' });
  assert.equal(again.status, 200);
  assert.equal(again.json.replay, true);
  assert.deepEqual([again.json.ref, again.json.order_no, again.json.view_token], [first.json.ref, first.json.order_no, first.json.view_token]);
  assert.equal(db.reservations.length, 1);
});

test('the same client_order_id with another email does not reveal the order', async () => {
  const { send } = setup();
  const b = body();
  await send(b);
  const r = await send({ ...b, email: 'mallory@example.com' });
  assert.equal(r.status, 409);
  assert.equal(r.json.view_token, undefined);
});

test('two requests racing with the same client_order_id create one order', async () => {
  const { db, send } = setup();
  const b = body();
  const [a, c] = await Promise.all([send(b), send(b)]);
  assert.equal(db.reservations.length, 1);
  assert.equal(a.json.order_no, c.json.order_no);
});

test('the same email + name + metal within 15 minutes is the same order', async () => {
  const { db, send, t } = setup();
  const first = await send(body());
  const dup = await send(body({ email: 'LAILA@example.com' })); // new tab = new client_order_id
  assert.equal(dup.status, 200);
  assert.equal(dup.json.duplicate, true);
  assert.equal(dup.json.order_no, first.json.order_no);
  assert.equal(dup.json.view_token, first.json.view_token, 'same phone: tracking link comes back');
  assert.equal(db.reservations.length, 1);
  const stranger = await send(body({ phone: '+1 555 000 0000' }));
  assert.equal(stranger.json.duplicate, true);
  assert.equal(stranger.json.view_token, undefined, 'without the phone number the tracking link is not revealed');
  // another name or another metal is a new order; so is the same one after 15 minutes
  assert.equal((await send(body({ name_ar: 'نور' }))).status, 201);
  t.now += 16 * 60e3;
  assert.equal((await send(body())).status, 201);
});

test('the 4th order from one IP within an hour is refused; another IP or an hour later is fine', async () => {
  const { db, send, t } = setup();
  for (let i = 0; i < 3; i++) assert.equal((await send(body({ email: `p${i}@example.com` }))).status, 201);
  const fourth = await send(body({ email: 'p4@example.com' }));
  assert.deepEqual([fourth.status, fourth.json.error], [429, 'rate_limited']);
  assert.equal((await send(body({ email: 'p5@example.com' }), { ip: '198.51.100.9' })).status, 201);
  t.now += 61 * 60e3;
  assert.equal((await send(body({ email: 'p6@example.com' }))).status, 201);
  assert.equal(db.reservations.length, 5);
});

test('the database rate limit is still enforced if the function check is bypassed', async () => {
  const { db, send } = setup();
  const h = await hashIp('203.0.113.7', 'pepper');
  // rows written between the function's check and its insert (race): the trigger refuses
  const f = makeFakeRest(db);
  for (let i = 0; i < 3; i++) {
    const res = await f('https://x.supabase.co/rest/v1/reservations', { method: 'POST', body: JSON.stringify({ ...validate(body({ email: `q${i}@example.com` })).row, ip_hash: h, ref_code: `abc${i}def`, view_token: 'v'.repeat(32) }) });
    assert.equal(res.status, 201);
  }
  const r = await send(body({ email: 'q9@example.com' }));
  assert.deepEqual([r.status, r.json.error], [429, 'rate_limited']);
});

test('the 101st order is refused when the drop holds 100; cancelled orders free a place', async () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, order_no: i + 1, drop_name: 'drop-01', status: i ? 'new' : 'cancelled',
    email: `o${i}@example.com`, created_at: '2026-01-01T00:00:00.000Z', ref_code: `r${String(i).padStart(5, '0')}` }));
  const { db, send } = setup({ rows });
  assert.equal((await send(body())).status, 201); // the cancelled one left one place
  const r = await send(body({ email: 'late@example.com' }, ), { ip: '198.51.100.1' });
  assert.deepEqual([r.status, r.json.error], [409, 'drop_full']);
  assert.equal(db.reservations.length, 101);
  assert.equal(db.reservations[100].order_no, 101);
});

test('missing secrets fail closed', async () => {
  const req = new Request('https://x/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body()) });
  const res = await handle(req, { SUPABASE_SERVICE_ROLE_KEY: 'k' }, async () => { throw new Error('no network expected'); });
  assert.deepEqual([res.status, (await res.json()).error], [500, 'server_error']);
});

test('a database outage is a clear error, not a crash', async () => {
  const req = () => new Request('https://x/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body()) });
  const down = async url => String(url).includes('siteverify')
    ? new Response(JSON.stringify({ success: true, action: 'order' })) : new Response('oops', { status: 503 });
  const res = await handle(req(), ENV, down);
  assert.deepEqual([res.status, (await res.json()).error], [502, 'server_error']);
});

test('the service key is sent as apikey and never echoed back', async () => {
  const { send, calls } = setup();
  const r = await send(body());
  assert.ok(!JSON.stringify(r.json).includes('sb_secret'));
  const rest = calls.filter(c => c.url.includes('/rest/v1/'));
  assert.ok(rest.length >= 3);
  assert.ok(rest.every(c => c.headers.apikey === 'sb_secret_test' && !c.headers.authorization));
});

test('Arabic-Indic and Urdu digits in the phone number are read as 0-9', async () => {
  const { db, send } = setup();
  const r = await send(body({ phone: '+٢٠ ١٠٠ ١٢٣ ٤٥٦٧', postal_code: '۱۱۵۱۱' }));
  assert.equal(r.status, 201);
  assert.deepEqual([db.reservations[0].phone, db.reservations[0].postal_code], ['+20 100 123 4567', '11511']);
});

test('a referral code that does not look like one is dropped by the database, not refused', async () => {
  const db = { reservations: [], site_settings: [] };
  const f = makeFakeRest(db);
  const row = { ...validate(body()).row, referred_by: 'IG_Story!', ref_code: 'abcdefg', view_token: 'v'.repeat(32) };
  const res = await f('https://x.supabase.co/rest/v1/reservations', { method: 'POST', body: JSON.stringify(row) });
  assert.equal(res.status, 201);
  assert.equal(db.reservations[0].referred_by, null);
});

test('private files are hidden and a broken %-escape is refused, not crashed on', async () => {
  const { onRequest } = await import('../../functions/[[path]].js');
  const go = p => onRequest({ request: new Request('https://khatt-store.pages.dev' + p), next: () => new Response('ok') });
  assert.equal((await go('/tests/%E0%A4%A')).status, 400);
  assert.equal((await go('/schema.sql')).status, 404);
  assert.equal((await go('/%2emcp.json')).status, 404);
  assert.equal((await go('/guide/silver-care')).status, 200);
});
