"""Editable game estimates for players absent from the FC26 licensed snapshot.

These are game design values, not FIFA/EA official ratings or an exhaustive
historical position record. Only the final squad membership is authoritative.
"""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
# shirt:rating:eligible positions. Unlisted goalkeepers keep their official GK role.
profiles = {
 'MEX': '7:76:CDM,CM,CB 8:79:CM,CAM 14:75:ST 15:77:CB,RB 19:76:CAM,CM 22:73:ST 24:77:CM,CDM',
 'RSA': '2:68:RB,RWB 3:68:CB 4:76:CDM,CM 5:72:CM,CDM 6:73:LB,LWB,LM 7:74:LW,LM 8:70:LW,RW 10:75:LW,CAM,LM 11:72:CAM,CM 12:69:LW,LM 14:73:CB 15:72:ST 17:71:ST 19:71:CB 20:74:RB,RWB 23:73:CM,CDM 25:69:RW,RM 26:70:LB,CB',
 'KOR': '14:70:CB 22:76:RB,LB,RWB,LWB',
 'CZE': '8:75:CM,CAM 24:68:CM,CDM 25:65:CM,CAM',
 'BIH': '13:71:CM,CDM 14:74:CDM,CM 21:73:CB 26:69:CAM,CM',
 'QAT': '4:66:CB,CDM 7:68:ST,LW 13:64:CB 18:66:LB,LWB 24:63:CM 25:63:CB 26:62:CB',
 'BRA': '10:84:CAM,LW,CF 12:79:GK 13:78:CB,RB 15:80:CB 16:81:LB,LWB 18:78:CDM,CM 21:82:RW,RM 26:77:RW,ST',
 'MAR': '19:73:LB,LWB 26:76:LB,LWB',
 'HAI': '3:61:CB 6:65:CDM,CM 9:70:ST 13:66:CB 14:65:CB 15:65:LW,RW 19:64:ST,LW 25:65:CDM,CM 26:66:RW,ST',
 'SCO': '8:64:CM,CAM',
 'PAR': '4:74:RB,RWB 5:75:CB 6:77:CB,LB 7:76:LW,LM 11:75:CAM,CM 15:81:CB 16:75:CM,CDM 24:70:LW,RW 25:74:ST',
 'AUS': '2:72:CB,RB 6:71:RB,CB',
 'CUR': '3:65:RB,CB 4:64:CB 6:65:CDM,CM 9:69:ST 10:67:CM,RB,CDM 11:66:LW,CAM 12:70:RW,ST 14:66:LW,CAM 16:66:RW,LW 19:65:ST,RW 20:68:RB,LB 22:64:CDM,CM',
 'CIV': '4:74:CM,CDM',
 'ECU': '2:75:CB 13:79:ST,LW 15:75:CAM,CM 19:77:RW,LW 21:76:CM,CDM 25:71:CB',
 'JPN': '5:70:LB,RB,LWB 22:78:CB,RB,LB',
 'TUN': '4:68:CB 9:67:ST 14:65:LW,ST 18:64:ST 19:68:ST 21:69:LB,LWB 24:65:RW,LW',
 'EGY': '2:73:CB 3:73:RB,RWB 4:73:CB 7:78:LW,LM 8:76:CM,CAM 9:64:ST 11:71:LW,ST 13:74:LB,LWB 14:75:CDM,CM,CB 15:70:LB,LWB 17:72:CDM,CM 18:72:CDM,CM 19:74:CDM,CM 20:76:LW,RW 21:69:CM,CAM 24:68:RB 25:77:RW,RM,CAM',
 'IRN': '2:71:RB,RWB 3:70:LB,CM 4:72:CB 5:71:LB,LWB 6:75:CDM,CM 7:74:RW,RM 8:75:LW,RW,ST 10:76:LW,LM 11:71:ST 13:73:CB 14:74:CAM,CM,ST 15:72:CDM,CB 16:74:LW,LM,CAM 17:67:RB,RWB 18:73:CAM,RW 19:70:CB,LB 20:72:ST 21:73:CDM,CM 23:72:RB,RWB 24:71:ST 25:62:CB 26:62:CM,CAM',
 'NZL': '10:67:CAM,CM 26:65:CB',
 'CPV': '2:65:CB,LB 3:66:CB 6:68:CDM,CM 9:67:ST 11:70:LW,RW 14:71:CM,CAM 15:72:CDM,CM 16:65:CM,CDM 17:68:LW,RW 20:71:LW,RW 25:65:CB 26:69:LW,RW',
 'KSA': '2:71:RB,RWB 17:69:LW,RW 19:68:ST,RW',
 'URU': '3:78:CB 7:81:CM,CAM,RM 10:84:CAM,CM 13:75:RB,RWB 14:78:LW,RW,LM 17:75:LB,LWB 18:75:LW,RW 19:73:ST 22:80:LB,LWB 25:73:CM,LM,LB',
 'SEN': '2:76:CB 4:73:CB',
 'IRQ': '2:67:CB 3:68:RB,RWB 4:67:CB 5:67:CB 6:67:CB 7:66:CAM,LW 10:71:ST 13:65:LB,LWB 15:66:RW,LW 18:74:ST 24:63:CM,CDM 25:65:RB,RWB 26:66:RB,CB,CDM',
 'ALG': '3:68:CB 4:72:CB 5:70:CB 12:71:ST 20:72:LW,RW',
 'AUT': '7:78:ST',
 'JOR': '2:65:LB,LWB 3:67:CB 4:64:CB 6:64:CDM,CM 7:68:RW,LW 8:66:CM,CDM 9:72:ST,LW 11:65:LW,ST 13:68:LW,LM 14:65:CM,CDM 15:66:CDM,CM 16:64:CB,LB 17:63:LB 18:63:CM,CAM 19:64:CB 20:65:LM,LWB,LB 21:68:CDM,CM 23:67:RB,RWB 24:62:ST 25:63:CM 26:62:CB',
 'COD': '8:73:CM,CDM 10:75:RW,LW 11:72:CAM,RW 15:68:CM,CDM 19:75:ST 24:71:RB,RWB',
 'UZB': '3:70:RB,RWB 4:68:LB,LWB 5:68:CB 6:65:CM,CDM 7:72:CDM,CM 8:70:CAM,CM 9:69:CDM,CM 10:68:RW,RM 11:73:LW,CAM 13:68:LB,LWB 15:68:CB 17:70:RW,RM 18:67:CB,CDM 19:69:CM,CDM 20:67:LW,ST 21:71:ST 23:65:CM,CDM 24:63:CB 25:65:CB 26:62:CB',
 'COL': '4:74:RB,RWB 8:77:CAM,LW 9:80:ST 10:81:CAM,CM,RW 18:75:CB 19:79:ST 26:75:RW,LW',
 'GHA': '23:71:CB',
 'PAN': '2:68:RB,RWB 4:69:CB 5:68:CB 6:66:CM,CDM 7:69:LW,LM 8:74:CM,CDM 9:66:ST 10:70:ST,LW 11:69:RW,RM 13:65:CB 15:67:LB,LWB 18:68:ST 19:67:LW,RW 21:66:LW,CAM 25:66:CB 26:66:LB,LWB',
 'ARG': '21:80:ST',
}

