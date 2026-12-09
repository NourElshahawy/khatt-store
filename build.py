#!/usr/bin/env python3
"""Pre-renders the site for search engines and AI crawlers (they do not run JavaScript).

Reads content.js and writes:
  index.html, <lang>.html          the store, one page per language (/, /ar, /fr ...)
  guide/<x>.html, shipping.html    buyer guides in English; <lang>/guide/<x>.html, <lang>/shipping.html
  robots.txt, sitemap.xml, llms.txt, <indexNowKey>.txt
  functions/_lib/data.js           the lists /api/order checks against

The site address is one setting: settings.site in content.js. Canonical, hreflang, sitemap,
robots.txt and llms.txt all follow it.

Run after editing index.html or content.js:   python build.py
"""
import html, json, math, re, subprocess
from pathlib import Path

ROOT = Path(__file__).parent


def node_json(code):
    return json.loads(subprocess.check_output(['node', '-e', code], cwd=ROOT).decode('utf-8'))


K = node_json("global.window={};require('./content.js');process.stdout.write(JSON.stringify(window.KHATT))")
S, T, LANGS = K['settings'], K['t'], K['langs']
SITE = S['site'].rstrip('/')
CUR = S.get('currency', '$')
PRICE = min(S['prices'][m] for m in S.get('metals', ['silver']))
DEP = math.ceil(PRICE * S.get('depositPct', 50) / 100)
CODES = [l['c'] for l in LANGS]
RTL = {l['c'] for l in LANGS if l.get('rtl')}
OG_LOCALE = {'en': 'en_US', 'ar': 'ar_EG', 'fr': 'fr_FR', 'es': 'es_ES', 'de': 'de_DE', 'tr': 'tr_TR',
             'id': 'id_ID', 'ms': 'ms_MY', 'ur': 'ur_PK', 'nl': 'nl_NL'}
PHOTO = f"{SITE}/{S['photos'][0]}" if S.get('photos') else f'{SITE}/logo.svg'
FONTS = [('ruqaa', 'Ruqaa', 'رقعة', "'Aref Ruqaa'", 700), ('kufi', 'Kufi', 'كوفي', "'Reem Kufi'", 600),
         ('naskh', 'Naskh', 'نسخ', 'Amiri', 700), ('bold', 'Bold', 'عريض', 'Lalezar', 400)]
# path, footer label, title, description, schema type
GUIDES = [('guide/chain-length', 'g_chain_l', 'g_chain_t', 'g_chain_d', 'Article'),
          ('guide/arabic-fonts', 'g_fonts_l', 'g_fonts_t', 'g_fonts_d', 'Article'),
          ('guide/silver-care', 'g_care_l', 'g_care_t', 'g_care_d', 'Article'),
          ('shipping', 'g_ship_l', 'g_ship_t', 'g_ship_d', 'WebPage')]
e = html.escape


def url(c, path=''):
    """Public address of a page: English at the root, other languages under /<lang>."""
    if not path:
        return SITE + '/' if c == 'en' else f'{SITE}/{c}'
    return f'{SITE}/{path}' if c == 'en' else f'{SITE}/{c}/{path}'


def rel(c, path=''):
    """Same as url() without the host, for links inside the site."""
    return url(c, path)[len(SITE):]


def track_href(c):
    return '/track' if c == 'en' else f'/track?lang={c}'


def t(c, k):
    v = T.get(c, {}).get(k) or T['en'].get(k) or ''
    v = v.replace('{dep}', f'{CUR}{DEP}').replace('{price}', f'{CUR}{PRICE}').replace('{n}', str(S.get('dropSize', 100)))
    v = v.replace('{pct}', str(S.get('depositPct', 50)))
    return None if re.search(r'\{\w+\}', v) else v


PCT = re.compile(r'%\s?\{pct\}|\{pct\}\s?[%٪]')


def pct_html(c, k):
    """A text with its percent ("50%", "%50", "50٪") wrapped in <bdi>, so it keeps its own direction in RTL text."""
    raw = T.get(c, {}).get(k) or T['en'].get(k) or ''
    m = PCT.search(raw)
    if not m:
        return e(t(c, k) or '', quote=False)
    n = str(S.get('depositPct', 50))
    return (e(t_raw(c, raw[:m.start()]), quote=False) + '<bdi>' + e(m.group(0).replace('{pct}', n), quote=False)
            + '</bdi>' + e(t_raw(c, raw[m.end():]), quote=False))


