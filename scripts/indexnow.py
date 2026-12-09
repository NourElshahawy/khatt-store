#!/usr/bin/env python3
"""Tell search engines (Bing, Yandex, Seznam, Naver … via IndexNow) that the site's pages changed.

Run after a deploy has gone live:
    python scripts/indexnow.py            # submit every URL in sitemap.xml
    python scripts/indexnow.py --dry-run  # only print what would be sent

The key is settings.indexNowKey in content.js; build.py publishes it as /<key>.txt, which
IndexNow fetches to check the request really comes from the site owner.
"""
import json, re, subprocess, sys, urllib.request, urllib.error
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent


def main():
    out = subprocess.check_output(['node', '-e', "global.window={};require('./content.js');process.stdout.write(JSON.stringify(window.KHATT.settings))"], cwd=ROOT)
    s = json.loads(out.decode('utf-8'))
    site, key = s['site'].rstrip('/'), s.get('indexNowKey')
    if not key:
        sys.exit('settings.indexNowKey is missing in content.js')
    urls = re.findall(r'<loc>([^<]+)</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))
    body = {'host': urlparse(site).hostname, 'key': key, 'keyLocation': f'{site}/{key}.txt', 'urlList': urls}
    print(f'{len(urls)} URLs on {body["host"]}')
    if '--dry-run' in sys.argv:
        print(json.dumps(body, indent=1, ensure_ascii=False)[:2000])
        return
    try:
        with urllib.request.urlopen(f'{site}/{key}.txt', timeout=20) as r:
            if r.read().decode('utf-8').strip() != key:
                sys.exit(f'{site}/{key}.txt does not hold the key; deploy first')
    except urllib.error.URLError as e:
        sys.exit(f'could not read {site}/{key}.txt ({e}); deploy first')
    req = urllib.request.Request('https://api.indexnow.org/indexnow', data=json.dumps(body).encode('utf-8'),
                                 headers={'content-type': 'application/json; charset=utf-8', 'user-agent': 'khatt-indexnow/1'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print('IndexNow answered', r.status, '(200 or 202 = accepted)')
    except urllib.error.HTTPError as e:
        sys.exit(f'IndexNow refused: {e.code} {e.read().decode("utf-8", "ignore")[:300]}')


if __name__ == '__main__':
    main()
