/* Fake Supabase REST (PostgREST) + Turnstile siteverify, for tests of functions/api/order.js.
   Used by the Node unit tests and, in the browser tests, by the mock of POST /api/order
   (tests/fake_supabase.js), so the real endpoint code runs against it.
   Mirrors migrations/2026-12-09-hardening.sql and schema.sql — keep them in step:
     reservation_guard(): client_order_id unique, soft duplicate (15 min), 3 per ip_hash per hour, drop cap
     set_order_prices(): metal enabled, price and shipping from settings
     CHECK constraints (reservations_*_ck), order_no sequence, ref_code unique
   and migrations/2026-12-09-track-lookup.sql: track_lookup_hit() counts tries per hashed IP in the last hour */
import { COUNTRIES, ZONES, DEFAULT_SETTINGS } from '../functions/_lib/data.js';

export const TS_OK = 'ok-token'; // the only Turnstile token the fake siteverify accepts

const pgError = (status, code, message, details = null) => ({ status, body: { code, message, details, hint: null } });
const len = s => [...String(s ?? '')].length;
const between = (s, a, b) => s != null && len(s) >= a && len(s) <= b;

// the CHECK constraints, same names as in the migration
export const CHECKS = {
  reservations_name_ck: r => !!((r.name_ar || '') || (r.name_en || '')) && len(r.name_ar) <= 12 && len(r.name_en) <= 40,
  reservations_font_ck: r => ['ruqaa', 'kufi', 'naskh', 'bold'].includes(r.font),
  reservations_metal_ck: r => ['silver', 'gold'].includes(r.metal),
  reservations_chain_ck: r => ['40', '45', '50'].includes(r.chain),
  reservations_full_name_ck: r => between(r.full_name, 3, 80),
  reservations_email_ck: r => len(r.email) <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email || ''),
  reservations_phone_ck: r => len(r.phone) <= 24 && /^[0-9+()./ -]+$/.test(r.phone || '') && String(r.phone).replace(/\D/g, '').length >= 7,
  reservations_country_ck: r => COUNTRIES.includes(r.country),
  reservations_city_ck: r => between(r.city, 1, 80),
  reservations_address_ck: r => between(r.address, 5, 200),
  reservations_postal_ck: r => r.postal_code == null || len(r.postal_code) <= 16,
  reservations_gift_note_ck: r => r.gift_note == null || len(r.gift_note) <= 200,
  reservations_lang_ck: r => r.lang == null || ['en', 'ar', 'fr', 'es', 'de', 'tr', 'id', 'ms', 'ur', 'nl'].includes(r.lang),
  reservations_ref_ck: r => /^[a-z0-9]{4,16}$/.test(r.ref_code || '') && (r.referred_by == null || /^[a-z0-9]{1,16}$/.test(r.referred_by)),
  reservations_tokens_ck: r => (r.view_token == null || between(r.view_token, 24, 128)) && (r.approval_token == null || between(r.approval_token, 16, 128)),
  reservations_status_ck: r => ['new', 'deposit_paid', 'drawing_sent', 'changes_requested', 'approved', 'cutting', 'shipped', 'delivered', 'cancelled'].includes(r.status),
  reservations_ip_hash_ck: r => r.ip_hash == null || /^[0-9a-f]{64}$/.test(r.ip_hash),
};

const zoneOf = cc => Object.keys(ZONES).find(z => ZONES[z].includes(cc)) || 'ROW';

function filterOf(key, raw) {
  const i = raw.indexOf('.'), op = raw.slice(0, i), v = raw.slice(i + 1);
  const get = r => (r[key] == null ? null : String(r[key]));
  if (op === 'eq') return r => get(r) === v;
  if (op === 'neq') return r => get(r) !== v;
  if (op === 'gt') return r => r[key] != null && r[key] > v;
  if (op === 'ilike') {
    const re = new RegExp('^' + v.replace(/\\([\\%_])|([%_])|([.*+?^${}()|[\]])/g,
      (m, esc, wild, sp) => esc ? '\\' + esc : wild ? (wild === '%' ? '.*' : '.') : '\\' + sp) + '$', 'i');
    return r => r[key] != null && re.test(r[key]);
  }
  throw new Error('fake_rest: unsupported filter ' + key + '=' + raw);
}

function pick(r, select) {
  if (!select || select === '*') return { ...r };
  return Object.fromEntries(select.split(',').map(c => [c, r[c] ?? null]));
}

/** db: {reservations:[], site_settings:[{id:1,data}], nextId, nextOrderNo}. now: () => ms.
    turnstileHost: the hostname siteverify reports the token was solved on. */
