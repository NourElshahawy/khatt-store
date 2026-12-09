/* Fake supabase-js for offline tests. Served in place of the CDN build.
   State lives in localStorage("__fakedb") so it survives page navigations inside one test.
   RPCs mirror the SQL functions in schema.sql — keep them in step. Inserts go through
   tests/fake_rest.js (the reservation_guard / set_order_prices triggers and CHECKs), and
   window.__fakeApi runs the real functions/api/order.js against this same database. */
(function () {
  const KEY = '__fakedb';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch (e) { return null } };
  const db = load() || window.__FAKE_SEED || { reservations: [], site_content: [], site_settings: [], session: null, nextId: 1, uploads: [] };
  const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
  persist();
  const clone = x => JSON.parse(JSON.stringify(x));
  const settings = () => Object.assign({}, window.KHATT.settings, (db.site_settings[0] || {}).data || {});


  class Q {
    constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.one = false; this.maybe = false; this.lim = null; this.ord = null }
    select() { if (this.op === 'select') this.op = 'select'; return this }
    insert(row) { this.op = 'insert'; this.row = row; return this }
    update(p) { this.op = 'update'; this.patch = p; return this }
    upsert(row) { this.op = 'upsert'; this.row = row; return this }
    eq(c, v) { this.f.push(r => String(r[c]) === String(v)); return this }
    gt(c, v) { this.f.push(r => r[c] > v); return this }
    order(c, o) { this.ord = [c, o && o.ascending === false ? -1 : 1]; return this }
    limit(n) { this.lim = n; return this }
    single() { this.one = true; return this }
    maybeSingle() { this.one = true; this.maybe = true; return this }
    then(res, rej) { return Promise.resolve(this.run()).then(res, rej) }
    async run() {
      const tbl = db[this.t] || (db[this.t] = []);
      const authed = !!db.session;
      if (this.op === 'insert') {
        if (this.t !== 'reservations') return { error: { message: 'denied', code: '42501' } };
        const r = clone(this.row);
        // RLS "visitors reserve" + price trigger
        if (r.status && r.status !== 'new') return { error: { message: 'new row violates row-level security policy' } };
        if ((r.paid && r.paid != 0) || r.approval_token || r.tracking) return { error: { message: 'new row violates row-level security policy' } };
        if (!r.view_token || String(r.view_token).length < 16) return { error: { message: 'new row violates row-level security policy' } };
        const res = (await rest()).insert(r);   // triggers + CHECK constraints
        if (res.status !== 201) return { data: null, error: res.body };
        window.__lastInsert = res.body[0]; return { data: null, error: null };
      }
      if (!authed && this.t === 'reservations') return { data: [], error: null };
      let rows = tbl.filter(r => this.f.every(fn => fn(r)));
      if (this.op === 'update') { if (!authed) return { error: { message: 'denied' } }; rows.forEach(r => Object.assign(r, clone(this.patch))); persist(); return { data: null, error: null } }
      if (this.op === 'upsert') {
        if (!authed) return { error: { message: 'denied' } };
        const k = this.t === 'site_content' ? 'lang' : 'id'; const i = tbl.findIndex(r => r[k] === this.row[k]);
        if (i >= 0) tbl[i] = clone(this.row); else tbl.push(clone(this.row)); persist(); return { data: null, error: null }
      }
      if (this.ord) rows = rows.slice().sort((a, b) => (a[this.ord[0]] > b[this.ord[0]] ? 1 : -1) * this.ord[1]);
      if (this.lim) rows = rows.slice(0, this.lim);
      if (this.one) return rows.length ? { data: clone(rows[0]), error: null } : (this.maybe ? { data: null, error: null } : { data: null, error: { message: 'not found' } });
      return { data: clone(rows), error: null };
    }
  }
  const restMod = () => import(location.origin + '/tests/fake_rest.js');
  const rest = async () => (await restMod()).makeFakeRest(db, { onChange: persist, turnstileHost: location.hostname });
  // POST /api/order, served by the real Pages Function code (the Playwright test routes the request here)
  window.__fakeApi = async ({ body, ip }) => {
    const fresh = load(); if (fresh) Object.assign(db, fresh);   // another tab may have written meanwhile
    const { handle } = await import(location.origin + '/functions/api/order.js');
    const req = new Request(location.origin + '/api/order', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body });
    const res = await handle(req, { SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', TURNSTILE_SECRET: 'ts-secret', IP_SALT: 'test-salt' }, await rest());
    persist();
    return { status: res.status, body: await res.text() };
  };
  const find = (ref, tok, col) => db.reservations.find(r => r.ref_code === ref && r[col] && r[col] === tok);
  const RPC = {
    drop_stats: ({ d }) => ({ reserved: db.reservations.filter(r => r.drop_name === d && r.status !== 'cancelled').length }),
    ref_count: ({ code }) => db.reservations.filter(r => r.referred_by === code && r.status !== 'cancelled').length,
    get_approval: ({ ref, tok }) => { const r = find(ref, tok, 'approval_token'); return r ? { order_no: r.order_no ?? null, name_ar: r.name_ar, name_en: r.name_en, font: r.font, metal: r.metal, chain: r.chain, drawing_url: r.drawing_url, status: r.status, lang: r.lang } : null },
    answer_approval: ({ ref, tok, ok, note }) => {
      const r = find(ref, tok, 'approval_token'); if (!r || !['drawing_sent', 'changes_requested'].includes(r.status)) return null;
      r.status = ok ? 'approved' : 'changes_requested'; if (!ok) r.customer_note = note; r.history.push({ at: new Date().toISOString(), e: ok ? 'العميل وافق على الرسم' : 'العميل طلب تعديل: ' + note }); persist(); return r.status;
    },
    get_order: ({ ref, tok }) => {
      const r = find(ref, tok, 'view_token'); if (!r) return null;
      return { ref_code: r.ref_code, order_no: r.order_no ?? null, created_at: r.created_at, status: r.status, name_ar: r.name_ar, name_en: r.name_en, font: r.font, metal: r.metal, chain: r.chain,
        country: r.country, price: r.price, shipping: r.shipping, paid: r.paid, carrier: r.carrier, tracking: r.tracking, drawing_url: r.drawing_url, lang: r.lang,
        approval_token: ['drawing_sent', 'changes_requested'].includes(r.status) ? r.approval_token : null };
    }
  };
  const authCbs = [];
  const client = {
    from: t => new Q(t),
    rpc: async (n, a) => { window.__rpcCalls = (window.__rpcCalls || []).concat(n); const f = RPC[n]; return f ? { data: f(a || {}), error: null } : { data: null, error: { message: 'no function ' + n } } },
    auth: {
      getSession: async () => ({ data: { session: db.session } }),
      onAuthStateChange: cb => { authCbs.push(cb); return { data: { subscription: { unsubscribe() {} } } } },
      // MFA (TOTP): the fake accepts the code 123456
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: (db.session && db.session.aal) || 'aal1',
          nextLevel: (db.factors || []).some(f => f.status === 'verified') ? 'aal2' : 'aal1' }, error: null }),
        listFactors: async () => ({ data: { all: clone(db.factors || []), totp: clone((db.factors || []).filter(f => f.status === 'verified')) }, error: null }),
        enroll: async ({ factorType }) => {
          if ((db.factors || []).some(f => f.status === 'unverified')) return { data: null, error: { message: 'A factor with the friendly name already exists' } };
          const f = { id: 'f' + Date.now(), factor_type: factorType, status: 'unverified' };
          db.factors = (db.factors || []).concat(f); persist();
          return { data: { id: f.id, type: 'totp', totp: { qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>', secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/Khatt' } }, error: null };
        },
        unenroll: async ({ factorId }) => { db.factors = (db.factors || []).filter(f => f.id !== factorId); persist(); return { data: { id: factorId }, error: null } },
        challengeAndVerify: async ({ factorId, code }) => {
          const f = (db.factors || []).find(x => x.id === factorId);
          if (!f || code !== '123456') return { data: null, error: { message: 'Invalid TOTP code entered' } };
          f.status = 'verified'; db.session.aal = 'aal2'; persist();
          authCbs.forEach(cb => cb('MFA_CHALLENGE_VERIFIED', db.session));
          return { data: {}, error: null };
        }
      },
      signInWithOtp: async ({ email }) => (db.admins || []).includes(email) ? { error: null } : { error: { message: 'Signups not allowed for otp', status: 422 } },
      signOut: async () => { db.session = null; persist(); return { error: null } }
    },
    storage: { from: b => ({
      upload: async (p, f) => { if (!db.session) return { error: { message: 'denied' } }; db.uploads.push(p); persist(); return { data: { path: p }, error: null } },
      getPublicUrl: p => ({ data: { publicUrl: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#fff"/><text x="150" y="110" font-size="40" text-anchor="middle">drawing</text></svg>') } })
    }) },
    channel: () => ({ on() { return this }, subscribe() { return this } })
  };
  window.supabase = { createClient: () => client };
  window.__fakedb = db;
})();
