"""Conservative game compatibility additions to explicit FC26 positions.

Keep the database's exact positions. A winger can also play the same flank's
wide-midfield slot (LW -> LM, RW -> RM). This is a documented game rule,
not a claim that every added position is listed in EA's database. It does not
grant the opposite flank, central attacking midfield, or reverse LM -> LW.
"""


def enrich_positions(positions):
    base = list(dict.fromkeys(positions))
    added = [target for source, target in [('LW', 'LM'), ('RW', 'RM')]
             if source in base and target not in base]
    return base + added, added
