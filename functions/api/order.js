/* POST /api/order — the only way an order gets into the database.
   Verifies Turnstile, validates every field, rate-limits by hashed IP and inserts with the
   service role key. Price, shipping, drop and order number are set by the database triggers,
   never taken from the browser.
   Secrets (Cloudflare Pages → Settings → Variables and Secrets):
     SUPABASE_SERVICE_ROLE_KEY, TURNSTILE_SECRET, IP_SALT        (SUPABASE_URL optional)
   Answers: 201 {ref, order_no, view_token, price, shipping}
            200 the same + replay:true      (retry with the same client_order_id)
            200 {duplicate:true, order_no, [ref, view_token], ...}   (same order sent again)
            4xx/5xx {error: code[, field]}  codes: invalid_field, captcha_failed, metal_unavailable,
                                             rate_limited, drop_full, server_error */
import { CONFIG, COUNTRIES, LANGS, OPTIONS, DEFAULT_SETTINGS } from '../_lib/data.js';

export const RATE_LIMIT = 3;                 // orders per hashed IP ...
export const RATE_WINDOW_MS = 60 * 60 * 1000; // ... per hour
export const DUP_WINDOW_MS = 15 * 60 * 1000;  // same email + name + metal within 15 min = same order
const MAX_BODY = 8 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// control characters and bidi overrides have no place in a name or an address
const BAD_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/;
const SELECT = 'ref_code,order_no,view_token,price,shipping';

// field: [min, max, required, multiline]; lengths count characters like Postgres char_length()
const TEXT = {
  name_ar:     [0, 12, false],
  name_en:     [0, 40, false],
  full_name:   [3, 80, true],
  email:       [3, 254, true],
  phone:       [7, 24, true],
  city:        [1, 80, true],
  address:     [5, 200, true, true],
  postal_code: [0, 16, false],
  gift_note:   [0, 200, false, true],
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
const fail = (status, error, extra) => json({ error, ...extra }, status);
const len = s => [...s].length;
// ٠١٢ (Arabic) and ۰۱۲ (Urdu/Persian) digits count as 0-9 in phone numbers and postcodes
export const latinDigits = s => s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) & 15));

/** Trim, normalise and check every field. Returns {row} or {field}. */
export function validate(b) {
  const row = {};
  for (const [k, [min, max, required, multi]] of Object.entries(TEXT)) {
    let v = b[k];
    if (v == null) v = '';
    if (typeof v !== 'string') return { field: k };
    v = v.normalize('NFC').replace(/\r\n?/g, '\n').trim();
    if (!multi) v = v.replace(/\s+/g, ' ');
    if (k === 'phone' || k === 'postal_code') v = latinDigits(v);
    if (BAD_CHARS.test(v) || (!multi && v.includes('\n'))) return { field: k };
    if (!v) { if (required) return { field: k }; row[k] = null; continue; }
    if (len(v) < min || len(v) > max) return { field: k };
    row[k] = v;
  }
  if (!row.name_ar && !row.name_en) return { field: 'name' };
  if (!EMAIL.test(row.email)) return { field: 'email' };
  if (!/^[0-9+()./ -]+$/.test(row.phone) || row.phone.replace(/\D/g, '').length < 7) return { field: 'phone' };
  if (!COUNTRIES.includes(b.country)) return { field: 'country' };
  if (!OPTIONS.fonts.includes(b.font)) return { field: 'font' };
  if (!OPTIONS.metals.includes(b.metal)) return { field: 'metal' };
  if (!OPTIONS.chains.includes(String(b.chain))) return { field: 'chain' };
  if (typeof b.client_order_id !== 'string' || !UUID.test(b.client_order_id)) return { field: 'client_order_id' };
  const gift = b.gift === true;
  Object.assign(row, {
    country: b.country, font: b.font, metal: b.metal, chain: String(b.chain), gift,
    gift_note: gift ? row.gift_note : null,
    lang: LANGS.includes(b.lang) ? b.lang : 'en',
    referred_by: typeof b.ref === 'string' && /^[a-z0-9]{1,16}$/.test(b.ref) ? b.ref : null,
    client_order_id: b.client_order_id.toLowerCase(),
  });
  return { row };
}

