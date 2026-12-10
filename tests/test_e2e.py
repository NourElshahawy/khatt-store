import sys
"""End-to-end tests for the Khatt store, dashboard, approval and tracking pages.

Runs offline: the site is served from the repo folder and supabase-js is replaced by
tests/fake_supabase.js, which mirrors the database rules in schema.sql.

    pip install pytest playwright && playwright install chromium
    pytest tests -q
"""
import base64
import json, re, threading, functools, http.server, socketserver, pathlib
import pytest
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAKE = (ROOT / "tests" / "fake_supabase.js").read_text(encoding="utf-8")
# Turnstile stand-in: hands out window.__TS_TOKEN ("ok-token" passes the fake siteverify, "" never solves)
FAKE_TURNSTILE = """window.__tsLoaded=(window.__tsLoaded||0)+1;window.turnstile={
  render(el,o){this.o=o;this.give();return 'w1'},
  give(){const t=window.__TS_TOKEN;if(t)setTimeout(()=>this.o.callback(t),window.__TS_DELAY||10)},
  reset(){window.__tsResets=(window.__tsResets||0)+1;this.give()},remove(){},getResponse(){return window.__TS_TOKEN}};"""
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


def seed(orders=(), session=False, settings=None, admins=("owner@example.com",), aal="aal2", factors=None):
    """session=True: a signed-in admin. aal='aal2' with a verified authenticator by default."""
    if factors is None:
        factors = [{"id": "f1", "factor_type": "totp", "status": "verified"}] if aal == "aal2" else []
    return {"reservations": list(orders), "site_content": [], "site_settings": [{"id": 1, "data": settings}] if settings else [],
            "session": {"user": {"email": "owner@example.com"}, "aal": aal} if session else None,
            "factors": factors, "nextId": 100, "uploads": [], "admins": list(admins)}


