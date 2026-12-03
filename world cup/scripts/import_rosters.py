"""Build the offline roster from the saved FIFA final squad list and FC26 snapshot.

Run from the project root: python scripts/import_rosters.py
The original files and rating methodology are documented in data/SOURCES.md.
"""
import csv
import gzip
import json
import re
import unicodedata
from collections import Counter
from datetime import datetime
from difflib import SequenceMatcher
from pathlib import Path

import pymupdf
from position_rules import enrich_positions
from fill_attributes import enrich_attributes

ROOT = Path(__file__).resolve().parents[1]


def norm(value):
    value = value.translate(str.maketrans({'ı':'i', 'ø':'o', 'ł':'l', 'ß':'ss', 'æ':'ae', 'œ':'oe'}))
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower())


def identity_agrees(official, candidate, official_dob=None):
    """A shared birthday alone is not identity evidence (e.g. Cardona/Gutierrez)."""
    spellings = {'HASSAN ALTAMBAKTI': 'H. Tombakti', 'NAWAF BU WASHL': 'N. Boushal'}
    if official in spellings:
        return norm(candidate['short_name']) == norm(spellings[official])
    tokens = {norm(t) for t in official.split() if norm(t)}
    full = {norm(t) for t in candidate['long_name'].split() if norm(t)}
    if official_dob and candidate.get('dob') != official_dob:
        # A mismatched birthday needs the complete name, not just an initial
        # and surname. A multi-year age gap is not a minor date discrepancy.
        if abs(int(official_dob[:4]) - int(candidate['dob'][:4])) > 2 or not tokens <= full:
            return False
    short = {norm(t) for t in candidate['short_name'].split() if len(norm(t)) > 1}
    if tokens <= full or (short and short <= tokens):
        return True
    surname = re.sub(r'^[A-Z]\.\s*', '', candidate['short_name'])
    if norm(surname) in norm(official):
        return True
    families = [word for word in official.split() if word.isupper()]
    variants = families + [''.join(families)]
    return any(SequenceMatcher(None, norm(surname), norm(word)).ratio() >= .8 for word in variants if norm(word))


