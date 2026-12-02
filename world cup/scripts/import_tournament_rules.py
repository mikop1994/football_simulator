"""Extract all 495 Annexe C rows from the official May 2026 regulations."""
import hashlib
import itertools
import json
from pathlib import Path
import pymupdf

ROOT=Path(__file__).resolve().parents[1]
def main():
    source=ROOT/'data/world-cup-2026-regulations.pdf'
    doc=pymupdf.open(source)
    combinations={}
    options=[]
    for page in list(doc)[79:97]:
        for table in page.find_tables().tables:
            for row in table.extract():
                if not row[0] or not row[0].isdigit() or len(row)!=9: continue
                allocation=[x.strip() for x in row[1:]]
                assert all(len(x)==2 and x[0]=='3' and x[1] in 'ABCDEFGHIJKL' for x in allocation)
                groups=''.join(sorted(x[1] for x in allocation))
                assert len(set(groups))==8 and groups not in combinations
                combinations[groups]=dict(zip(['1A','1B','1D','1E','1G','1I','1K','1L'],allocation))
                options.append(int(row[0]))
    assert sorted(options)==list(range(1,496))
    assert set(combinations)=={''.join(c) for c in itertools.combinations('ABCDEFGHIJKL',8)}
    r32=[['2A','2B'],['1E','3@1E'],['1F','2C'],['1C','2F'],['1I','3@1I'],['2E','2I'],['1A','3@1A'],['1L','3@1L'],
         ['1D','3@1D'],['1G','3@1G'],['2K','2L'],['1H','2J'],['1B','3@1B'],['1J','2H'],['1K','3@1K'],['2D','2G']]
    routes=[[[74,77],[73,75],[76,78],[79,80],[83,84],[81,82],[86,88],[85,87]],
            [[89,90],[93,94],[91,92],[95,96]], [[97,98],[99,100]], [[101,102]]]
    result={'version':2,'source':'https://digitalhub.fifa.com/m/636f5c9c6f29771f/original/FWC2026_regulations_EN.pdf',
            'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'round32':r32,'routes':routes,'thirdPlaced':combinations}
    ranking=json.loads((ROOT/'data/rankings-2026.json').read_text(encoding='utf-8'))
    result['fifaRanks']=ranking['ranks']
    result['rankingDate']=ranking['publicationDate']
    (ROOT/'data/tournament-rules-2026.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (ROOT/'js/tournament-rules.js').write_text('// Official FIFA World Cup 26 regulations, Articles 12-14 and Annexe C.\nconst WORLD_CUP_RULES = '+json.dumps(result,separators=(',',':'))+';\n',encoding='utf-8')
    print('Imported official bracket routes and all 495 third-place combinations')

if __name__=='__main__':main()
