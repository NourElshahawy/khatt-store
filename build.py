#!/usr/bin/env python3
"""Pre-renders the store for search engines and AI crawlers (they do not run JavaScript).

Reads content.js and writes:
  index.html            English, text filled in, SEO head
  <lang>.html           one page per other language (served as /ar, /fr ... by cleanUrls)
  robots.txt, sitemap.xml, llms.txt

Run after editing index.html or content.js:   python3 build.py
The browser script still runs as before and switches language on the spot.
"""
import html, json, math, re, subprocess
from pathlib import Path

ROOT = Path(__file__).parent
K = json.loads(subprocess.check_output(
    ['node', '-e', "global.window={};require('./content.js');process.stdout.write(JSON.stringify(window.KHATT))"],
    cwd=ROOT).decode('utf-8'))
S, T, LANGS = K['settings'], K['t'], K['langs']
SITE = S['site'].rstrip('/')
CUR = S.get('currency', '$')
PRICE = min(S['prices'][m] for m in S.get('metals', ['silver']))
DEP = math.ceil(PRICE * S.get('depositPct', 50) / 100)
CODES = [l['c'] for l in LANGS]
RTL = {l['c'] for l in LANGS if l.get('rtl')}
OG_LOCALE = {'en': 'en_US', 'ar': 'ar_EG', 'fr': 'fr_FR', 'es': 'es_ES', 'de': 'de_DE', 'tr': 'tr_TR',
             'id': 'id_ID', 'ms': 'ms_MY', 'ur': 'ur_PK', 'nl': 'nl_NL'}


def url(c):
    return SITE + '/' if c == 'en' else f'{SITE}/{c}'


def t(c, k):
    v = T.get(c, {}).get(k) or T['en'].get(k) or ''
    v = v.replace('{dep}', f'{CUR}{DEP}').replace('{price}', f'{CUR}{PRICE}').replace('{n}', str(S.get('dropSize', 100)))
    return None if re.search(r'\{\w+\}', v) else v


def strip(s):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)).strip()