def t_raw(c, v):
    v = v.replace('{dep}', f'{CUR}{DEP}').replace('{price}', f'{CUR}{PRICE}').replace('{n}', str(S.get('dropSize', 100)))
    return v.replace('{pct}', str(S.get('depositPct', 50)))


def strip(s):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)).strip()


def org():
    return {'@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', 'name': 'Khatt',
            'alternateName': 'خط', 'url': SITE + '/', 'logo': SITE + '/logo.svg',
            'description': 'Arabic name necklaces cut by hand in 925 sterling silver, shipped worldwide.',
            'address': {'@type': 'PostalAddress', 'addressCountry': 'EG'}}


def crumbs(c, path=None, title=None):
    items = [{'@type': 'ListItem', 'position': 1, 'name': t(c, 'g_home'), 'item': url(c)}]
    if path:
        items.append({'@type': 'ListItem', 'position': 2, 'name': title, 'item': url(c, path)})
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': items}


def head_tags(c, path, title, desc, ld):
    alts = ''.join(f'<link rel="alternate" hreflang="{l}" href="{url(l, path)}">' for l in CODES)
    alts += f'<link rel="alternate" hreflang="x-default" href="{url("en", path)}">'
    return (f'<title>{e(title)}</title>'
            f'<meta name="description" content="{e(desc)}">'
            f'<link rel="canonical" href="{url(c, path)}">{alts}'
            f'<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:type" content="{"website" if not path else "article"}"><meta property="og:url" content="{url(c, path)}">'
            f'<meta property="og:image" content="{PHOTO}"><meta property="og:locale" content="{OG_LOCALE.get(c, c)}">'
            f'<meta name="twitter:card" content="summary_large_image">'
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')


# ---------- the store ----------
def seo_head(c):
    title = f"{strip(t(c, 'h1'))} | Khatt"
    desc = strip(t(c, 'lead'))
    faq = [{'@type': 'Question', 'name': strip(t(c, f'q{i}')),
            'acceptedAnswer': {'@type': 'Answer', 'text': strip(t(c, f'a{i}'))}}
           for i in range(1, 10) if T['en'].get(f'q{i}') and t(c, f'q{i}') and t(c, f'a{i}')]
    ld = [
        org(),
        {'@context': 'https://schema.org', '@type': 'Product', 'name': strip(t(c, 'h1')),
         'description': desc, 'image': PHOTO, 'brand': {'@id': SITE + '/#org'},
         'material': '925 sterling silver', 'category': 'Jewelry > Necklaces > Name necklaces',
         'offers': {'@type': 'Offer', 'price': PRICE, 'priceCurrency': 'USD' if CUR == '$' else CUR,
                    'availability': 'https://schema.org/PreOrder', 'url': url(c),
                    'seller': {'@id': SITE + '/#org'}}},
        {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': faq},
        crumbs(c),
    ]
    return '<!--seo-->' + head_tags(c, '', title, desc, ld) + '<!--/seo-->'


TEXT_EL = re.compile(r'(<(\w+)\b[^>]*\sdata-t="(\w+)"[^>]*>)([^<]*)(</\2>)')


def page(src, c):
    out = TEXT_EL.sub(lambda m: m.group(1) + (e(t(c, m.group(3)) or '', quote=False)) + m.group(5), src)
    out = re.sub(r'<footer class="foot">.*?</footer>', lambda _: site_footer(c, 'store'), out, count=1, flags=re.S)
    out = re.sub(r'href="/track[^"]*" data-t="navTrack"', f'href="{track_href(c)}" data-t="navTrack"', out, count=1)
    out = re.sub(r'(<span data-t="preBtn">).*?(</span>)', lambda m: m.group(1) + pct_html(c, 'preBtn') + m.group(2), out, count=1)
    out = re.sub(r'data-ta="(\w+)" aria-label="[^"]*"', lambda m: f'data-ta="{m.group(1)}" aria-label="{e(t(c, m.group(1)) or "")}"', out)
    out = re.sub(r'<strong id="pr">[^<]*</strong>', f'<strong id="pr">{CUR}{PRICE}</strong>', out, count=1)
    out = re.sub(r'<html lang="[^"]*" dir="[^"]*">', f'<html lang="{c}" dir="{"rtl" if c in RTL else "ltr"}">', out, count=1)
    out = re.sub(r'href="[^"]*" data-g="([^"]+)"', lambda m: f'href="{rel(c, m.group(1))}" data-g="{m.group(1)}"', out)
    return re.sub(r'<!--seo-->.*?<!--/seo-->', lambda _: seo_head(c), out, count=1, flags=re.S)


# ---------- buyer guides ----------
def country_names():
    zoned = sorted({cc for z in K['zones'].values() for cc in z})
    return node_json("const L=%s,C=%s,o={};for(const l of L){const d=new Intl.DisplayNames([l],{type:'region'});"
                     "o[l]=Object.fromEntries(C.map(c=>[c,d.of(c)]))}process.stdout.write(JSON.stringify(o))"
                     % (json.dumps(CODES), json.dumps(zoned)))


CN = country_names()


def p(c, k, cls=''):
    v = t(c, k)
    return f'<p{f" class={chr(34)}{cls}{chr(34)}" if cls else ""}>{e(v)}</p>' if v else ''


def h2(c, k):
    return f'<h2>{e(t(c, k))}</h2>'


def todo(note):
    """A fact the owner still has to give us. Visible in the source only, never on the page."""
    return f'<!-- TODO(khatt): {note} -->'


def body_chain(c):
    rows = ''
    for cm in K['options']['chains']:
        label, *rest = t(c, 'cl' + cm).split(' · ')
        inch = round(int(cm) / 2.54, 1)
        rows += f'<li><b>{e(label)}</b> <span dir="ltr">({inch} in)</span>{" · " + e(" · ".join(rest)) if rest else ""}</li>'
    return (h2(c, 'g_lengths_h') + f'<ul class="list">{rows}</ul>'
            + todo('where each length sits on the body (40 / 45 / 50 cm), ideally with a photo of each on a model')
            + p(c, 'g_chain_pick')
            + h2(c, 'g_price_h') + p(c, 'spec') + p(c, 'barSub')
            + f'<h2>{e(t(c, "q4"))}</h2>' + p(c, 'a4'))


def body_fonts(c):
    rtl = c in RTL
    cards = ''.join(
        f'<figure class="font"><div class="gp" lang="ar" dir="rtl" style="font-family:{f};font-weight:{w}">نور</div>'
        f'<figcaption>{e(ar if rtl else en)}</figcaption></figure>' for _, en, ar, f, w in FONTS)
    return (f'<label class="try"><span>{e(t(c, "st1"))}</span>'
            f'<input id="gname" class="in" value="نور" maxlength="12" dir="rtl" lang="ar" autocomplete="off"></label>'
            f'<div class="fonts">{cards}</div>'
            + todo('one sentence per style describing its look (Ruqaa, Kufi, Naskh, Bold); not in content.js yet')
            + f'<h2>{e(t(c, "noAr"))}</h2>' + p(c, 'fE')
            + f'<h2>{e(t(c, "q2"))}</h2>' + p(c, 'a2')
            + f'<h2>{e(t(c, "q4"))}</h2>' + p(c, 'a4'))


def body_care(c):
    return (f'<h2>{e(t(c, "m_silver"))}</h2>' + p(c, 'md_silver')
            + f'<h2>{e(t(c, "q3"))}</h2>' + p(c, 'a3')
            + todo('care instructions: cleaning cloth or product, water/shower, perfume, storage; not in content.js yet')
            + h2(c, 'g_store_h') + p(c, 'boxCap'))


def body_shipping(c):
    ship = S['shipping']
    names = CN[c]
    rows = ''
    for z in ['EG', 'GULF', 'EU', 'AM', 'ROW']:
        region = names['EG'] if z == 'EG' else t(c, 'z_' + z)
        countries = t(c, 'g_rest') if z == 'ROW' else ', '.join(sorted((names[cc] for cc in K['zones'][z]),
                                                                       key=lambda s: s.casefold()))
        rows += (f'<tr><th scope="row">{e(region)}</th><td dir="ltr">{CUR}{ship[z]}</td>'
                 f'<td>{e(countries)}</td></tr>')
    return (f'<div class="tw"><table><thead><tr><th scope="col">{e(t(c, "g_region"))}</th><th scope="col">{e(t(c, "g_cost"))}</th>'
            f'<th scope="col">{e(t(c, "g_countries"))}</th></tr></thead><tbody>{rows}</tbody></table></div>'
            + h2(c, 'g_time_h') + p(c, 'tr3') + p(c, 's3p')
            + todo('delivery time per region and the courier(s) used; only "2–3 weeks" overall is in content.js')
            + h2(c, 'g_pay_h') + p(c, 's1p') + p(c, 'barSub')
            + h2(c, 'g_customs_h') + p(c, 'a6'))


# the header (wine) and footer (silver) logos are taken from the store page, so there is one copy of each
LOGO = {}


def logos(src):
    found = re.findall(r'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Khatt" viewBox="0 0 300 120">.*?</svg>', src, re.S)
    assert len(found) == 2, 'index.html should hold the header and the footer logo'
    LOGO['head'] = found[0]
    LOGO['foot'] = found[0].replace('id="kg0"', 'id="kgf"').replace('url(#kg0)', 'url(#kgf)')  # footer sits on paper too


# ---------- site header and footer (store, guides, tracking and approval pages) ----------
CONTACT = K.get('contact') or {}
ICON = {
    'email': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
    'whatsapp': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z"/><path d="M9 8.6c.2 2.9 2.6 5.6 6 6.4l1-1.6-2-1-1 .9c-1.2-.5-2.2-1.5-2.7-2.7l.9-1-1-2z"/></svg>',
    'instagram': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor"/></svg>',
}


def contact_links(c):
    """Footer contact list. A handle missing from content.js (contact) becomes a visibly marked TODO slot."""
    em = (CONTACT.get('email') or '').strip()
    wa = re.sub(r'\D', '', CONTACT.get('whatsapp') or '')
    ig = (CONTACT.get('instagram') or '').strip().lstrip('@')
    rows = [('email', 'fMail', t(c, 'fMail'), f'mailto:{em}' if em else '', em),
            ('whatsapp', '', 'WhatsApp', f'https://wa.me/{wa}' if wa else '', f'+{wa}' if wa else ''),
            ('instagram', '', 'Instagram', f'https://www.instagram.com/{ig}/' if ig else '', f'@{ig}' if ig else '')]
    out = ''
    for key, tk, label, href, shown in rows:
        lab = f'<span{f" data-t={chr(34)}{tk}{chr(34)}" if tk else ""}>{e(label)}</span>'
        if href:
            ext = '' if key == 'email' else ' target="_blank" rel="noopener"'
            out += f'<li><a href="{e(href)}"{ext}>{ICON[key]}{lab}<small dir="ltr">{e(shown)}</small></a></li>'
        else:
            out += (f'<li><!-- TODO(khatt): contact.{key} in content.js --><span class="todo" data-todo="{key}">'
                    f'{ICON[key]}{lab}<small>TODO</small></span></li>')
    return out


def missing_contacts():
    return [k for k in ('email', 'whatsapp', 'instagram') if not (CONTACT.get(k) or '').strip()]


def site_header(c, kind='guide'):
    """kind 'app' (track, approve): links carry data-home / data-g so js/chrome.js can switch their language."""
    return (f'<header class="nav"><div class="navin"><a class="logo" href="{rel(c)}" data-home="" aria-label="Khatt">{LOGO["head"]}</a>'
            f'<nav class="menu" aria-label="Main"><a class="mh" href="{rel(c)}#how" data-home="#how" data-t="navHow">{e(t(c, "navHow"))}</a>'
            f'<a href="{track_href(c)}" data-t="navTrack">{e(t(c, "navTrack"))}</a></nav>'
            f'<a class="nbtn" href="{rel(c)}#order" data-home="#order" data-t="orderBtn">{e(t(c, "orderBtn"))}</a></div></header>')


def site_footer(c, kind, path=''):
    """kind: 'store' (anchors on the same page), 'guide', or 'app' (track/approve: language links keep the order link)."""
    home = '' if kind == 'store' else rel(c)

    def g(p, k):
        return f'<a href="{rel(c, p)}" data-g="{p}" data-t="{k}">{e(t(c, k))}</a>'

    def lang_href(l):
        return f'?lang={l}' if kind == 'app' else rel(l, path)
    langs = ''.join(f'<li><a href="{lang_href(l["c"])}" data-lang="{l["c"]}" hreflang="{l["c"]}" lang="{l["c"]}"'
                    f'{" aria-current=" + chr(34) + "true" + chr(34) if l["c"] == c else ""}>{e(l["n"])}</a></li>' for l in LANGS)
    return f'''<footer class="foot"><div class="fin">
<div class="fbrand"><a class="logo" href="{rel(c)}" data-home="" aria-label="Khatt">{LOGO['foot']}</a><p data-t="foot">{e(t(c, "foot"))}</p></div>
<nav class="fcol" aria-labelledby="fcG"><h2 id="fcG" data-t="fGuides">{e(t(c, "fGuides"))}</h2><ul><li>{g("guide/chain-length", "g_chain_l")}</li><li>{g("guide/arabic-fonts", "g_fonts_l")}</li><li>{g("guide/silver-care", "g_care_l")}</li></ul></nav>
<nav class="fcol" aria-labelledby="fcH"><h2 id="fcH" data-t="fHelp">{e(t(c, "fHelp"))}</h2><ul><li><a href="{track_href(c)}" data-t="navTrack">{e(t(c, "navTrack"))}</a></li><li>{g("shipping", "g_ship_l")}</li><li><a href="{home}#faq" data-home="#faq" data-t="faqH">{e(t(c, "faqH"))}</a></li></ul></nav>
<div class="fcol"><h2 data-t="fContact">{e(t(c, "fContact"))}</h2><ul class="fct">{contact_links(c)}</ul></div>
</div>
<div class="fbot"><nav class="flang" aria-labelledby="fcL"><h2 id="fcL" data-t="fLang">{e(t(c, "fLang"))}</h2><ul>{langs}</ul></nav><small class="copy" dir="ltr">© 2026 Khatt</small></div>
</footer>'''


BODIES = {'guide/chain-length': body_chain, 'guide/arabic-fonts': body_fonts,
          'guide/silver-care': body_care, 'shipping': body_shipping}
GUIDE_FONTS = ('https://fonts.googleapis.com/css2?family=Marcellus&family=Figtree:wght@400;600'
               '&family=IBM+Plex+Sans+Arabic:wght@400;600&family=Amiri:wght@400;700')
FONT_PAGE_FONTS = '&family=Aref+Ruqaa:wght@700&family=Reem+Kufi:wght@600&family=Lalezar'


def guide_page(c, g):
    path, label, tk, dk, kind = g
    title, desc = t(c, tk), t(c, dk)
    ld = [org(), crumbs(c, path, title),
          {'@context': 'https://schema.org', '@type': kind, 'headline' if kind == 'Article' else 'name': title,
           'description': desc, 'inLanguage': c, 'url': url(c, path), 'image': PHOTO,
           'mainEntityOfPage': url(c, path), 'publisher': {'@id': SITE + '/#org'},
           **({'author': {'@id': SITE + '/#org'}} if kind == 'Article' else {})}]
    fonts = GUIDE_FONTS + (FONT_PAGE_FONTS if path == 'guide/arabic-fonts' else '') + '&display=swap'
    script = '<script src="/js/guide.js" defer></script>' if path == 'guide/arabic-fonts' else ''
    return f'''<!DOCTYPE html>
<html lang="{c}" dir="{"rtl" if c in RTL else "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{head_tags(c, path, f"{title} | Khatt", desc, ld)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="{fonts}" rel="stylesheet">
<link href="/css/chrome.css" rel="stylesheet">
<link href="/css/guide.css" rel="stylesheet">
{script}
</head>
<body>
{site_header(c)}
<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="{rel(c)}">{e(t(c, "g_home"))}</a></li><li aria-current="page">{e(title)}</li></ol></nav>
<main class="guide">
<h1>{e(title)}</h1>
<p class="lead">{e(desc)}</p>
{BODIES[path](c)}
<p class="cta"><a class="btn" href="{rel(c)}">{e(t(c, "orderBtn"))}</a></p>
</main>
{site_footer(c, 'guide', path)}
</body>
</html>
'''


def app_pages(src):
    """track.html and approve.html are written by hand; fill their marked slots with the site header and footer
    (English: js/chrome.js switches the language) and the live pendant: the SVG defs and the preview card from index.html."""
    defs = re.search(r'<svg width="0" height="0" style="position:absolute" aria-hidden="true">.*?</svg>', src, re.S).group(0)
    tray = re.search(r'<div class="prev" id="tray">.*?</svg>\s*</div>', src, re.S).group(0)
    parts = {'head': site_header('en', 'app'), 'foot': site_footer('en', 'app'),
             'pendant': defs + '\n<template id="trayTpl">' + tray + '</template>'}
    for name in ('track.html', 'approve.html'):
        html_ = (ROOT / name).read_text(encoding='utf-8')
        for k, v in parts.items():
            assert f'<!--{k}-->' in html_, f'{name} needs <!--{k}--><!--/{k}-->'
            html_ = re.sub(rf'<!--{k}-->.*?<!--/{k}-->', lambda _: f'<!--{k}-->{v}<!--/{k}-->', html_, count=1, flags=re.S)
        write(name, html_)


# ---------- crawler files ----------
def write(rel_path, text):
    out = ROOT / rel_path
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding='utf-8', newline='\n')


def all_paths():
    return [''] + [g[0] for g in GUIDES]


def write_crawler_files():
    write('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /approve\nDisallow: /track\n\n'
                        f'Sitemap: {SITE}/sitemap.xml\n')
    urls = ''.join(
        f'<url><loc>{url(c, path)}</loc>' + ''.join(
            f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l, path)}"/>' for l in CODES)
        + f'<xhtml:link rel="alternate" hreflang="x-default" href="{url("en", path)}"/></url>'
        for path in all_paths() for c in CODES)
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
                         f'xmlns:xhtml="http://www.w3.org/1999/xhtml">{urls}</urlset>\n')
    faq = '\n'.join(f"- {strip(t('en', f'q{i}'))} {strip(t('en', f'a{i}'))}"
                    for i in range(1, 10) if T['en'].get(f'q{i}') and t('en', f'a{i}'))
    guides = ''.join(f"- [{t('en', g[2])}]({url('en', g[0])}): {t('en', g[3])}\n" for g in GUIDES)
    write('llms.txt', f"""# Khatt (خط)

> Arabic name necklaces. Type a name, see it as a pendant, order it. Each piece is cut by hand in 925 sterling silver after the order and shipped worldwide.

- Price: {CUR}{PRICE} for the pendant and chain (40, 45 or 50 cm), plus shipping by region.
- Payment: half when ordering ({CUR}{DEP} on a {CUR}{PRICE} piece), the rest when the piece is ready, before shipping.
- Fonts: Ruqaa, Kufi, Naskh, Bold. Names can also be entered in Latin letters.
- The customer approves a drawing of the pendant before it is cut, and can track the order online.

## Pages
- [Store and order form]({url('en')})
""" + ''.join(f"- [{l['n']}]({url(l['c'])})\n" for l in LANGS if l['c'] != 'en')
          + f"\n## Guides\n{guides}"
          + f"The guides are in all {len(CODES)} languages at the same path under the language code, "
          + f"for example {url('ar', GUIDES[0][0])} or {url('fr', GUIDES[3][0])}.\n\n## FAQ\n{faq}\n")
    key = S.get('indexNowKey')
    if key:
        write(f'{key}.txt', key + '\n')


