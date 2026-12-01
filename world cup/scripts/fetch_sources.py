"""Fetch the source caches needed to rebuild the offline player database.

The game itself does not need these files. Use --check to verify existing caches
without making any network requests. Downloaded bytes must match the snapshots
used for the checked-in rosters; changed upstream files require manual review.
"""
import argparse
import gzip
import hashlib
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [
    {
        'path': 'data/fifa-squads-2026.pdf',
        'url': 'https://fdp.fifa.org/assetspublic/ce281/pdf/SquadLists-English.pdf',
        'sha256': '02a0a9beb5d219e7cc0aedde19273e9a3bfe4818ecd600d37804b8801dd96d94',
        'gzip': False,
    },
    {
        'path': 'data/fc26-reference.csv.gz',
        'url': 'https://raw.githubusercontent.com/ismailoksuz/EAFC26-DataHub/main/data/players.csv',
        'sha256': 'cb46c2a57eff44f3c7e098a8a7e807113d0524fee3c1737c39262dcfd4e9824d',
        'gzip': True,
    },
]


def verify(data, source):
    actual = hashlib.sha256(data).hexdigest()
    if actual != source['sha256']:
        raise ValueError(f"Source snapshot differs: {source['path']} (SHA256 {actual}). Review the new source before importing.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify existing caches without downloading')
    args = parser.parse_args()
    for source in SOURCES:
        target = ROOT / source['path']
        if target.exists():
            payload = target.read_bytes()
            verify(gzip.decompress(payload) if source['gzip'] else payload, source)
            print(f"Verified: {source['path']}")
            continue
        if args.check:
            raise FileNotFoundError(f"Missing {source['path']}; run python scripts/fetch_sources.py to download it.")
        request = Request(source['url'], headers={'User-Agent': 'WorldCupManager2026-source-import'})
        with urlopen(request, timeout=60) as response:
            payload = response.read()
        verify(payload, source)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(gzip.compress(payload, mtime=0) if source['gzip'] else payload)
        print(f"Downloaded and verified: {source['path']}")


if __name__ == '__main__':
    main()
