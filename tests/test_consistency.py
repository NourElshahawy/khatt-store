"""Fast offline checks: the order endpoint's unit tests, and that the lists in content.js,
the database (schema.sql / migrations) and the generated function data agree."""
import json, re, subprocess, pathlib, glob

ROOT = pathlib.Path(__file__).resolve().parent.parent


def khatt():
    out = subprocess.check_output(['node', '-e', "global.window={};require('./content.js');process.stdout.write(JSON.stringify(window.KHATT))"], cwd=ROOT)
    return json.loads(out.decode('utf-8'))


def test_order_endpoint_unit_tests_pass():
    files = sorted(glob.glob(str(ROOT / 'tests' / 'unit' / '*.test.mjs')))
    assert files
    r = subprocess.run(['node', '--test', *files], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    assert r.returncode == 0, r.stdout[-4000:] + r.stderr[-2000:]


def test_country_list_matches_the_database():
    K = khatt()
    sql = (ROOT / 'schema.sql').read_text(encoding='utf-8')
    m = re.findall(r"create or replace function khatt_is_country.*?array\[(.*?)\]", sql, re.S)
    assert m, 'khatt_is_country() missing from schema.sql'
    assert sorted(re.findall(r"'([A-Z]{2})'", m[-1])) == sorted(K['countries'])
    zoned = {c for z in K['zones'].values() for c in z}
    assert zoned <= set(K['countries']), f'zone countries not on the form list: {zoned - set(K["countries"])}'
    assert 'JP' in K['countries']


def test_allowed_options_match_the_database():
    K = khatt()
    sql = (ROOT / 'migrations' / '2026-12-09-hardening.sql').read_text(encoding='utf-8')
    for opt, col in (('fonts', 'font'), ('metals', 'metal'), ('chains', 'chain')):
        m = re.search(rf"reservations_{col}_ck',\s*\$x\$check \({col} in \(([^)]*)\)", sql)
        assert m, col
        assert sorted(re.findall(r"'([^']+)'", m.group(1))) == sorted(K['options'][opt]), opt
    m = re.search(r"reservations_lang_ck',.*?lang in \(([^)]*)\)", sql)
    assert sorted(re.findall(r"'([a-z]{2})'", m.group(1))) == sorted(l['c'] for l in K['langs'])


def test_function_data_is_generated_from_content_js():
    K = khatt()
    data = (ROOT / 'functions' / '_lib' / 'data.js').read_text(encoding='utf-8')
    got = {k: json.loads(v) for k, v in re.findall(r'export const (\w+) = (.*);\n', data)}
    assert got['COUNTRIES'] == K['countries'] and got['ZONES'] == K['zones'] and got['OPTIONS'] == K['options'], \
        'run python build.py after editing content.js'
    assert got['DEFAULT_SETTINGS']['prices'] == K['settings']['prices']


def test_no_secrets_in_the_repo():
    pattern = re.compile(r'sb_secret_[A-Za-z0-9_-]{10,}|service_role"?\s*:\s*"eyJ|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJ[^"\']*service_role')
    files = subprocess.check_output(['git', 'ls-files'], cwd=ROOT).decode('utf-8').split('\n')
    for f in files:
        p = ROOT / f
        if not f or not p.is_file() or p.suffix in ('.jpg', '.png', '.webp', '.woff2'):
            continue
        text = p.read_text(encoding='utf-8', errors='ignore')
        hits = [h for h in pattern.findall(text) if h != 'sb_secret_test']
        assert not hits, f'{f} looks like it holds a secret key'
    cfg = khatt()['config']
    assert cfg['SUPABASE_ANON_KEY'].startswith('sb_publishable_')