overrides = {}
for country, entries in profiles.items():
    for entry in entries.split():
        number, rating, positions = entry.split(':')
        overrides[f'{country}_{int(number):02}'] = {'rating': int(rating), 'positions': positions.split(','), 'source': 'game-estimate'}
# Explicit goalkeeper estimates avoid under-rating established international starters.
for key, rating in {'MEX_12':76, 'MEX_13':73, 'BRA_12':79, 'RSA_01':76, 'RSA_16':70, 'RSA_22':68,
                    'IRN_01':75, 'IRN_12':72, 'IRN_22':72, 'EGY_01':75, 'EGY_16':69, 'EGY_23':73,
                    'JOR_01':71, 'JOR_12':64, 'JOR_22':67, 'IRQ_01':65, 'IRQ_12':71, 'IRQ_22':65,
                    'URU_01':79, 'URU_12':75, 'COL_12':79, 'UZB_01':71, 'UZB_12':66, 'UZB_16':65,
                    'ALG_01':65, 'ALG_16':71, 'CPV_01':68, 'CPV_12':62, 'CPV_23':65, 'CUR_01':68,
                    'CUR_26':62, 'ECU_12':71, 'PAN_12':65, 'TUN_01':63, 'TUN_16':73, 'TUN_22':65,
                    'HAI_12':62, 'HAI_23':61, 'GHA_16':68, 'KSA_21':70}.items():
    overrides.setdefault(key, {}).update(rating=rating, positions=['GK'], source='game-estimate')
(root / 'data/player-overrides.json').write_text(json.dumps(overrides, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{len(overrides)} editable manual game profiles written')