const hex = buf => Array.from(new Uint8Array(buf), x => x.toString(16).padStart(2, '0')).join('');
export async function hashIp(ip, salt) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|${salt}`)));
}
function randomCode(n) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789', bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, x => a[x % a.length]).join('');
}
const token = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const ilikeExact = s => s.replace(/[\\%_]/g, c => '\\' + c);
const digits = s => String(s || '').replace(/\D/g, '');

function db(env, fetchImpl) {
  const base = (env.SUPABASE_URL || CONFIG.SUPABASE_URL).replace(/\/$/, '') + '/rest/v1/';
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, 'content-type': 'application/json' };
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`; // legacy JWT key; sb_secret_ keys go in apikey only
  return async (path, init = {}) => {
    const res = await fetchImpl(base + path, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    let body = null;
    try { body = await res.json(); } catch (e) { /* empty body */ }
    return { ok: res.ok, status: res.status, body };
  };
}

async function verifyTurnstile(env, tokenValue, ip, host, fetchImpl) {
  if (typeof tokenValue !== 'string' || !tokenValue || tokenValue.length > 2048) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', tokenValue);
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const d = await r.json();
    if (!d.success) return false;
    if (d.action && d.action !== 'order') return false;
    if (d.hostname && host && d.hostname !== host && !d.hostname.endsWith('.' + host) && !host.endsWith('.' + d.hostname)) return false;
    return true;
  } catch (e) {
    return false;
  }
}

const shape = (o, extra) => ({ ref: o.ref_code, order_no: o.order_no, view_token: o.view_token,
  price: Number(o.price), shipping: Number(o.shipping), ...extra });

async function byClientId(q, id, email) {
  const r = await q(`reservations?client_order_id=eq.${encodeURIComponent(id)}&select=${SELECT},email&limit=1`);
  const o = r.ok && Array.isArray(r.body) && r.body[0];
  if (!o) return null;
  return String(o.email).toLowerCase() === email.toLowerCase() ? o : 'other';
}

async function softDuplicate(q, row, now) {
  const since = new Date(now() - DUP_WINDOW_MS).toISOString();
  const r = await q(`reservations?email=ilike.${encodeURIComponent(ilikeExact(row.email))}&metal=eq.${row.metal}` +
    `&status=neq.cancelled&created_at=gt.${encodeURIComponent(since)}&order=created_at.desc&limit=20` +
    `&select=${SELECT},name_ar,name_en,phone`);
  if (!r.ok || !Array.isArray(r.body)) return null;
  return r.body.find(o => (o.name_ar || '') === (row.name_ar || '') && (o.name_en || '') === (row.name_en || '')) || null;
}

// constraint name → form field, so the site can point at the right box
const CHECK_FIELD = { name: 'name', font: 'font', metal: 'metal', chain: 'chain', full_name: 'full_name', email: 'email',
  phone: 'phone', country: 'country', city: 'city', address: 'address', postal: 'postal_code', gift_note: 'gift_note' };

