/* POST /api/track — find your order without the tracking link.
   The customer gives the order number (KH-0007, kh 7 or 7) and the email they ordered with.
   Both must match; the answer is then only the normal tracking link, never the address or phone.
   Every try counts against the hashed IP: at most 5 an hour (track_lookup_hit() in
   migrations/2026-12-09-track-lookup.sql). Any mismatch gets the same answer, so the endpoint does
   not tell whether an order number exists.
   Secrets: SUPABASE_SERVICE_ROLE_KEY, IP_SALT (SUPABASE_URL optional)
   Answers: 200 {url}   404 {error:'not_found'}   429 {error:'rate_limited'}   4xx/5xx {error} */
import { CONFIG } from '../_lib/data.js';
import { hashIp, latinDigits } from './order.js';

export const LOOKUP_LIMIT = 5; // tries per hashed IP per hour
const MAX_BODY = 2 * 1024;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
const fail = (status, error) => json({ error }, status);

/** "KH-0007", "kh 7", "٧" → 7; anything else → null */
export function orderNumber(v) {
  if (typeof v !== 'string') return null;
  const m = latinDigits(v.normalize('NFKC')).trim().match(/^(?:kh[\s-]*)?0*(\d{1,7})$/i);
  return m && Number(m[1]) > 0 ? Number(m[1]) : null;
}

export async function handle(request, env, fetchImpl = fetch) {
  if (request.method !== 'POST') return fail(405, 'method_not_allowed');
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return fail(415, 'invalid_body');
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, 'invalid_body');
  let b;
  try { b = JSON.parse(raw); } catch (e) { return fail(400, 'invalid_body'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(400, 'invalid_body');

  const missing = ['SUPABASE_SERVICE_ROLE_KEY', 'IP_SALT'].filter(k => !env[k]);
  if (missing.length) { console.error('track: missing secrets', missing.join(',')); return fail(500, 'server_error'); }

  const base = (env.SUPABASE_URL || CONFIG.SUPABASE_URL).replace(/\/$/, '') + '/rest/v1/';
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, 'content-type': 'application/json' };
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`;

  // count the try first, whatever it contains
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  let tries;
  try {
    const r = await fetchImpl(base + 'rpc/track_lookup_hit', { method: 'POST', headers, body: JSON.stringify({ h: await hashIp(ip, env.IP_SALT) }) });
    tries = r.ok ? Number(await r.json()) : NaN;
    if (!r.ok) console.error('track: rate check failed', r.status);
  } catch (e) { console.error('track: rate check failed', String(e).slice(0, 200)); }
  if (!Number.isFinite(tries)) return fail(502, 'server_error');
  if (tries > LOOKUP_LIMIT) return fail(429, 'rate_limited');

  const no = orderNumber(b.order_no);
  const email = typeof b.email === 'string' ? b.email.normalize('NFC').trim().toLowerCase() : '';
  if (!no || !EMAIL.test(email) || email.length > 254) return fail(404, 'not_found');

  let o = null;
  try {
    const r = await fetchImpl(base + `reservations?order_no=eq.${no}&select=ref_code,view_token,email&limit=1`, { headers });
    if (!r.ok) { console.error('track: lookup failed', r.status); return fail(502, 'server_error'); }
    o = (await r.json())[0] || null;
  } catch (e) { console.error('track: lookup failed', String(e).slice(0, 200)); return fail(502, 'server_error'); }
  if (!o || !o.view_token || String(o.email || '').trim().toLowerCase() !== email) return fail(404, 'not_found');
  return json({ url: `/track?o=${encodeURIComponent(o.ref_code)}&t=${encodeURIComponent(o.view_token)}` });
}

export const onRequestPost = ctx => handle(ctx.request, ctx.env);
export const onRequest = () => fail(405, 'method_not_allowed');
