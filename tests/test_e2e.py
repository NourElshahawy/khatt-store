import sys
"""End-to-end tests for the Khatt store, dashboard, approval and tracking pages.

Runs offline: the site is served from the repo folder and supabase-js is replaced by
tests/fake_supabase.js, which mirrors the database rules in schema.sql.

    pip install pytest playwright && playwright install chromium
    pytest tests -q
"""
import json, re, threading, functools, http.server, socketserver, pathlib
import pytest
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAKE = (ROOT / "tests" / "fake_supabase.js").read_text(encoding="utf-8")
PORT = 8791
BASE = f"http://localhost:{PORT}"
LANGS = ["en", "ar", "fr", "es", "de", "tr", "id", "ms", "ur", "nl"]


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("localhost", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield BASE
    httpd.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def make_order(**over):
    """Factory for a reservation row as the database stores it."""
    o = dict(id=1, created_at="2026-12-01T10:00:00Z", drop_name="drop-01", name_ar="ليلى", name_en="Laila",
             font="kufi", metal="silver", price=49, shipping=15, chain="45", gift=False, gift_note=None,
             full_name="Laila Svensson", phone="+46 70 123 4567", country="SE", city="Stockholm",
             address="Drottninggatan 1", postal_code="111 51", email="laila@example.com", lang="en",
             ref_code="abc1234", referred_by=None, status="new", paid=0, payments=[], history=[],
             drawing_url=None, approval_token=None, view_token="v" * 24, carrier=None, tracking=None)
    o.update(over)
    return o


def seed(orders=(), session=False, settings=None, admins=("owner@example.com",)):
    return {"reservations": list(orders), "site_content": [], "site_settings": [{"id": 1, "data": settings}] if settings else [],
            "session": {"user": {"email": "owner@example.com"}} if session else None,
            "nextId": 100, "uploads": [], "admins": list(admins)}


@pytest.fixture
def page_factory(browser, server):
    pages = []

    def make(db=None, width=1280, height=900, lang=None):
        ctx = browser.new_context(viewport={"width": width, "height": height}, locale=lang or "en-US")
        ctx.add_init_script(f"window.__FAKE_SEED={json.dumps(db or seed())};")
        ctx.route(re.compile(r"cdn\.jsdelivr\.net/.*supabase"), lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        ctx.route(re.compile(r"fonts\.(googleapis|gstatic)\.com"), lambda r: r.abort())
        pg = ctx.new_page()
        pg.errors = []
        pg.on("pageerror", lambda e: pg.errors.append(str(e)))
        pages.append(ctx)
        return pg

    yield make
    for c in pages:
        c.close()


def fill_order(pg, country="SE", **v):
    vals = dict(nm="ليلى", fn="Laila Svensson", fmail="laila@example.com", fp="+46 70 123 4567",
                fcity="Stockholm", faddr="Drottninggatan 1", fzip="111 51")
    vals.update(v)
    for k, val in vals.items():
        pg.fill(f"#{k}", val)
    if country:
        pg.select_option("#fc", country)


def db_rows(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('__fakedb')).reservations")


# ---------- store ----------
@pytest.mark.parametrize("lang", LANGS)
def test_store_renders_every_language_without_errors(page_factory, lang):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang={lang}")
    pg.wait_for_timeout(400)
    assert pg.errors == []
    assert pg.evaluate("document.documentElement.dir") == ("rtl" if lang in ("ar", "ur") else "ltr")
    empty = pg.evaluate("[...document.querySelectorAll('[data-t]')].filter(e=>!e.textContent.trim()).map(e=>e.dataset.t)")
    assert empty == [], f"untranslated keys: {empty}"
    leftovers = pg.evaluate("document.body.innerText.match(/\\{[a-z]+\\}/g)")
    assert leftovers is None, f"unfilled placeholders: {leftovers}"


def test_store_has_no_sideways_scroll_on_phone(page_factory):
    pg = page_factory(width=360, height=740)
    pg.goto(f"{BASE}/index.html?lang=ar")
    pg.wait_for_timeout(400)
    assert pg.evaluate("document.documentElement.scrollWidth") <= 360


@pytest.mark.parametrize("country,zone_price", [("SE", 15), ("PA", 18), ("EG", 4), ("SA", 12), ("JP", 20)])
def test_shipping_is_added_by_country(page_factory, country, zone_price):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    # the visitor's own country (en-US here) is picked in advance, so shipping shows straight away
    expect(pg.locator("#shipLine")).to_contain_text("United States: $18")
    pg.select_option("#fc", "")
    expect(pg.locator("#shipLine")).to_contain_text("country")
    expect(pg.locator("#pr")).to_have_text("$49")
    pg.select_option("#fc", country)
    expect(pg.locator("#shipLine")).to_contain_text(f"${zone_price}")
    expect(pg.locator("#pr")).to_have_text(f"${49 + zone_price}")


def test_order_is_saved_with_server_prices_and_tracking_link(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    fill_order(pg, country="PA", fcity="Panama City", faddr="Calle 50")
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    rows = db_rows(pg)
    assert len(rows) == 1
    r = rows[0]
    assert (r["price"], r["shipping"], r["country"], r["metal"]) == (49, 18, "PA", "silver")
    assert len(r["view_token"]) >= 24
    link = pg.get_attribute("#trackBtn", "href")
    assert f"/track?o={r['ref_code']}&t={r['view_token']}" in link
    assert pg.errors == []


def test_order_form_explains_each_missing_field(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    pg.fill("#nm", "")
    pg.click("#fsub")
    expect(pg.locator("#er")).not_to_be_empty()
    steps = [("nm", "ليلى"), ("fn", "Laila Svensson"), ("fmail", "laila@example.com"), ("fp", "+46 70 123 4567")]
    for sel, val in steps:
        pg.fill(f"#{sel}", val)
        pg.click("#fsub")
        expect(pg.locator("#er")).not_to_be_empty()
    assert db_rows(pg) == []


def test_bad_email_and_short_phone_are_rejected(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    fill_order(pg, fmail="laila@", fp="12")
    pg.click("#fsub")
    expect(pg.locator("#er")).not_to_be_empty()
    assert db_rows(pg) == []


def test_bots_filling_the_hidden_field_create_no_order(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    fill_order(pg)
    pg.evaluate("document.getElementById('hp').value='http://spam.example'")
    pg.click("#fsub")
    pg.wait_for_timeout(500)
    assert db_rows(pg) == []


def test_double_click_creates_one_order(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    fill_order(pg)
    pg.evaluate("document.getElementById('f').requestSubmit();document.getElementById('f').requestSubmit()")
    pg.wait_for_timeout(600)
    assert len(db_rows(pg)) == 1


# ---------- tracking page ----------
def test_tracking_page_shows_progress_payments_and_carrier_link(page_factory):
    o = make_order(status="shipped", paid=64, carrier="DHL", tracking="JD014600006281230704")
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t={o['view_token']}")
    pg.wait_for_timeout(500)
    assert pg.errors == []
    expect(pg.locator(".step.cur")).to_contain_text("way")  # "On its way"
    link = pg.get_attribute("#trk", "href")
    assert "17track" in link and "JD014600006281230704" in link
    expect(pg.locator("#due")).to_contain_text("$0")


def test_tracking_page_asks_to_approve_when_drawing_is_waiting(page_factory):
    o = make_order(status="drawing_sent", paid=10, drawing_url="data:image/gif;base64,R0lGODlhAQABAAAAACw=", approval_token="a" * 24)
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t={o['view_token']}")
    pg.wait_for_timeout(500)
    href = pg.get_attribute("#approveBtn", "href")
    assert f"/approve?o={o['ref_code']}&t={'a' * 24}" in href
    expect(pg.locator("#due")).to_contain_text("$54")


def test_tracking_page_refuses_a_wrong_token(page_factory):
    o = make_order()
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t=wrong")
    pg.wait_for_timeout(500)
    expect(pg.locator("#card")).to_contain_text("isn't valid")


# ---------- approval page ----------
def test_customer_can_ask_for_a_change_then_approve(page_factory):
    o = make_order(status="drawing_sent", approval_token="a" * 24, drawing_url="data:image/gif;base64,R0lGODlhAQABAAAAACw=", lang="sv")
    pg = page_factory(seed([o]))
    url = f"{BASE}/approve.html?o={o['ref_code']}&t={'a' * 24}"
    pg.goto(url)
    pg.wait_for_timeout(500)
    pg.click("#bNo")
    pg.fill("#note", "Thicker letters please")
    pg.click("#bSend")
    pg.wait_for_timeout(300)
    assert db_rows(pg)[0]["status"] == "changes_requested"
    pg.goto(url)
    pg.wait_for_timeout(500)
    pg.click("#bOk")
    pg.wait_for_timeout(300)
    assert db_rows(pg)[0]["status"] == "approved"
    pg.goto(url)
    pg.wait_for_timeout(500)
    expect(pg.locator("#card")).to_contain_text("already answered")


# ---------- dashboard ----------
def open_sheet(pg, oid=1):
    pg.goto(f"{BASE}/admin.html")
    pg.wait_for_timeout(500)
    pg.click(".tab[data-v=orders]")
    pg.wait_for_timeout(400)
    pg.click(f'.oc[data-id="{oid}"]')
    pg.wait_for_timeout(300)


def test_dashboard_asks_for_login_without_a_session(page_factory):
    pg = page_factory(seed([make_order()]))
    pg.goto(f"{BASE}/admin.html")
    pg.wait_for_timeout(500)
    expect(pg.locator("#login")).to_be_visible()
    expect(pg.locator("#app")).to_be_hidden()


def test_balance_includes_shipping(page_factory):
    pg = page_factory(seed([make_order()], session=True))
    open_sheet(pg)
    pg.fill("#pAmt", "10")
    pg.click("[data-a=pay]")
    pg.wait_for_timeout(300)
    r = db_rows(pg)[0]
    assert (r["paid"], r["status"]) == (10, "deposit_paid")
    expect(pg.locator("#odB .kv").first).to_contain_text("$54")


def test_cannot_ship_while_money_is_still_owed(page_factory):
    pg = page_factory(seed([make_order(status="cutting", paid=10)], session=True))
    open_sheet(pg)
    pg.fill("#shC", "DHL")
    pg.fill("#shT", "123")
    pg.click("[data-a=ship]")
    pg.wait_for_timeout(300)
    assert db_rows(pg)[0]["status"] == "cutting"
    expect(pg.locator(".toast")).to_contain_text("$54")


def test_ships_and_emails_tracking_once_paid(page_factory):
    pg = page_factory(seed([make_order(status="cutting", paid=64)], session=True))
    open_sheet(pg)
    pg.evaluate("window.__opened=[];window.open=u=>{window.__opened.push(u);return null}")
    pg.fill("#shC", "DHL")
    pg.fill("#shT", "JD0146")
    pg.click("[data-a=ship]")
    pg.wait_for_timeout(300)
    r = db_rows(pg)[0]
    assert (r["status"], r["tracking"]) == ("shipped", "JD0146")
    mail = pg.evaluate("decodeURIComponent(window.__opened.filter(u=>u&&String(u).includes('mail.google.com'))[0]||'')")
    assert "JD0146" in mail and "/track?o=" in mail


def test_order_cards_fit_on_a_phone(page_factory):
    orders = [make_order(id=i, ref_code=f"r{i}", name_ar="عبدالرحمن") for i in range(1, 5)]
    pg = page_factory(seed(orders, session=True), width=360, height=740)
    pg.goto(f"{BASE}/admin.html")
    pg.wait_for_timeout(500)
    pg.click(".tab[data-v=orders]")
    pg.wait_for_timeout(400)
    assert pg.evaluate("document.documentElement.scrollWidth") <= 360
    assert pg.errors == []


def test_shipping_zone_prices_are_editable(page_factory):
    pg = page_factory(seed([], session=True))
    pg.goto(f"{BASE}/admin.html")
    pg.wait_for_timeout(500)
    pg.click(".tab[data-v=settings]")
    pg.fill("#z_EU", "16")
    pg.click("#sForm button[type=submit]")
    pg.wait_for_timeout(300)
    data = pg.evaluate("JSON.parse(localStorage.getItem('__fakedb')).site_settings[0].data")
    assert data["shipping"]["EU"] == 16


# ---------- consistency between the site and the database ----------
def test_shipping_zones_match_the_database_function():
    js = (ROOT / "content.js").read_text(encoding="utf-8")
    sql = (ROOT / "schema.sql").read_text(encoding="utf-8")
    zones = json.loads(re.search(r'"zones":\s*(\{.*?\})', js, re.S).group(1))
    for zone, codes in zones.items():
        m = re.search(rf"when cc in \(([^)]*)\) then '{zone}'", sql)
        assert m, f"zone {zone} missing in ship_zone()"
        assert sorted(re.findall(r"'([A-Z]{2})'", m.group(1))) == sorted(codes), zone


def test_silver_only_hides_the_metal_step_and_renumbers(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    expect(pg.locator("#metals")).to_be_hidden()
    nums = pg.eval_on_selector_all("#f fieldset:not([hidden]) legend b", "els=>els.map(e=>e.textContent)")
    assert nums == ["1", "2", "3", "4"]


def test_gold_order_is_refused_when_gold_is_switched_off(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    res = pg.evaluate("""async()=>{const r=await window.supabase.createClient('x','y').from('reservations').insert({metal:'gold',country:'SE',view_token:'v'.repeat(32),status:'new'});return r.error&&r.error.message}""")
    assert res == "metal not available"


def test_half_is_asked_now_and_paypal_link_carries_the_amount(page_factory):
    pg = page_factory(seed(settings={"depositUrl": "https://paypal.me/khatt"}))
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    fill_order(pg, country="SE", fcity="Stockholm", faddr="Drottninggatan 1")
    expect(pg.locator("#barSub")).to_contain_text("$32")  # (49 + 15) / 2
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    assert pg.get_attribute("#payBtn", "href") == "https://paypal.me/khatt/32USD"
    expect(pg.locator("#payBtn")).to_contain_text("$32")


def test_dashboard_suggests_half_then_the_rest(page_factory):
    pg = page_factory(seed([make_order()], session=True))
    open_sheet(pg)
    assert pg.input_value("#pAmt") == "32"


def test_prerendered_pages_are_fresh_and_readable_without_js():
    import re, json, subprocess, pathlib
    root = pathlib.Path(__file__).parent.parent
    before = {p.name: p.read_text(encoding='utf-8') for p in root.glob('*.html')}
    subprocess.run([sys.executable, 'build.py'], cwd=root, check=True, capture_output=True)
    after = {p.name: p.read_text(encoding='utf-8') for p in root.glob('*.html')}
    assert before == after, "run python build.py after editing index.html or content.js"
    for f in ['index.html', 'ar.html', 'fr.html']:
        s = after[f]
        h1 = re.search(r'<h1[^>]*>([^<]+)</h1>', s).group(1)
        assert len(h1) > 10
        ld = json.loads(re.search(r'application/ld\+json">(.*?)</script>', s).group(1))
        assert {x['@type'] for x in ld} == {'Organization', 'Product', 'FAQPage'}
        assert s.count('hreflang=') == 11 and 'rel="canonical"' in s
        assert 'Supabase is connected' not in re.sub(r'<span[^>]*hidden>.*?</span>', '', s)


def test_language_path_opens_that_language(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/ar.html")
    pg.wait_for_timeout(300)
    assert pg.evaluate("document.documentElement.lang") == "ar"
    assert pg.evaluate("document.documentElement.dir") == "rtl"
