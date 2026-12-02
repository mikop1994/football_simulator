import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from import_rosters import identity_agrees
from position_rules import enrich_positions


class IdentityRegressionTests(unittest.TestCase):
    def test_winger_completion_is_explicit_and_one_way(self):
        self.assertEqual(enrich_positions(['LW', 'ST', 'LW']), (['LW', 'ST', 'LM'], ['LM']))
        self.assertEqual(enrich_positions(['RW', 'RM']), (['RW', 'RM'], []))
        self.assertEqual(enrich_positions(['LB', 'LM']), (['LB', 'LM'], []))
        self.assertEqual(enrich_positions(['CAM']), (['CAM'], []))

    def test_same_birthday_different_people_are_rejected(self):
        for official, short, full in [
            ('GUTIERREZ Jorge', 'J. Cardona', 'Jorge Cardona'),
            ('LOPEZ Jose Manuel', 'T. Ortega', 'Thomas Sebastian Ortega'),
            ('PIQUEREZ Joaquin', 'L. Costa', 'Leonard Richard Costa Martinez'),
            ('HUSSEIN ALI', 'A. Al Hamadi', 'Ali Ibrahim Karim Al Hamadi'),
            ('CABALLERO Gustavo', 'G. Marecos', 'Gustavo Alexis Marecos Benitez'),
        ]:
            with self.subTest(official=official):
                self.assertFalse(identity_agrees(official, {'short_name':short, 'long_name':full}))

    def test_name_order_accents_and_known_spellings(self):
        for official, short, full in [
            ('OLMO Dani', 'Dani Olmo', 'Daniel Dani Olmo Carvajal'),
            ('YILDIZ Kenan', 'K. Yıldız', 'Kenan Yıldız'),
            ('COEMERT Eray', 'E. Cömert', 'Eray Ervin Cömert'),
            ('HASSAN ALTAMBAKTI', 'H. Tombakti', 'Hassan Mohammed Tambakti'),
        ]:
            with self.subTest(official=official):
                self.assertTrue(identity_agrees(official, {'short_name':short, 'long_name':full}))

    def test_generated_rosters_do_not_reuse_identity(self):
        teams=json.loads((ROOT/'data/rosters-2026.json').read_text(encoding='utf-8'))
        for team in teams:
            ids=[p['fc26Id'] for p in team['players'] if p['fc26Id']]
            self.assertEqual(len(ids),len(set(ids)),team['id'])
        people={p['id']:p for t in teams for p in t['players']}
        for key in ['PAN_26','ARG_21','URU_22','IRQ_03','PAR_24']:
            self.assertIsNone(people[key]['fc26Id'])


if __name__=='__main__':
    unittest.main()
