"""Guard FC26 Stamina semantics and generated offline roster consistency."""
import csv
import gzip
import json
import sys
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from fill_attributes import fc_attributes


class StaminaDataTests(unittest.TestCase):
    def test_stamina_is_not_the_physicality_face_rating(self):
        row = {
            'player_id': 'sample', 'player_positions': 'ST', 'overall': '91',
            'pace': '97', 'shooting': '90', 'passing': '81', 'dribbling': '92',
            'defending': '37', 'physic': '76', 'power_stamina': '83',
            'power_strength': '77', 'power_jumping': '90',
        }
        self.assertEqual(fc_attributes(row)['physical'], 83)
        self.assertEqual(fc_attributes({**row, 'player_positions': 'GK', 'power_stamina': '38'})['physical'], 38)
        with self.assertRaises(ValueError):
            fc_attributes({**row, 'power_stamina': '100'})

    def test_offline_roster_matches_audit(self):
        groups = json.loads((ROOT / 'data/rosters-2026.json').read_text(encoding='utf-8'))
        js = (ROOT / 'js/rosters.js').read_text(encoding='utf-8').split('const ROSTERS_2026 = ', 1)[1].removesuffix(';\n')
        self.assertEqual(json.loads(js), groups)
        players = {p['id']: p for group in groups for p in group['players']}
        audit = json.loads((ROOT / 'data/attributes-audit.json').read_text(encoding='utf-8'))
        self.assertEqual(len(players), 1248)
        self.assertEqual(set(players), {entry['id'] for entry in audit['audit']})
        self.assertEqual(Counter(p['staminaSource'] for p in players.values()), {
            'fc26-power-stamina': 938, 'fc26-role-stamina-estimate': 310,
        })
        for entry in audit['audit']:
            player = players[entry['id']]
            self.assertEqual(player['physical'], entry['physical'])
            self.assertEqual(player['staminaSource'], entry['staminaSource'])
            self.assertIn(player['physical'], range(1, 100))
            self.assertEqual(bool(player['fc26Id']), player['staminaSource'] == 'fc26-power-stamina')
        for key, expected in {'FRA_10': 83, 'ESP_16': 91, 'BEL_01': 38, 'ENG_09': 76}.items():
            self.assertEqual(players[key]['physical'], expected)

    @unittest.skipUnless((ROOT / 'data/fc26-reference.csv.gz').exists(), 'FC26 source cache not installed')
    def test_every_exact_match_uses_raw_stamina(self):
        with gzip.open(ROOT / 'data/fc26-reference.csv.gz', 'rt', encoding='utf-8-sig') as reference:
            stamina = {entry['player_id']: int(entry['power_stamina']) for entry in csv.DictReader(reference)}
        for group in json.loads((ROOT / 'data/rosters-2026.json').read_text(encoding='utf-8')):
            for player in group['players']:
                if player['fc26Id']:
                    self.assertEqual(player['physical'], stamina[player['fc26Id']], player['id'])


if __name__ == '__main__':
    unittest.main()