def seo_head(c):
    title = f"{strip(t(c, 'h1'))} | Khatt"
    desc = strip(t(c, 'lead'))
    photo = f"{SITE}/{S['photos'][0]}" if S.get('photos') else f'{SITE}/logo.svg'
    alts = ''.join(f'<link rel="alternate" hreflang="{l}" href="{url(l)}">' for l in CODES)
    alts += f'<link rel="alternate" hreflang="x-default" href="{url("en")}">'
    faq = [{'@type': 'Question', 'name': strip(t(c, f'q{i}')),
            'acceptedAnswer': {'@type': 'Answer', 'text': strip(t(c, f'a{i}'))}}
           for i in range(1, 10) if T['en'].get(f'q{i}') and t(c, f'q{i}') and t(c, f'a{i}')]
    ld = [
        {'@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', 'name': 'Khatt',
         'alternateName': 'خط', 'url': SITE + '/', 'logo': SITE + '/logo.svg',
         'description': 'Arabic name necklaces cut by hand in 925 sterling silver in Cairo, shipped worldwide.',
         'address': {'@type': 'PostalAddress', 'addressLocality': 'Cairo', 'addressCountry': 'EG'}},
        {'@context': 'https://schema.org', '@type': 'Product', 'name': strip(t(c, 'h1')),
         'description': desc, 'image': photo, 'brand': {'@id': SITE + '/#org'},
         'material': '925 sterling silver', 'category': 'Jewelry > Necklaces > Name necklaces',
         'offers': {'@type': 'Offer', 'price': PRICE, 'priceCurrency': 'USD' if CUR == '$' else CUR,
                    'availability': 'https://schema.org/PreOrder', 'url': url(c),
                    'seller': {'@id': SITE + '/#org'}}},
        {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': faq},
    ]
    e = html.escape
    return (f'<!--seo--><title>{e(title)}</title>'
            f'<meta name="description" content="{e(desc)}">'
            f'<link rel="canonical" href="{url(c)}">{alts}'
            f'<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:type" content="website"><meta property="og:url" content="{url(c)}">'
            f'<meta property="og:image" content="{photo}"><meta property="og:locale" content="{OG_LOCALE.get(c, c)}">'
            f'<meta name="twitter:card" content="summary_large_image">'
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script><!--/seo-->')


TEXT_EL = re.compile(r'(<(\w+)\b[^>]*\sdata-t="(\w+)"[^>]*>)([^<]*)(</\2>)')


def page(src, c):
    out = TEXT_EL.sub(lambda m: m.group(1) + (html.escape(t(c, m.group(3)) or '', quote=False)) + m.group(5), src)
    out = re.sub(r'<strong id="pr">[^<]*</strong>', f'<strong id="pr">{CUR}{PRICE}</strong>', out, count=1)
    out = re.sub(r'<html lang="[^"]*" dir="[^"]*">', f'<html lang="{c}" dir="{"rtl" if c in RTL else "ltr"}">', out, count=1)
    return re.sub(r'<!--seo-->.*?<!--/seo-->', lambda _: seo_head(c), out, count=1, flags=re.S)


def write_function_data():
    """The order endpoint (functions/api/order.js) checks against the same lists as the site."""
    keys = ('currency', 'depositPct', 'metals', 'prices', 'dropName', 'dropSize', 'shipping')
    data = {
        'CONFIG': {'SUPABASE_URL': K['config']['SUPABASE_URL']},
        'COUNTRIES': K['countries'], 'ZONES': K['zones'], 'LANGS': CODES, 'OPTIONS': K['options'],
        'DEFAULT_SETTINGS': {k: S[k] for k in keys if k in S},
    }
    body = ''.join(f'export const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    out = ROOT / 'functions' / '_lib' / 'data.js'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text('// Generated by build.py from content.js. Do not edit: edit content.js and run python build.py.\n' + body,
                   encoding='utf-8', newline='\n')


def main():
    src = (ROOT / 'index.html').read_text(encoding='utf-8')
    if '<!--seo-->' not in src:   # first run: swap the old hand-written head tags for the generated block
        src = re.sub(r'<title>.*?</title>\s*', '', src, count=1)
        src = re.sub(r'<meta (name="description"|property="og:[a-z]+")[^>]*>\s*', '', src)
        src = src.replace('<head>', '<head>\n<!--seo--><!--/seo-->', 1)
    for c in CODES:
        (ROOT / ('index.html' if c == 'en' else f'{c}.html')).write_text(page(src, c), encoding='utf-8', newline='\n')
    (ROOT / 'robots.txt').write_text(
        'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /approve\nDisallow: /track\n\n'
        f'Sitemap: {SITE}/sitemap.xml\n', encoding='utf-8', newline='\n')
    urls = ''.join(
        f'<url><loc>{url(c)}</loc>' + ''.join(
            f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l)}"/>' for l in CODES) + '</url>'
        for c in CODES)
    (ROOT / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        f'xmlns:xhtml="http://www.w3.org/1999/xhtml">{urls}</urlset>\n', encoding='utf-8', newline='\n')
    faq = '\n'.join(f"- {strip(t('en', f'q{i}'))} {strip(t('en', f'a{i}'))}"
                    for i in range(1, 10) if T['en'].get(f'q{i}') and t('en', f'a{i}'))
    (ROOT / 'llms.txt').write_text(f"""# Khatt (خط)

> Arabic name necklaces. Type a name, see it as a pendant, order it. Each piece is cut by hand in 925 sterling silver in Cairo after the order and shipped worldwide.

- Price: {CUR}{PRICE} for the pendant and chain (40, 45 or 50 cm), plus shipping by region.
- Payment: half when ordering ({CUR}{DEP} on a {CUR}{PRICE} piece), the rest when the piece is ready, before shipping.
- Fonts: Ruqaa, Kufi, Naskh, Bold. Names can also be entered in Latin letters.
- The customer approves a drawing of the pendant before it is cut, and can track the order online.

## Pages
- [Store and order form]({url('en')})
""" + ''.join(f"- [{l['n']}]({url(l['c'])})\n" for l in LANGS if l['c'] != 'en') + f"\n## FAQ\n{faq}\n", encoding='utf-8', newline='\n')
    write_function_data()
    print('built', len(CODES), 'pages + robots.txt, sitemap.xml, llms.txt, functions/_lib/data.js')


if __name__ == '__main__':
    main()