export async function handle(request, env, fetchImpl = fetch, now = Date.now) {
  if (request.method !== 'POST') return fail(405, 'method_not_allowed');
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return fail(415, 'invalid_field', { field: 'body' });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, 'invalid_field', { field: 'body' });
  let b;
  try { b = JSON.parse(raw); } catch (e) { return fail(400, 'invalid_field', { field: 'body' }); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(400, 'invalid_field', { field: 'body' });

  const missing = ['SUPABASE_SERVICE_ROLE_KEY', 'TURNSTILE_SECRET', 'IP_SALT'].filter(k => !env[k]);
  if (missing.length) { console.error('order: missing secrets', missing.join(',')); return fail(500, 'server_error'); }

  if (b.website) return fail(400, 'invalid_field', { field: 'website' }); // honeypot
  const v = validate(b);
  if (v.field) return fail(400, 'invalid_field', { field: v.field });
  const row = v.row;
  const q = db(env, fetchImpl);

  // a retry of an order that already went through gets the same order back (Turnstile tokens are single-use)
  const prev = await byClientId(q, row.client_order_id, row.email);
  if (prev === 'other') return fail(409, 'invalid_field', { field: 'client_order_id' });
  if (prev) return json(shape(prev, { replay: true }));

  const ip = request.headers.get('cf-connecting-ip') || '';
  const host = new URL(request.url).hostname;
  if (!await verifyTurnstile(env, b.turnstile, ip, host, fetchImpl)) return fail(403, 'captcha_failed');

  const st = await q('site_settings?id=eq.1&select=data&limit=1');
  if (!st.ok) { console.error('order: settings read failed', st.status); return fail(502, 'server_error'); }
  const S = Object.assign({}, DEFAULT_SETTINGS, (st.body && st.body[0] && st.body[0].data) || {});
  if (!(S.metals || ['silver']).includes(row.metal)) return fail(409, 'metal_unavailable');

  row.ip_hash = await hashIp(ip || 'unknown', env.IP_SALT);
  const since = new Date(now() - RATE_WINDOW_MS).toISOString();
  const recent = await q(`reservations?ip_hash=eq.${row.ip_hash}&created_at=gt.${encodeURIComponent(since)}&select=id&limit=${RATE_LIMIT}`);
  if (!recent.ok || !Array.isArray(recent.body)) { console.error('order: rate check failed', recent.status); return fail(502, 'server_error'); }
  if (recent.body.length >= RATE_LIMIT) return fail(429, 'rate_limited');

  for (let attempt = 0; attempt < 3; attempt++) {
    const ins = await q(`reservations?select=${SELECT}`, {
      method: 'POST', headers: { prefer: 'return=representation' },
      body: JSON.stringify({ ...row, status: 'new', ref_code: randomCode(7), view_token: token() }),
    });
    if (ins.ok && Array.isArray(ins.body) && ins.body[0]) return json(shape(ins.body[0]), 201);
    const e = ins.body || {}, msg = String(e.message || ''), all = `${msg} ${e.details || ''}`;
    if (msg === 'drop_full') return fail(409, 'drop_full');
    if (msg === 'rate_limited') return fail(429, 'rate_limited');
    if (msg === 'metal not available') return fail(409, 'metal_unavailable');
    if (msg === 'unknown metal') return fail(400, 'invalid_field', { field: 'metal' });
    if (msg === 'soft_duplicate' || (e.code === '23505' && /client_order/.test(all))) {
      const same = await byClientId(q, row.client_order_id, row.email);
      if (same && same !== 'other') return json(shape(same, { replay: true }));
      const dup = await softDuplicate(q, row, now);
      if (!dup) return fail(409, 'invalid_field', { field: 'client_order_id' });
      // the tracking link only goes back to someone who also knows the phone number on the order
      const mine = digits(dup.phone) === digits(row.phone);
      return json({ duplicate: true, order_no: dup.order_no, price: Number(dup.price), shipping: Number(dup.shipping),
        ...(mine ? { ref: dup.ref_code, view_token: dup.view_token } : {}) });
    }
    if (e.code === '23505' && /ref_code/.test(all)) continue; // 1 in billions: pick another code
    if (e.code === '23514') {
      const m = all.match(/reservations_(\w+?)_ck/);
      return fail(400, 'invalid_field', { field: (m && CHECK_FIELD[m[1]]) || 'body' });
    }
    console.error('order: insert failed', ins.status, e.code || '', msg.slice(0, 200));
    return fail(502, 'server_error');
  }
  return fail(502, 'server_error');
}

export const onRequestPost = ctx => handle(ctx.request, ctx.env);
export const onRequest = () => fail(405, 'method_not_allowed');
