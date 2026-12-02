"""Cache official regulations and MIT-licensed flags for offline gameplay."""
import concurrent.futures
import hashlib
import json
import re
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler

ROOT = Path(__file__).resolve().parents[1]
FLAGS = dict(zip(
    'MEX RSA KOR CZE CAN BIH QAT SUI BRA MAR HAI SCO USA PAR AUS TUR GER CUR CIV ECU NED JPN SWE TUN BEL EGY IRN NZL ESP CPV KSA URU FRA SEN IRQ NOR ARG ALG AUT JOR POR COD UZB COL ENG CRO GHA PAN'.split(),
    'mx za kr cz ca ba qa ch br ma ht gb-sct us py au tr de cw ci ec nl jp se tn be eg ir nz es cv sa uy fr sn iq no ar dz at jo pt cd uz co gb-eng hr gh pa'.split()))

def download(url, target):
    path = ROOT / target
    if path.exists():
        return path
    # Use the machine's configured local proxy, when available.
    proxies = {}
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Microsoft\Windows\CurrentVersion\Internet Settings') as key:
            if winreg.QueryValueEx(key, 'ProxyEnable')[0]:
                proxy = winreg.QueryValueEx(key, 'ProxyServer')[0]
                proxies = {'https': 'http://' + proxy, 'http': 'http://' + proxy}
    except (ImportError, OSError):
        pass
    opener = build_opener(ProxyHandler(proxies))
    with opener.open(Request(url, headers={'User-Agent': 'WorldCupManager-local-source-import'}), timeout=35) as response:
        payload = response.read()
    if target.endswith('.svg'):
        text = payload.decode()
        assert '<svg' in text and '<script' not in text and not re.search(r'(?:href|src)=["\'](?:https?:|//)',text)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(payload)
    return path

def main():
    jobs = [('https://digitalhub.fifa.com/m/636f5c9c6f29771f/original/FWC2026_regulations_EN.pdf', 'data/world-cup-2026-regulations.pdf'),
            ('https://raw.githubusercontent.com/lipis/flag-icons/main/LICENSE', 'assets/flags/LICENSE')]
    jobs += [(f'https://raw.githubusercontent.com/lipis/flag-icons/main/flags/4x3/{iso}.svg', f'assets/flags/{code}.svg') for code, iso in FLAGS.items()]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        paths = list(pool.map(lambda job: download(*job), jobs))
    manifest = {'checkedAt': '2026-12-02', 'source': 'https://github.com/lipis/flag-icons', 'license': 'MIT', 'mapping': FLAGS,
                'sha256': {str(p.relative_to(ROOT)).replace('\\','/'): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}}
    (ROOT/'data/offline-assets.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'Cached official regulations, license and {len(FLAGS)} flags')
    import pymupdf
    doc = pymupdf.open(ROOT/'data/world-cup-2026-regulations.pdf')
    (ROOT/'tmp/regulations.txt').write_text(''.join(f'\nPAGE {i+1}\n'+page.get_text() for i,page in enumerate(doc)), encoding='utf-8')
    for i in [22,79,97]:
        doc[i].get_pixmap(matrix=pymupdf.Matrix(1.3,1.3)).save(ROOT/f'tmp/regulations-page-{i+1}.png')

if __name__ == '__main__':
    main()