export function makeFakeRest(db, { now = () => Date.now(), onChange = () => {}, calls = [], turnstileHost } = {}) {
  db.reservations = db.reservations || [];
  db.site_settings = db.site_settings || [];
  db.track_lookups = db.track_lookups || [];
  db.nextId = db.nextId || 1;
  db.nextOrderNo = db.nextOrderNo || 1 + db.reservations.reduce((m, r) => Math.max(m, r.order_no || 0), 0);
  const settings = () => Object.assign({}, DEFAULT_SETTINGS, (db.site_settings.find(s => s.id === 1) || {}).data || {});
  const iso = ms => new Date(ms).toISOString();

  function insert(row) {
    const r = JSON.parse(JSON.stringify(row)), s = settings(), t = now();
    // reservation_guard()
    r.created_at = iso(t);
    r.drop_name = s.dropName || 'drop-01';
    if (r.referred_by != null && !/^[a-z0-9]{1,16}$/.test(r.referred_by)) r.referred_by = null;
    if (r.client_order_id && db.reservations.some(x => x.client_order_id === r.client_order_id))
      return pgError(409, '23505', 'duplicate_client_order');
    const dupSince = iso(t - 15 * 60e3);
    if (db.reservations.some(x => String(x.email).toLowerCase() === String(r.email).toLowerCase() &&
        (x.name_ar || '') === (r.name_ar || '') && (x.name_en || '') === (r.name_en || '') &&
        x.metal === r.metal && x.status !== 'cancelled' && x.created_at > dupSince))
      return pgError(400, 'P0001', 'soft_duplicate');
    const hourAgo = iso(t - 60 * 60e3);
    if (r.ip_hash && db.reservations.filter(x => x.ip_hash === r.ip_hash && x.created_at > hourAgo).length >= 3)
      return pgError(400, 'P0001', 'rate_limited');
    if (db.reservations.filter(x => x.drop_name === r.drop_name && x.status !== 'cancelled').length >= Number(s.dropSize || 100))
      return pgError(400, 'P0001', 'drop_full');
    // set_order_prices()
    if (!['silver', 'gold'].includes(r.metal)) return pgError(400, 'P0001', 'unknown metal');
    if (!(s.metals || ['silver']).includes(r.metal)) return pgError(400, 'P0001', 'metal not available');
    r.price = Number(s.prices[r.metal]);
    r.shipping = Number((s.shipping || {})[zoneOf(r.country)] ?? (s.shipping || {}).ROW ?? 0);
    Object.assign(r, { status: r.status || 'new', paid: 0, payments: [], history: [] });
    for (const [name, ok] of Object.entries(CHECKS))
      if (!ok(r)) return pgError(400, '23514', `new row for relation "reservations" violates check constraint "${name}"`);
    if (db.reservations.some(x => x.ref_code === r.ref_code))
      return pgError(409, '23505', 'duplicate key value violates unique constraint "reservations_ref_code_key"');
    r.id = db.nextId++;
    r.order_no = db.nextOrderNo++; // the sequence is used only by rows that get in
    db.reservations.push(r);
    onChange(db);
    return { status: 201, body: [r] };
  }

  async function fetchImpl(url, init = {}) {
    const u = new URL(url), method = (init.method || 'GET').toUpperCase();
    calls.push({ method, url: String(url), body: init.body, headers: init.headers || {} });
    let out;
    if (u.hostname === 'challenges.cloudflare.com') {
      const tok = init.body && init.body.get ? init.body.get('response') : null;
      out = { status: 200, body: tok === TS_OK ? { success: true, action: 'order', hostname: turnstileHost } : { success: false, 'error-codes': ['invalid-input-response'] } };
    } else if (u.pathname.endsWith('/rest/v1/rpc/track_lookup_hit') && method === 'POST') {
      const { h } = JSON.parse(init.body || '{}'), t = now();
      if (!/^[0-9a-f]{64}$/.test(h || '')) out = pgError(400, 'P0001', 'bad_hash');
      else {
        db.track_lookups = db.track_lookups.filter(x => x.created_at > iso(t - 24 * 3600e3));
        const n = db.track_lookups.filter(x => x.ip_hash === h && x.created_at > iso(t - 3600e3)).length;
        db.track_lookups.push({ ip_hash: h, created_at: iso(t) });
        onChange(db);
        out = { status: 200, body: n + 1 };
      }
    } else {
      const table = u.pathname.replace(/^.*\/rest\/v1\//, '');
      const rows = table === 'reservations' ? db.reservations : table === 'site_settings' ? db.site_settings : null;
      if (!rows) out = pgError(404, '42P01', 'relation does not exist');
      else if (method === 'POST') {
        const res = insert(JSON.parse(init.body));
        const sel = u.searchParams.get('select');
        out = res.status === 201 ? { status: 201, body: res.body.map(r => pick(r, sel)) } : res;
      } else {
        let list = rows.slice(), sel = '*', limit = null, order = null;
        for (const [k, v] of u.searchParams) {
          if (k === 'select') sel = v; else if (k === 'limit') limit = Number(v); else if (k === 'order') order = v;
          else list = list.filter(filterOf(k, v));
        }
        if (order) { const [c, dir] = order.split('.'); list.sort((a, b) => (a[c] > b[c] ? 1 : -1) * (dir === 'desc' ? -1 : 1)); }
        if (limit != null) list = list.slice(0, limit);
        out = { status: 200, body: list.map(r => pick(r, sel)) };
      }
    }
    return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'content-type': 'application/json' } });
  }
  fetchImpl.insert = insert; // the same trigger rules for the fake supabase-js client (publishable key path)
  return fetchImpl;
}
