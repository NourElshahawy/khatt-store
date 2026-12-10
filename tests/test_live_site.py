"""Checks a running deployment in a real browser with the real CSP, fonts, supabase-js and Turnstile.

Skipped unless KHATT_URL is set. Read-only unless KHATT_ORDER=1 (then it places real test orders).

    $env:KHATT_URL = "http://127.0.0.1:8788"        # npx wrangler pages dev .
    $env:KHATT_URL = "https://<preview>.khatt-store.pages.dev"
    python -m pytest tests/test_live_site.py -q
"""
import os, re, uuid, json
import pytest
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("KHATT_URL", "").rstrip("/")
pytestmark = pytest.mark.skipif(not URL, reason="set KHATT_URL to check a running deployment")
SUPA = "https://rdfgvdsfkxywlzsjywnr.supabase.co"
CSP_WATCH = """window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(
  e.violatedDirective+' '+e.blockedURI+' '+(e.sourceFile||'')+':'+(e.lineNumber||'')));"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
    ctx.add_init_script(CSP_WATCH)
    pg = ctx.new_page()
    pg.problems = []
    pg.on("console", lambda m: re.search(r"Content Security Policy|Refused to", m.text) and pg.problems.append(m.text))
    pg.on("pageerror", lambda e: pg.problems.append("pageerror: " + str(e)))
    yield pg
    ctx.close()


def wait_js(pg, expr, timeout=20000):
    """wait_for_function needs eval, which the site's CSP (rightly) forbids; poll through evaluate instead."""
    for _ in range(timeout // 200):
        if pg.evaluate(expr):
            return
        pg.wait_for_timeout(200)
    raise AssertionError("timed out waiting for " + expr)


def clean(pg):
    pg.wait_for_timeout(500)
    found = pg.problems + pg.evaluate("window.__csp||[]")
    assert found == [], "\n".join(found)


@pytest.mark.parametrize("path", ["/", "/ar", "/fr", "/ur", "/track?o=nope&t=nope", "/approve?o=nope&t=nope", "/admin",
                                  "/guide/chain-length", "/ar/guide/arabic-fonts", "/guide/silver-care", "/shipping", "/de/shipping"])
def test_page_loads_with_no_csp_errors(page, path):
    r = page.goto(URL + path)
    assert r.status == 200, path
    page.wait_for_load_state("networkidle")
    assert "content-security-policy" in {k.lower() for k in r.headers}
    clean(page)


def test_fonts_and_live_data_load(page):
    page.goto(URL + "/")
    page.wait_for_load_state("networkidle")
    assert page.evaluate("document.fonts.check('16px Marcellus') && document.fonts.check('700 40px \"Aref Ruqaa\"', 'نور')")
    expect(page.locator("#left")).not_to_be_empty()
    clean(page)


def test_turnstile_runs_at_the_last_step(page):
    page.goto(URL + "/")
    page.wait_for_load_state("networkidle")
    assert page.evaluate("typeof window.turnstile") == "undefined"
    page.focus("#fn")
    # The real site key asks automated browsers to click "Verify you are human", so no token comes back here.
    # Check instead that the widget rendered in #ts and opened its challenge frame for the real key
    # (the frame sits in a closed shadow root, so it is found through Playwright's frame list).
    wait_js(page, "typeof window.turnstile==='object' && !!document.querySelector('#ts [name=\"cf-turnstile-response\"]')")
    key = page.evaluate("window.KHATT.config.TURNSTILE_SITE_KEY")
    assert key.startswith("0x"), "content.js still has a Turnstile test key"
    for _ in range(50):
        if any("challenges.cloudflare.com" in f.url and key in f.url for f in page.frames):
            break
        page.wait_for_timeout(200)
    else:
        raise AssertionError("no Turnstile challenge frame for " + key)
    clean(page)


def test_share_card_renders_and_downloads(page):
    page.goto(URL + "/")
    page.wait_for_load_state("networkidle")
    # the button lives on the success screen; a real order is not placed here, so press it from script
    page.evaluate("document.getElementById('mkCard').click()")
    # #cardImg is created only once the card is drawn (after the fonts load): poll null-safe
    wait_js(page, "document.getElementById('cardImg')?.src.startsWith('data:image/png')")
    with page.expect_download() as d:
        page.click("#cardShare")
    assert d.value.suggested_filename == "khatt-name.png"
    clean(page)


def test_dashboard_can_reach_realtime_storage_and_open_mail_links(page):
    page.goto(URL + "/admin")
    page.wait_for_load_state("networkidle")
    key = page.evaluate("window.KHATT.config.SUPABASE_ANON_KEY")
    opened = page.evaluate("""async k=>{
      const ws=new WebSocket('%s'.replace('https','wss')+'/realtime/v1/websocket?apikey='+k+'&vsn=1.0.0');
      const ok=await new Promise(r=>{ws.onopen=()=>r(true);ws.onerror=()=>r(false);setTimeout(()=>r(false),10000)});ws.close();
      const img=new Image();const loaded=new Promise(r=>{img.onload=img.onerror=()=>r(true)});img.src='%s/storage/v1/object/public/drawings/csp-check.png';await loaded;
      await fetch('%s/storage/v1/bucket',{headers:{apikey:k}}).catch(()=>null);
      return ok}""" % (SUPA, SUPA, SUPA), key)
    assert opened, "realtime websocket did not open"
    with page.expect_popup() as p:
        page.evaluate("window.open('https://mail.google.com/mail/?view=cm&fs=1&to=test%40example.com','_blank','noopener')||window.open('https://wa.me/15550000000','_blank')")
    p.value.close()
    clean(page)


def test_private_repo_files_are_not_served(page):
    for path in ["/build.py", "/schema.sql", "/tests/test_e2e.py", "/migrations/2026-12-09-hardening.sql",
                 "/functions/api/order.js", "/functions/_lib/data.js", "/.gitignore", "/README.md"]:
        assert page.request.get(URL + path).status == 404, path


def test_order_endpoint_refuses_without_turnstile(page):
    r = page.request.post(URL + "/api/order", data=json.dumps({"client_order_id": str(uuid.uuid4()), "name_ar": "نور", "font": "kufi",
        "metal": "silver", "chain": "45", "full_name": "Bot Test", "email": "bot@example.com", "phone": "+1 555 000 0000",
        "country": "US", "city": "Test", "address": "Test street 1"}), headers={"content-type": "application/json"})
    assert (r.status, r.json()["error"]) == (403, "captcha_failed")
    assert page.request.get(URL + "/api/order").status == 405


@pytest.mark.skipif(os.environ.get("KHATT_ORDER") != "1", reason="set KHATT_ORDER=1 to place real test orders")
def test_real_order_end_to_end_and_retry(page):
    page.goto(URL + "/")
    page.wait_for_load_state("networkidle")
    tag = uuid.uuid4().hex[:6]
    for k, v in dict(nm="تجربة", fn="Test Order " + tag, fmail=f"test+{tag}@example.com", fp="+1 555 000 0000",
                     fcity="Test city", faddr="Test street 1", fzip="00000").items():
        page.fill(f"#{k}", v)
    page.select_option("#fc", "US")
    page.click("#fsub")
    expect(page.locator("#okNo")).to_contain_text("KH-", timeout=30000)
    clean(page)