def build():
    original = json.loads((ROOT / "data/team-metadata.json").read_text(encoding="utf-8"))
    with gzip.open(ROOT / "data/fc26-reference.csv.gz", 'rt', encoding='utf-8-sig') as source:
        fc = list(csv.DictReader(source))
    by_country = {}
    for player in fc:
        by_country.setdefault(norm(player["nationality_name"]), []).append(player)
    aliases = {"IR Iran": "Iran", "USA": "United States"}
    roles = {"GK": "GK", "DF": "DEF", "MF": "MID", "FW": "FWD"}
    defaults = {"GK": ["GK"], "DEF": ["CB"], "MID": ["CM"], "FWD": ["ST"]}
    # Manual game calibration for the 2026 tournament; see FIFA awards source.
    adjustments = {("ESP", "RODRI"): 94, ("ESP", "SIMON Unai"): 90,
                   ("ESP", "CUBARSI Pau"): 88, ("FRA", "MBAPPE Kylian"): 94,
                   ("ARG", "MESSI Lionel"): 92}
    overrides_path = ROOT / "data/player-overrides.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8")) if overrides_path.exists() else {}
    reviews = json.loads((ROOT / 'data/position-reviews.json').read_text(encoding='utf-8'))
    doc = pymupdf.open(ROOT / "data/fifa-squads-2026.pdf")
    squads = {}
    audit = []
    for page_index, page in enumerate(doc):
        heading = page.get_text().splitlines()[0]
        country, code = re.match(r"(.+) \(([A-Z]+)\)", heading).groups()
        if code == "CUW":
            code = "CUR"  # Keep the app's existing country key.
        old_team = next(t for t in original if t["id"] == code)
        candidates = by_country.get(norm(aliases.get(country, country)), [])
        if country == "Curaçao":
            candidates = by_country[norm("Curacao")]
        rows = page.find_tables().tables[0].extract()
        header = rows[0]
        columns = {name: header.index(name) for name in ["#", "POS", "PLAYER NAME", "DOB", "CLUB", "CAPS", "GOALS"]}
        players = []
        matched_ids = set()
        for row in rows[1:]:
            if not row[0] or not row[0].isdigit() or row[columns["POS"]] not in roles:
                continue
            number = int(row[0])
            raw_name = row[columns["PLAYER NAME"]].replace("\n", " ").replace("«", "fi")
            dob = datetime.strptime(row[columns["DOB"]], "%d/%m/%Y").strftime("%Y-%m-%d")
            club = row[columns["CLUB"]].replace("\n", " ").replace("«", "fi")
            role = roles[row[columns["POS"]]]
            matches = [p for p in candidates if p["dob"] == dob]
            match = matches[0] if len(matches) == 1 else None
            if not matches:
                tokens = {norm(t) for t in raw_name.split() if norm(t)}
                def name_matches(p):
                    full = {norm(t) for t in p["long_name"].split() if norm(t)}
                    short = {norm(t) for t in p["short_name"].split() if len(norm(t)) > 1}
                    return ((len(tokens) >= 2 and tokens <= full)
                            or norm(raw_name) in {norm(p['short_name']), norm(p['long_name'])}
                            or (short and short <= tokens and (len(short) > 1 or len(tokens) > 1)
                                and any(t.startswith(p['short_name'][0].lower()) for t in tokens - short)))
                named = [p for p in candidates if name_matches(p)]
                if not named:
                    # A cross-nationality match also needs the same birthday.
                    # Partial names such as Jorge Gutierrez are not unique worldwide.
                    named = [p for p in fc if p['dob'] == dob and len(tokens) >= 2 and tokens <= {norm(t) for t in p['long_name'].split()}]
                if len(named) == 1:
                    match = named[0]
            if len(matches) > 1:
                tokens = [norm(x) for x in raw_name.split() if len(x) > 2]
                ranked = sorted(matches, key=lambda p: sum(t in norm(p["long_name"]) for t in tokens), reverse=True)
                match = ranked[0]
            if match and ((match["player_positions"] == "GK") != (role == "GK")):
                match = None
            player_id = f"{code}_{number:02}"
            review = reviews['players'].get(player_id, {})
            if review.get('dob') and review['dob'] != dob:
                raise ValueError(f'Review identity DOB changed: {player_id}')
            if match and (not identity_agrees(raw_name, match, dob) or match['player_id'] in matched_ids
                          or match['player_id'] in review.get('rejectFc26Ids', [])):
                match = None
            if match:
                matched_ids.add(match['player_id'])
            override = overrides.get(player_id, {})
            if match:
                rating = int(match["overall"])
                positions = [p.strip() for p in match["player_positions"].split(",")]
                attrs = {key: round(float(match[src] or rating)) for key, src in
                         {"pace": "pace", "shooting": "shooting", "passing": "passing", "defending": "defending", "physical": "power_stamina"}.items()}
                if role == "GK":
                    attrs["defending"] = round(sum(int(match[k]) for k in ["goalkeeping_diving", "goalkeeping_handling", "goalkeeping_positioning", "goalkeeping_reflexes"]) / 4)
                # Recover existing Chinese names only for an unambiguous surname + initial.
                surname = norm(match["short_name"].split(". ")[-1])
                initial = match["short_name"][0].upper()
                names = [p for p in old_team["players"] if norm(p["id"].split("_", 1)[1]) == surname
                         and p["name"].startswith(initial + "·")]
                name = names[0]["name"] if len(names) == 1 else match["short_name"]
            else:
                # Conservative documented estimate for players absent from the licensed FC26 roster.
                caps = int(row[columns["CAPS"]] or 0)
                rating = 63 + min(7, caps // 15)
                if re.search(r"\((ENG|ESP|GER|ITA|FRA)\)$", club):
                    rating += 5
                elif re.search(r"\((POR|NED|BEL|BRA|ARG)\)$", club):
                    rating += 3
                positions = defaults[role]
                attrs = {"pace": rating - 2, "shooting": rating - 5, "passing": rating - 2,
                         "defending": rating - 5, "physical": rating}
                name = raw_name.title()
            rating = adjustments.get((code, raw_name), rating)
            rating = override.get("rating", rating)
            positions = override.get("positions", positions)
            name = override.get("name", name)
            if match:
                ratio = rating / int(match['overall'])
                attrs = {k: min(99, round(v * ratio)) for k, v in attrs.items()}
            else:
                primary = positions[0]
                if primary == 'GK':
                    offsets = [-30, -35, -10, 0, -5]
                elif primary in ['CB', 'LB', 'RB', 'LWB', 'RWB']:
                    offsets = [-5, -18, -7, 0, 1]
                elif primary in ['CM', 'CDM', 'CAM', 'LM', 'RM']:
                    offsets = [-6, -10, 2, -8, -3]
                else:
                    offsets = [1, 1, -8, -30, -5]
                attrs = {k: max(20, min(99, rating + d)) for k, d in zip(['pace', 'shooting', 'passing', 'defending', 'physical'], offsets)}
            attrs.update(override.get('attributes', {}))
            review = reviews['players'].get(player_id)
            reviewed_additions = [p for p in review['positions'] if p not in positions] if review else []
            positions = list(dict.fromkeys(positions + reviewed_additions))
            positions, added_positions = enrich_positions(positions)
            extension = {"positionExtensions": {"rule": "same-flank-winger", "added": added_positions}} if added_positions else {}
            if review:
                extension['positionReview'] = {'checkedAt': reviews['checkedAt'], 'added': reviewed_additions, 'reference': 'position-reviews.json#' + player_id}
            players.append({"id": player_id, "name": name, "officialName": raw_name,
                            "number": number, "position": role, "positions": positions,
                            "rating": rating, **attrs, "club": club, "dob": dob,
                            "caps": int(row[columns["CAPS"]] or 0), "internationalGoals": int(row[columns["GOALS"]] or 0),
                            "ratingSource": "game-estimate" if "rating" in override else ("world-cup-calibrated" if (code, raw_name) in adjustments else ("fc26" if match else "estimate")),
                            "positionsSource": ("game-estimate" if "positions" in override else ("fc26" if match else "role-estimate")) + ("+reality-reviewed" if reviewed_additions else "") + ("+wide-role" if added_positions else ""),
                            **extension,
                            "sourcePage": page_index + 1,
                            "fc26Id": match["player_id"] if match else None})
            audit.append({"id": player_id, "officialName": raw_name, "fc26Name": match["long_name"] if match else None,
                          "positions": positions, "rating": rating, "source": "fc26" if match else "estimate",
                          "officialDob": dob, "fc26Dob": match['dob'] if match else None,
                          "ratingSource": players[-1]['ratingSource'], "positionsSource": players[-1]['positionsSource'], **extension})
        assert len(players) == 26, (code, len(players))
        assert Counter(p["number"] for p in players) == Counter(range(1, 27)), code
        squads[code] = {"id": code, "name": old_team["name"], "group": old_team["group"], "flag": old_team["flag"], "players": players}
    ordered = [squads[t["id"]] for t in original]
    enrich_attributes(ordered, fc)
    final_players = {p['id']:p for t in ordered for p in t['players']}
    for entry in audit:
        entry.update({key:final_players[entry['id']][key] for key in ['rating','ratingSource','attributesSource']})
    (ROOT / "data/rosters-2026.json").write_text(json.dumps(ordered, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "js/rosters.js").write_text("// FIFA final squads; generated by scripts/import_rosters.py. See data/SOURCES.md.\nconst ROSTERS_2026 = " + json.dumps(ordered, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    (ROOT / "data/roster-audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {len(ordered)} squads / {len(audit)} players; FC26 matches: {sum(p['source']=='fc26' for p in audit)}")
    print("Remaining role-only estimates:", [(p['id'], p['officialName']) for t in ordered for p in t['players'] if p['positionsSource'] == 'role-estimate' and p['position'] != 'GK'])


if __name__ == "__main__":
    build()
