"""Freeze the official pre-tournament FIFA ranking used for final tiebreaks."""
import json
from pathlib import Path
from fetch_phase2_sources import download
ROOT=Path(__file__).resolve().parents[1]
URL='https://inside.fifa.com/api/live-world-ranking/get-rankings?mode=schedule&gender=1&locale=en&scheduleId=FRS_Male_Football_20260401&count=300&rankingType=football'
def main():
    # The official page associates this schedule ID with publication 11 June;
    # do not infer the publication date from the ID's trailing date.
    cache=ROOT/'tmp/ranking-data.json'
    if not cache.exists():cache=download(URL,'tmp/ranking-data.json')
    rows=json.loads(cache.read_text(encoding='utf-8'))['rankings']
    ranks={('CUR' if r['countryCode']=='CUW' else r['countryCode']):r['rank'] for r in rows}
    ids=[t['id'] for t in json.loads((ROOT/'data/rosters-2026.json').read_text(encoding='utf-8'))]
    assert all(code in ranks for code in ids)
    selected={code:ranks[code] for code in ids}
    assert len(set(selected.values()))==48
    result={'publicationDate':'2026-06-11','source':URL,'ranks':selected}
    (ROOT/'data/rankings-2026.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print('Imported 48 official ranks; top three:',[(r['countryCode'],r['rank']) for r in rows[:3]])
if __name__=='__main__':main()