def write_function_data():
    """The order endpoint (functions/api/order.js) checks against the same lists as the site."""
    keys = ('currency', 'depositPct', 'metals', 'prices', 'dropName', 'dropSize', 'shipping')
    data = {
        'CONFIG': {'SUPABASE_URL': K['config']['SUPABASE_URL']},
        'COUNTRIES': K['countries'], 'ZONES': K['zones'], 'LANGS': CODES, 'OPTIONS': K['options'],
        'DEFAULT_SETTINGS': {k: S[k] for k in keys if k in S},
    }
    body = ''.join(f'export const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    write('functions/_lib/data.js', '// Generated by build.py from content.js. Do not edit: edit content.js and run python build.py.\n' + body)


def main():
    src = (ROOT / 'index.html').read_text(encoding='utf-8')
    if '<!--seo-->' not in src:   # first run: swap the old hand-written head tags for the generated block
        src = re.sub(r'<title>.*?</title>\s*', '', src, count=1)
        src = re.sub(r'<meta (name="description"|property="og:[a-z]+")[^>]*>\s*', '', src)
        src = src.replace('<head>', '<head>\n<!--seo--><!--/seo-->', 1)
    logos(src)
    for c in CODES:
        write('index.html' if c == 'en' else f'{c}.html', page(src, c))
        for g in GUIDES:
            write((f'{g[0]}.html' if c == 'en' else f'{c}/{g[0]}.html'), guide_page(c, g))
    app_pages(page(src, 'en'))
    write_crawler_files()
    write_function_data()
    print(f'built {len(CODES)} store pages + {len(CODES) * len(GUIDES)} guide pages, robots.txt, sitemap.xml, llms.txt, '
          'functions/_lib/data.js, track.html, approve.html')
    if missing_contacts():
        print('TODO: footer contact handles missing in content.js (contact): ' + ', '.join(missing_contacts()))


if __name__ == '__main__':
    main()