@pytest.fixture
def page_factory(browser, server):
    pages = []

    def make(db=None, width=1280, height=900, lang=None, ts_token="ok-token", ip="203.0.113.7"):
        ctx = browser.new_context(viewport={"width": width, "height": height}, locale=lang or "en-US")
        ctx.add_init_script(f"window.__FAKE_SEED={json.dumps(db or seed())};window.__TS_TOKEN={json.dumps(ts_token)};")
        ctx.route(re.compile(r"cdn\.jsdelivr\.net/.*supabase"), lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        ctx.route(re.compile(r"fonts\.(googleapis|gstatic)\.com"), lambda r: r.abort())
        ctx.route(re.compile(r"challenges\.cloudflare\.com/turnstile/"), lambda r: r.fulfill(body=FAKE_TURNSTILE, content_type="application/javascript"))
        ctx.api = {"calls": 0, "drop_response": 0, "ip": ip}

        def api(route):
            # mock of POST /api/order: the real functions/api/order.js runs in the page against the fake database
            pg_ = route.request.frame.page
            ctx.api["calls"] += 1
            res = pg_.evaluate("async a=>{for(let i=0;!window.__fakeApi&&i<200;i++)await new Promise(r=>setTimeout(r,20));return window.__fakeApi(a)}",
                               {"body": route.request.post_data, "ip": ctx.api["ip"]})
            if ctx.api["drop_response"]:   # the order was saved but the answer never reached the browser
                ctx.api["drop_response"] -= 1
                return route.abort()
            route.fulfill(status=res["status"], body=res["body"], content_type="application/json")
        ctx.route("**/api/order", api)

        def new_page():
            pg = ctx.new_page()
            pg.errors = []
            pg.on("pageerror", lambda e: pg.errors.append(str(e)))
            pg.api = ctx.api
            pg.new_tab = new_page
            return pg
        pages.append(ctx)
        return new_page()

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


def test_style_dropdown_shows_the_name_in_each_font_and_works_by_keyboard(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    pg.fill("#nm", "مريم")
    pg.focus("#styleBtn")
    pg.keyboard.press("ArrowDown")  # opens on the current style
    expect(pg.locator("#styleList")).to_be_visible()
    assert pg.get_attribute("#styleBtn", "aria-expanded") == "true"
    assert pg.eval_on_selector_all("#styleList .g", "els=>els.map(e=>e.textContent)") == ["مريم"] * 4
    assert pg.eval_on_selector_all("#styleList [role=option]", "els=>els.map(e=>e.getAttribute('aria-selected'))") == ["true", "false", "false", "false"]
    pg.keyboard.press("End")
    assert pg.get_attribute("#styleBtn", "aria-activedescendant") == "sty-bold"
    pg.keyboard.press("Escape")  # closes without changing
    expect(pg.locator("#styleList")).to_be_hidden()
    expect(pg.locator("#styleCur")).to_have_text("Ruqaa")
    pg.keyboard.press("ArrowDown"); pg.keyboard.press("ArrowDown"); pg.keyboard.press("Enter")
    expect(pg.locator("#styleCur")).to_have_text("Kufi")
    assert pg.evaluate("document.activeElement.id") == "styleBtn"
    assert "Reem Kufi" in pg.evaluate("getComputedStyle(document.getElementById('tx')).fontFamily")
    pg.click("#styleBtn"); pg.click("#sty-naskh")  # and by mouse
    expect(pg.locator("#styleCur")).to_have_text("Naskh")
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    assert db_rows(pg)[0]["font"] == "naskh"
    assert pg.errors == []


PENDANT_CHECK = """async ([png, bg]) => {
  const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode();
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  const x = c.getContext('2d'); x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, i.width, i.height).data, W = i.width, H = i.height, seam = 2, edge = 6;  // the outer 2px blend with the page (fractional position)
  let inked = 0, touching = [];
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const k = (y * W + X) * 4, diff = Math.abs(d[k] - bg[0]) + Math.abs(d[k + 1] - bg[1]) + Math.abs(d[k + 2] - bg[2]);
    if (diff < 60 || y < seam || y >= H - seam || X < seam || X >= W - seam) continue;
    inked++;
    if (y < edge || y >= H - edge || X < edge || X >= W - edge) touching.push([X, y]);
  }
  return {inked, touching: touching.length, first: touching[0] || null, W, H};
}"""


@pytest.mark.parametrize("width,height", [(1440, 900), (390, 844)])
def test_live_preview_pendant_stays_inside_the_card(page_factory, width, height):
    """Every font, short, 12-letter and Latin names: no pixel of the pendant may touch the card's edge."""
    pg = page_factory(width=width, height=height)
    pg.route(re.compile(r"fonts\.(googleapis|gstatic)\.com"), lambda r: r.continue_())  # the real fonts: their shapes are the point
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(500)
    if not pg.evaluate("document.fonts.ready.then(()=>document.fonts.check('700 40px \"Aref Ruqaa\"','نور'))"):
        pytest.skip("Google Fonts not reachable")
    # leave only the pendant on a flat background
    pg.add_style_tag(content="#velv,#chains,#tray .chip{display:none!important}#tray{background:rgb(200,169,140)!important;box-shadow:none!important;border-radius:0!important}")
    failures = []
    for font in ["ruqaa", "kufi", "naskh", "bold"]:
        pg.click("#styleBtn")
        pg.click(f"#sty-{font}")
        for name in ["نور", "عبدالرحمنعلي", "عبدالرحمن عل", "Alexandra", "Maximilianus"]:
            pg.fill("#nm", name)
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(150)
            shot = base64.b64encode(pg.locator("#tray").screenshot()).decode()
            r = pg.evaluate(PENDANT_CHECK, [shot, [200, 169, 140]])
            if r["inked"] < 200 or r["touching"]:
                failures.append((font, name, r))
    assert failures == []
    assert pg.errors == []


def test_phone_bar_shows_when_the_total_is_off_screen_and_ids_are_unique(page_factory):
    pg = page_factory(width=390, height=844)
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(400)
    dupes = pg.evaluate("(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>c[e.id]=(c[e.id]||0)+1);return Object.keys(c).filter(k=>c[k]>1)})()")
    assert dupes == []
    assert pg.evaluate("[...document.images].filter(i=>!i.getAttribute('src')).length") == 0
    pg.evaluate("document.querySelector('#how').scrollIntoView()")
    expect(pg.locator("#bar")).to_have_class(re.compile(r"\bshow\b"))
    pg.evaluate("document.getElementById('totalBox').scrollIntoView()")
    expect(pg.locator("#bar")).not_to_have_class(re.compile(r"\bshow\b"))


def test_clear_button_and_preorder_button(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    pg.click("#nmClear")
    assert pg.input_value("#nm") == "" and pg.evaluate("document.activeElement.id") == "nm"
    pg.click("#preBtn")
    pg.wait_for_timeout(600)
    assert pg.evaluate("document.activeElement.dataset.c") == "45"  # first choice of the order slip
    expect(pg.locator("#preBtn")).to_contain_text("50%")


def test_success_offers_share_card_and_no_invite_panel(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/index.html?lang=en")
    pg.wait_for_timeout(300)
    for gone in ("#ranks", "#myLink", "#sugs", "#thumbs", "#fonts"):
        assert pg.locator(gone).count() == 0, gone
    assert "friend" not in pg.inner_text(".faq").lower()
    expect(pg.locator("#mkCard")).to_be_hidden()  # only after ordering
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    expect(pg.locator("#mkCard")).to_have_text("Share your design")
    pg.click("#mkCard")
    expect(pg.locator("#dlg")).to_be_visible()
    assert pg.evaluate("document.getElementById('cardImg').src.startsWith('data:image/png')")
    assert pg.errors == []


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
    expect(pg.locator("#lkNo")).to_be_visible()   # and offers the lookup form


def stub_track_api(pg, status, body):
    """Stub POST /api/track (the real function is tested in tests/unit/track.test.mjs); returns the bodies sent."""
    sent = []

    def handler(route):
        sent.append(json.loads(route.request.post_data))
        route.fulfill(status=status, body=json.dumps(body), content_type="application/json")
    pg.route("**/api/track", handler)
    return sent


def test_track_without_a_link_shows_the_lookup_form_and_redirects_on_a_match(page_factory):
    pg = page_factory()
    sent = stub_track_api(pg, 200, {"url": "/track?o=REF1&t=TOK1"})
    pg.route("**/track?o=REF1*", lambda r: r.fulfill(body="<p id=landed>ok</p>", content_type="text/html"))
    pg.goto(f"{BASE}/track.html")
    expect(pg.locator("h1")).to_have_text("Find your order")
    pg.fill("#lkNo", "KH-0007")
    pg.fill("#lkMail", "Sara@Example.com")
    pg.click("#lkBtn")
    expect(pg.locator("#landed")).to_be_visible()
    assert sent == [{"order_no": "KH-0007", "email": "Sara@Example.com"}]
    assert pg.errors == []


@pytest.mark.parametrize("status,error,text", [(404, "not_found", "couldn't find an order"), (429, "rate_limited", "Too many tries")])
def test_track_lookup_shows_one_generic_message_and_no_order_details(page_factory, status, error, text):
    pg = page_factory()
    stub_track_api(pg, status, {"error": error})
    pg.goto(f"{BASE}/track.html?lang=en")
    pg.fill("#lkNo", "7")
    pg.fill("#lkMail", "x@example.com")
    pg.click("#lkBtn")
    expect(pg.locator("#lkErr")).to_contain_text(text)
    expect(pg.locator("#lkBtn")).to_be_enabled()
    assert pg.locator(".steps, .money").count() == 0


def test_track_lookup_is_translated_and_right_to_left(page_factory):
    pg = page_factory(lang="en-US")
    pg.goto(f"{BASE}/track.html?lang=ar")
    expect(pg.locator("h1")).to_have_text("ابحث عن طلبك")
    assert pg.evaluate("document.documentElement.dir") == "rtl"
    assert pg.get_attribute("#lkNo", "dir") == "ltr"
    expect(pg.locator("label[for=lkMail]")).to_have_text("البريد الإلكتروني")


def test_preorder_button_isolates_the_arabic_percent(page_factory):
    for lang, want in [("ar", "50٪"), ("ur", "50٪"), ("en", "50%")]:
        pg = page_factory()
        pg.goto(f"{BASE}/index.html?lang={lang}")
        pg.wait_for_timeout(300)
        expect(pg.locator("#preBtn bdi")).to_have_text(want)
        assert "%" not in pg.locator("#preBtn").inner_text().replace(want, "")
    track = pg.get_attribute("[data-t=navTrack]", "href")
    assert track == "/track"


def test_tracking_page_shows_big_number_steps_pendant_and_money(page_factory):
    o = make_order(status="approved", paid=27, font="kufi", metal="silver", name_ar="ليلى", order_no=4)
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t={o['view_token']}")
    expect(pg.locator("#ono")).to_have_text(re.compile(r"^KH-\d{4}$"))
    assert pg.locator(".step").count() == 6
    assert pg.locator(".step[aria-current=step]").count() == 1
    expect(pg.locator(".step.cur")).to_contain_text("by hand")  # approved: "Being made by hand"
    assert pg.locator(".step.done").count() == 3
    expect(pg.locator("#tx")).to_have_text("ليلى")
    assert "Reem Kufi" in pg.evaluate("getComputedStyle(document.getElementById('tx')).fontFamily")
    assert pg.get_attribute("#tx", "fill") == "url(#g-silver)"
    expect(pg.locator(".money .tot dd")).to_contain_text("$")
    assert pg.errors == []


def test_tracking_page_footer_is_translated_and_keeps_the_order_link(page_factory):
    o = make_order(lang="ar")
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t={o['view_token']}")
    expect(pg.locator("#ono")).to_be_visible()
    assert pg.evaluate("document.documentElement.dir") == "rtl"
    expect(pg.locator("#fcG")).to_have_text("أدلة")
    href = pg.get_attribute(".flang a[data-lang=fr]", "href")
    assert f"o={o['ref_code']}" in href and f"t={o['view_token']}" in href and "lang=fr" in href
    assert pg.get_attribute(".flang a[data-lang=ar]", "aria-current") == "true"
    assert pg.get_attribute(".foot a[data-g='guide/chain-length']", "href") == "/ar/guide/chain-length"
    pg.click(".flang a[data-lang=fr]")
    expect(pg.locator("html")).to_have_attribute("lang", "fr")   # the chosen language wins over the order's (wait: set once the order loads)
    expect(pg.locator(".flang a[data-lang=fr]")).to_have_attribute("aria-current", "true")
    expect(pg.locator("#fcG")).to_have_text("Guides")


def test_approval_page_shows_the_drawing_and_the_pendant(page_factory):
    o = make_order(status="drawing_sent", approval_token="a" * 24, drawing_url="data:image/gif;base64,R0lGODlhAQABAAAAACw=", font="naskh", metal="silver")
    pg = page_factory(seed([o]), width=390, height=844)
    pg.goto(f"{BASE}/approve.html?o={o['ref_code']}&t={'a' * 24}")
    expect(pg.locator(".drw img")).to_be_visible()
    expect(pg.locator("#tray")).to_be_visible()
    assert "Amiri" in pg.evaluate("getComputedStyle(document.getElementById('tx')).fontFamily")
    assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert pg.errors == []


@pytest.mark.parametrize("path", ["/index.html?lang=en", "/ar.html", "/guide/silver-care.html", "/track.html"])
def test_footer_has_guides_help_contact_languages_and_copyright(page_factory, path):
    pg = page_factory(width=390, height=844)
    pg.goto(f"{BASE}{path}")
    f = pg.locator("footer.foot")
    assert f.locator(".fcol").count() == 3
    assert f.locator("a[data-g]").count() == 4            # 3 guides + shipping
    assert f.locator(".todo").count() == 3               # email, WhatsApp, Instagram: marked until the owner gives them
    assert f.locator(".flang a").count() == 10
    assert f.locator(".flang a[aria-current]").count() == 1
    expect(f.locator(".copy")).to_have_text("© 2026 Khatt")
    cols = pg.evaluate("[...document.querySelectorAll('.fin>*')].map(e=>Math.round(e.getBoundingClientRect().left))")
    assert len(set(cols)) == 1, "one column on phones"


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
    expect(pg.locator("#card")).to_contain_text("new drawing")  # wait for the answer, not a fixed time
    assert db_rows(pg)[0]["status"] == "changes_requested"
    pg.goto(url)
    pg.click("#bOk")
    expect(pg.locator("#card")).to_contain_text("goes to the jeweller")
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
    assert nums == ["1", "2"]  # name and style sit in the hero; the order slip has chain length and address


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
    built = lambda: {str(p.relative_to(root)): p.read_text(encoding='utf-8') for p in root.rglob('*')
                     if p.suffix in ('.html', '.txt', '.xml') or p.name == 'data.js'
                     if not {'tests', '.git', 'node_modules', '.wrangler'} & set(p.relative_to(root).parts)}
    before = built()
    subprocess.run([sys.executable, 'build.py'], cwd=root, check=True, capture_output=True)
    after = built()
    assert before == after, "run python build.py after editing index.html or content.js"
    for f in ['index.html', 'ar.html', 'fr.html']:
        s = after[f]  # store pages
        h1 = re.search(r'<h1[^>]*>([^<]+)</h1>', s).group(1)
        assert len(h1) > 10
        ld = json.loads(re.search(r'application/ld\+json">(.*?)</script>', s).group(1))
        assert {x['@type'] for x in ld} == {'Organization', 'Product', 'FAQPage', 'BreadcrumbList'}
        assert s.count('rel="alternate" hreflang=') == 11 and 'rel="canonical"' in s
        assert 'Supabase is connected' not in re.sub(r'<span[^>]*hidden>.*?</span>', '', s)


def test_language_path_opens_that_language(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/ar.html")
    pg.wait_for_timeout(300)
    assert pg.evaluate("document.documentElement.lang") == "ar"
    assert pg.evaluate("document.documentElement.dir") == "rtl"


# ---------- order endpoint: duplicates, numbers, limits ----------
def ip_hash(ip="203.0.113.7", salt="test-salt"):
    import hashlib
    return hashlib.sha256(f"{ip}|{salt}".encode()).hexdigest()


def now_iso(minutes_ago=0):
    import datetime
    return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=minutes_ago)).isoformat().replace("+00:00", "Z")


def open_store(pg, lang="en"):
    pg.goto(f"{BASE}/index.html?lang={lang}")
    pg.wait_for_timeout(300)


def test_success_shows_a_readable_order_number(page_factory):
    pg = page_factory(seed([make_order(order_no=41)]))
    open_store(pg)
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#okNo")).to_have_text("Order number: KH-0042")
    assert db_rows(pg)[-1]["order_no"] == 42
    assert pg.evaluate("sessionStorage.getItem('khatt_coid')") is None
    assert pg.errors == []


def test_turnstile_loads_only_when_the_order_starts(page_factory):
    pg = page_factory(width=1280, height=900)   # the order total is near the fold here: it must not trigger a load
    open_store(pg)
    pg.wait_for_timeout(800)
    assert pg.evaluate("window.__tsLoaded||0") == 0
    pg.click("#preBtn")
    pg.wait_for_timeout(300)
    assert pg.evaluate("window.__tsLoaded") == 1
    pg.focus("#fn")   # the address step does not load it twice
    pg.wait_for_timeout(300)
    assert pg.evaluate("window.__tsLoaded") == 1


def fill_without_focus(pg, country="SE"):
    """Fill the order form by script (no focus events), like autofill: Turnstile has not been loaded yet."""
    pg.evaluate("""c=>{const set=(id,v)=>{const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
      set('nm','ليلى');set('fn','Laila Svensson');set('fmail','laila@example.com');set('fp','+46 70 123 4567');
      set('fcity','Stockholm');set('faddr','Drottninggatan 1');set('fzip','111 51');
      const s=document.getElementById('fc');s.value=c;s.dispatchEvent(new Event('change',{bubbles:true}))}""", country)


def test_submit_before_turnstile_loaded_loads_it_and_waits_for_the_token(page_factory):
    pg = page_factory()
    open_store(pg)
    pg.evaluate("window.__TS_DELAY=2500")   # a slow check: longer than the order call would take
    fill_without_focus(pg)
    assert pg.evaluate("window.__tsLoaded||0") == 0
    pg.evaluate("document.getElementById('f').requestSubmit()")
    expect(pg.locator("#fsub")).to_be_disabled()          # busy while it waits
    expect(pg.locator("#done")).to_be_visible(timeout=10000)
    assert pg.evaluate("window.__tsLoaded") == 1
    assert pg.api["calls"] == 1 and len(db_rows(pg)) == 1
    assert pg.errors == []


def test_submit_retries_a_turnstile_script_that_failed_to_load(page_factory):
    pg = page_factory()
    tries = []

    def flaky(route):
        tries.append(1)
        if len(tries) == 1:
            return route.abort()
        route.fulfill(body=FAKE_TURNSTILE, content_type="application/javascript")
    pg.route(re.compile(r"challenges\.cloudflare\.com/turnstile/"), flaky)
    open_store(pg)
    fill_without_focus(pg)
    pg.evaluate("document.getElementById('f').requestSubmit()")
    expect(pg.locator("#done")).to_be_visible(timeout=10000)
    assert len(tries) == 2 and len(db_rows(pg)) == 1


def test_a_lost_answer_then_retry_returns_the_same_order(page_factory):
    pg = page_factory()
    open_store(pg)
    fill_order(pg)
    pg.api["drop_response"] = 1
    pg.click("#fsub")
    expect(pg.locator("#er")).to_contain_text("Check your connection")
    coid = pg.evaluate("sessionStorage.getItem('khatt_coid')")
    assert coid and len(db_rows(pg)) == 1
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    rows = db_rows(pg)
    assert len(rows) == 1 and rows[0]["client_order_id"] == coid
    assert f"t={rows[0]['view_token']}" in pg.get_attribute("#trackBtn", "href")


def test_refresh_mid_submit_does_not_create_a_second_order(page_factory):
    pg = page_factory()
    open_store(pg)
    fill_order(pg)
    pg.api["drop_response"] = 1
    pg.click("#fsub")
    pg.wait_for_timeout(400)
    pg.reload()
    pg.wait_for_timeout(300)
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    assert len(db_rows(pg)) == 1
    expect(pg.locator("#okTxt")).not_to_contain_text("already registered")


def test_same_order_from_two_tabs_is_registered_once(page_factory):
    a = page_factory()
    b = a.new_tab()
    open_store(a)
    open_store(b)
    fill_order(a)
    fill_order(b)
    a.click("#fsub")
    expect(a.locator("#done")).to_be_visible()
    b.click("#fsub")
    expect(b.locator("#okTxt")).to_contain_text("already registered")
    expect(b.locator("#okNo")).to_have_text("Order number: KH-0001")
    assert b.get_attribute("#trackBtn", "href") == a.get_attribute("#trackBtn", "href")
    assert len(db_rows(b)) == 1


def test_fourth_order_from_one_connection_in_an_hour_is_refused(page_factory):
    recent = [make_order(id=i, order_no=i, ref_code=f"rate{i}x", email=f"r{i}@example.com", ip_hash=ip_hash(), created_at=now_iso(10))
              for i in (1, 2, 3)]
    pg = page_factory(seed(recent))
    open_store(pg)
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#er")).to_contain_text("Too many orders")
    assert len(db_rows(pg)) == 3
    pg.api["ip"] = "198.51.100.20"
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()


def test_order_past_the_drop_size_is_refused(page_factory):
    full = [make_order(id=i, order_no=i, ref_code=f"full{i}x", email=f"f{i}@example.com", drop_name="drop-01") for i in (1, 2)]
    pg = page_factory(seed(full, settings={"dropSize": 2}))
    open_store(pg)
    expect(pg.locator("#left")).to_have_text("This drop is full")
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#er")).to_have_text("This drop is full — no more orders can be placed in it.")
    assert len(db_rows(pg)) == 2


def test_a_bot_without_a_turnstile_pass_creates_no_order(page_factory):
    pg = page_factory(ts_token="forged")
    open_store(pg)
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#er")).to_contain_text("not a robot")
    assert db_rows(pg) == []
    # posting straight to the endpoint without a token is refused too
    st = pg.evaluate("""async()=>(await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({client_order_id:crypto.randomUUID(),name_ar:'نور',font:'kufi',metal:'silver',chain:'45',full_name:'Bot Bot',
        email:'b@example.com',phone:'+1 555 000 0000',country:'US',city:'X',address:'Street 1'})})).status""")
    assert st == 403 and db_rows(pg) == []


def test_an_oversized_field_is_refused_with_a_clear_message(page_factory):
    pg = page_factory()
    open_store(pg)
    fill_order(pg)
    pg.evaluate("document.getElementById('fn').removeAttribute('maxlength');document.getElementById('fn').value='L'.repeat(300)")
    pg.click("#fsub")
    expect(pg.locator("#er")).to_have_text("Add your full name for the shipping label.")
    assert pg.evaluate("document.activeElement.id") == "fn"
    assert db_rows(pg) == []


def test_a_metal_switched_off_after_the_page_loaded_is_refused(page_factory):
    pg = page_factory(seed(settings={"metals": ["silver", "gold"]}))
    open_store(pg)
    pg.click("[data-m=gold]")
    fill_order(pg)
    pg.evaluate("const d=JSON.parse(localStorage.getItem('__fakedb'));d.site_settings[0].data.metals=['silver'];localStorage.setItem('__fakedb',JSON.stringify(d))")
    pg.click("#fsub")
    expect(pg.locator("#er")).to_have_text("This metal isn't available right now. Please pick another one.")
    assert db_rows(pg) == []


@pytest.mark.parametrize("lang", LANGS)
def test_every_new_message_is_translated(lang):
    out = __import__("subprocess").check_output(["node", "-e", "global.window={};require('./content.js');process.stdout.write(JSON.stringify(window.KHATT.t))"], cwd=ROOT)
    T = json.loads(out.decode("utf-8"))
    for k in ["orderNo", "dupT", "eCaptcha", "eRate", "eFull", "eMetal", "eField", "dropFull"]:
        assert T[lang].get(k), f"{lang}.{k} missing"
        assert lang == "en" or T[lang][k] != T["en"][k], f"{lang}.{k} is still English"


def test_rtl_order_on_a_390px_phone(page_factory):
    pg = page_factory(width=390, height=844, lang="ar-EG")
    pg.goto(f"{BASE}/ar.html")
    pg.wait_for_timeout(300)
    fill_order(pg, country="EG", fcity="القاهرة", faddr="شارع التحرير 10")
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    expect(pg.locator("#okNo")).to_have_text("رقم الطلب: KH-0001")
    assert pg.evaluate("document.documentElement.dir") == "rtl"
    assert pg.evaluate("document.documentElement.scrollWidth") <= 390
    assert db_rows(pg)[0]["lang"] == "ar" and db_rows(pg)[0]["shipping"] == 4
    assert pg.errors == []


def test_order_number_on_tracking_page_admin_card_and_every_email(page_factory):
    o = make_order(order_no=7, status="cutting", paid=64, approval_token="a" * 24)
    pg = page_factory(seed([o]))
    pg.goto(f"{BASE}/track.html?o={o['ref_code']}&t={o['view_token']}")
    expect(pg.locator("#ono")).to_have_text("KH-0007")  # the order number, big
    pg = page_factory(seed([o], session=True))
    open_sheet(pg)
    expect(pg.locator(".oc").first).to_contain_text("KH-0007")
    expect(pg.locator("#odS")).to_contain_text("KH-0007")
    for kind in ("pay", "drawing", "balance", "ship"):
        for lang in ("en", "ar"):
            m = pg.evaluate(f"window.__mailTpl&&window.__mailTpl('{kind}',Object.assign({{}},{json.dumps(o)},{{lang:'{lang}'}}))")
            assert m, "mailTpl not exposed for tests"
            assert "KH-0007" in m["su"] and "KH-0007" in m["body"], (kind, lang)


# ---------- dashboard: second factor ----------
def test_dashboard_asks_for_the_authenticator_code_after_the_magic_link(page_factory):
    pg = page_factory(seed([make_order()], session=True, aal="aal1", factors=[{"id": "f1", "factor_type": "totp", "status": "verified"}]))
    pg.goto(f"{BASE}/admin.html")
    expect(pg.locator("#mfa")).to_be_visible()
    expect(pg.locator("#mfaAsk")).to_be_visible()
    expect(pg.locator("#mfaLater")).to_be_hidden()
    expect(pg.locator("#app")).to_be_hidden()
    pg.fill("#mfaCode", "000000")
    pg.click("#mfaBtn")
    expect(pg.locator("#mfaMsg")).to_contain_text("غلط")
    expect(pg.locator("#app")).to_be_hidden()
    pg.fill("#mfaCode", "123456")
    pg.click("#mfaBtn")
    expect(pg.locator("#app")).to_be_visible()
    assert pg.errors == []


def test_dashboard_enrols_an_authenticator_with_a_qr_code(page_factory):
    pg = page_factory(seed(session=True, aal="aal1"))
    pg.goto(f"{BASE}/admin.html")
    expect(pg.locator("#mfaEnrol")).to_be_visible()
    assert pg.get_attribute("#mfaQr", "src").startswith("data:image/svg+xml")
    expect(pg.locator("#mfaSecret")).to_have_text("JBSWY3DPEHPK3PXP")
    pg.fill("#mfaCode", "123456")
    pg.click("#mfaBtn")
    expect(pg.locator("#app")).to_be_visible()
    db = pg.evaluate("JSON.parse(localStorage.getItem('__fakedb'))")
    assert db["factors"][0]["status"] == "verified" and db["session"]["aal"] == "aal2"


def test_an_abandoned_enrolment_is_replaced_and_later_still_opens(page_factory):
    pg = page_factory(seed(session=True, aal="aal1", factors=[{"id": "old", "factor_type": "totp", "status": "unverified"}]))
    pg.goto(f"{BASE}/admin.html")
    expect(pg.locator("#mfaEnrol")).to_be_visible()
    assert [f["id"] for f in pg.evaluate("JSON.parse(localStorage.getItem('__fakedb')).factors")] != ["old"]
    pg.click("#mfaLater")
    expect(pg.locator("#app")).to_be_visible()


# ---------- buyer guides (pre-rendered, 10 languages) ----------
GUIDE_PATHS = ["guide/chain-length", "guide/arabic-fonts", "guide/silver-care", "shipping"]


def site_url():
    out = __import__("subprocess").check_output(["node", "-e", "global.window={};require('./content.js');process.stdout.write(window.KHATT.settings.site)"], cwd=ROOT)
    return out.decode("utf-8").rstrip("/")


@pytest.mark.parametrize("lang", LANGS)
@pytest.mark.parametrize("path", GUIDE_PATHS)
def test_guide_page_is_prerendered_with_seo_tags(lang, path):
    site = site_url()
    f = ROOT / (f"{path}.html" if lang == "en" else f"{lang}/{path}.html")
    s = f.read_text(encoding="utf-8")
    me = f"{site}/{path}" if lang == "en" else f"{site}/{lang}/{path}"
    assert f'<html lang="{lang}" dir="{"rtl" if lang in ("ar", "ur") else "ltr"}">' in s
    assert f'<link rel="canonical" href="{me}">' in s
    assert s.count('rel="alternate" hreflang=') == 11
    ld = json.loads(re.search(r'application/ld\+json">(.*?)</script>', s).group(1))
    types = {x["@type"] for x in ld}
    assert "BreadcrumbList" in types and ("WebPage" if path == "shipping" else "Article") in types
    crumbs = next(x for x in ld if x["@type"] == "BreadcrumbList")["itemListElement"]
    assert crumbs[-1]["item"] == me
    h1 = re.search(r"<h1>([^<]+)</h1>", s).group(1)
    assert len(h1) > 10
    visible = re.sub(r"<!--.*?-->|<script.*?</script>|<style.*?</style>", "", s, flags=re.S)
    # the only visible TODOs allowed: the footer's contact slots, until the owner gives the handles
    visible = re.sub(r'<span class="todo" data-todo="(?:email|whatsapp|instagram)">.*?</span></li>', "", visible, flags=re.S)
    assert "TODO" not in visible and not re.search(r"\{[a-z]+\}", visible)
    assert "<script>" not in s, "no inline code (CSP)"


def test_store_footer_links_the_guides_in_the_page_language(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/ar.html")
    pg.wait_for_timeout(300)
    assert pg.get_attribute("a[data-g='shipping']", "href") == "/ar/shipping"
    assert "ar/guide/chain-length" in (ROOT / "ar.html").read_text(encoding="utf-8")
    pg.click("#langBtn")
    pg.click("[data-l=fr]")
    assert pg.get_attribute("a[data-g='guide/silver-care']", "href") == "/fr/guide/silver-care"


def test_font_guide_previews_the_typed_name_in_all_four_styles(page_factory):
    pg = page_factory(width=390, height=844)
    pg.goto(f"{BASE}/ar/guide/arabic-fonts.html")
    pg.fill("#gname", "ليلى")
    assert pg.eval_on_selector_all(".gp", "els=>els.map(e=>e.textContent)") == ["ليلى"] * 4
    assert pg.evaluate("document.documentElement.scrollWidth") <= 390
    assert pg.errors == []


def test_shipping_guide_shows_the_zone_prices_from_settings():
    s = (ROOT / "shipping.html").read_text(encoding="utf-8")
    for zone_price in ("$4", "$12", "$15", "$18", "$20"):
        assert f'<td dir="ltr">{zone_price}</td>' in s
    assert "Sweden" in s and "Panama" in s


def test_sitemap_and_llms_list_every_page_in_every_language():
    site = site_url()
    sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    assert len(locs) == len(LANGS) * (1 + len(GUIDE_PATHS)) and len(set(locs)) == len(locs)
    assert f"{site}/ar/guide/chain-length" in locs and f"{site}/shipping" in locs
    llms = (ROOT / "llms.txt").read_text(encoding="utf-8")
    assert all(f"{site}/{p}" in llms for p in GUIDE_PATHS)
    assert f"Sitemap: {site}/sitemap.xml" in (ROOT / "robots.txt").read_text(encoding="utf-8")


def test_indexnow_key_file_is_served():
    out = __import__("subprocess").check_output(["node", "-e", "global.window={};require('./content.js');process.stdout.write(window.KHATT.settings.indexNowKey)"], cwd=ROOT)
    key = out.decode("utf-8")
    assert re.fullmatch(r"[0-9a-f]{32}", key)
    assert (ROOT / f"{key}.txt").read_text(encoding="utf-8").strip() == key


def test_a_duplicate_from_someone_without_the_phone_number_shows_no_tracking_link(page_factory):
    o = make_order(order_no=5, created_at=now_iso(2), phone="+46 70 999 9999", name_en=None)
    pg = page_factory(seed([o]))
    pg.evaluate("1")
    open_store(pg)
    pg.evaluate("localStorage.setItem('khatt_me','oldref1');localStorage.setItem('khatt_track',JSON.stringify({o:'oldref1',t:'x'.repeat(32)}))")
    fill_order(pg)
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    expect(pg.locator("#okTxt")).to_contain_text("already registered")
    expect(pg.locator("#okNo")).to_have_text("Order number: KH-0005")
    expect(pg.locator("#trackBtn")).to_be_hidden()
    assert len(db_rows(pg)) == 1


def test_phone_typed_in_arabic_digits_is_accepted(page_factory):
    pg = page_factory()
    pg.goto(f"{BASE}/ar.html")
    pg.wait_for_timeout(300)
    fill_order(pg, country="EG", fp="٠١٠٠ ١٢٣ ٤٥٦٧", fcity="القاهرة", faddr="شارع التحرير 10")
    pg.click("#fsub")
    expect(pg.locator("#done")).to_be_visible()
    assert db_rows(pg)[0]["phone"] == "0100 123 4567"
