"""Populate six attributes from the pinned FC26 snapshot, with explicit estimates.

Matched outfield players retain five FC26 face attributes and overall.
Goalkeeper outfield attributes are derived from their detailed fields. All
matched players use the raw FC26 Stamina subattribute, not the PHY face stat.
Unmatched players use nearby same-position FC26 profiles, never a false match.
"""
import csv
import gzip
import json
from collections import Counter
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]
ATTRS = ['pace','shooting','passing','dribbling','defending','physical']
WEIGHTS = {'GK':[.05,.02,.08,.05,.65,.15], 'DEF':[.15,.03,.12,.08,.42,.20],
           'MID':[.12,.12,.30,.24,.10,.12], 'FWD':[.20,.35,.13,.22,.03,.07]}

def number(row, field, fallback=50):
    return float(row.get(field) or fallback)

def stamina(row):
    value = int(row['power_stamina'])
    if not 1 <= value <= 99:
        raise ValueError('Invalid FC26 Stamina for player '+row['player_id'])
    return value

def legacy_overall_physical(row):
    # Keep the previously calibrated estimated OVR stable. This historical
    # model feature is not exported to the roster and is never used for fatigue.
    if row['player_positions'] == 'GK':
        value = .5*number(row,'power_strength') + .25*stamina(row) + .25*number(row,'power_jumping')
    else:
        value = number(row,'physic',number(row,'overall'))
    return max(1,min(99,round(value)))

def fc_attributes(row):
    overall = number(row,'overall')
    attrs = {k:round(number(row,k,overall)) for k in ATTRS if k != 'physical'}
    if row['player_positions'] == 'GK':
        formulas = {
            'pace': [('movement_acceleration',.5),('movement_sprint_speed',.5)],
            'shooting': [('power_shot_power',.5),('attacking_finishing',.35),('power_long_shots',.15)],
            'passing': [('attacking_short_passing',.45),('goalkeeping_kicking',.30),('skill_long_passing',.15),('mentality_vision',.10)],
            'dribbling': [('skill_ball_control',.4),('movement_agility',.3),('movement_reactions',.3)],
            'defending': [('goalkeeping_diving',.25),('goalkeeping_handling',.25),('goalkeeping_positioning',.25),('goalkeeping_reflexes',.25)]}
        attrs = {k:round(sum(number(row, field)*weight for field,weight in terms)) for k,terms in formulas.items()}
    return {**{k:max(1,min(99,v)) for k,v in attrs.items()}, 'physical':stamina(row)}

def summary(attrs, role, legacy_physical):
    return sum(value*weight for value,weight in zip(
        [attrs[k] for k in ATTRS[:-1]]+[legacy_physical], WEIGHTS[role]))

def enrich_attributes(teams, fc):
    by_id = {r['player_id']:r for r in fc}
    profiles = [(r,fc_attributes(r),legacy_overall_physical(r)) for r in fc]
    audit=[]
    for team in teams:
        for p in team['players']:
            row = by_id.get(p.get('fc26Id'))
            if row:
                attrs=fc_attributes(row)
                p['rating']=int(row['overall'])
                p['ratingSource']='fc26'
                source='fc26-gk-derived' if p['position']=='GK' else 'fc26'
                stamina_source='fc26-power-stamina'
            else:
                anchor=p.setdefault('ratingEstimateAnchor',p['rating'])
                primary=p['positions'][0]
                candidates=[(r,a,old) for r,a,old in profiles if primary in [x.strip() for x in r['player_positions'].split(',')]]
                if not candidates:
                    raise ValueError('No FC26 reference for '+primary)
                nearby=sorted(candidates,key=lambda pair:(abs(int(pair[0]['overall'])-anchor),pair[0]['player_id']))[:24]
                attrs={k:max(1,min(99,round(mean(a[k]+anchor-int(r['overall']) for r,a,_ in nearby)))) for k in ATTRS[:-1]}
                # Stamina is not a direct function of OVR. Neighbours are
                # selected by role and overall, then their stamina is averaged
                # without moving the values by the OVR gap.
                attrs['physical']=round(mean(a['physical'] for _,a,_ in nearby))
                legacy_physical=max(1,min(99,round(mean(old+anchor-int(r['overall']) for r,_,old in nearby))))
                # Position-weighted summary is calibrated to FC26 overall, not a
                # plain mean that would punish centre-backs for low shooting.
                offset=median(int(r['overall'])-summary(a,p['position'],old) for r,a,old in candidates)
                p['rating']=max(1,min(99,round(summary(attrs,p['position'],legacy_physical)+offset)))
                p['ratingSource']='fc26-role-estimate'
                source='fc26-role-estimate'
                stamina_source='fc26-role-stamina-estimate'
            p.update(attrs)
            p['attributesSource']=source
            p['staminaSource']=stamina_source
            if row and p['position']=='GK':
                p['goalkeeping']={key:number(row,'goalkeeping_'+key) for key in ['diving','handling','kicking','positioning','reflexes']}
            audit.append({'id':p['id'],'fc26Id':p.get('fc26Id'),'attributesSource':source,'staminaSource':stamina_source,'ratingSource':p['ratingSource'],
                          'rating':p['rating'],**attrs})
    report={'snapshotDate':'2025-09-19','checkedAt':'2026-12-03','players':len(audit),
            'coverage':dict(Counter(p['attributesSource'] for p in audit)),
            'staminaCoverage':dict(Counter(p['staminaSource'] for p in audit)),
            'method':'Matched: FC26 power_stamina (including GK), five face stats and OVR, with GK five stats derived from detailed fields. Unmatched: raw stamina mean of 24 same-position/near-rating FC26 profiles; remaining attributes and previously calibrated overall unchanged.',
            'audit':audit}
    (ROOT/'data/attributes-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return report

def main():
    teams=json.loads((ROOT/'data/rosters-2026.json').read_text(encoding='utf-8'))
    with gzip.open(ROOT/'data/fc26-reference.csv.gz','rt',encoding='utf-8-sig') as f:
        fc=list(csv.DictReader(f))
    report=enrich_attributes(teams,fc)
    (ROOT/'data/rosters-2026.json').write_text(json.dumps(teams,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (ROOT/'js/rosters.js').write_text('// FIFA final squads; generated by scripts/import_rosters.py. See data/SOURCES.md.\nconst ROSTERS_2026 = '+json.dumps(teams,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k!='audit'},ensure_ascii=False))

if __name__=='__main__':
    main()
