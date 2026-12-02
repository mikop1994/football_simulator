// Explicit position codes keep formation labels separate from player eligibility.
function defineFormation(id, description, slots) {
  return { id, name: id, description,
    positions: slots.map(([code,label,x,y]) => ({ code, role: POSITION_ROLES[code], label, x, y })) };
}
const FORMATIONS = [
  defineFormation('4-4-2', '平行四中场 · 双中锋', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['RM','右边前卫',80,40], ['CM','左中前卫',40,40], ['CM','右中前卫',60,40], ['LM','左边前卫',20,40],
    ['ST','左中锋',35,14], ['ST','右中锋',65,14]
  ]),
  defineFormation('4-3-3', '平行三中场 · 双边锋 · 单中锋', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['CM','右中前卫',72,42], ['CM','中前卫',50,42], ['CM','左中前卫',28,42],
    ['RW','右边锋',83,17], ['ST','中锋',50,12], ['LW','左边锋',17,17]
  ]),
  defineFormation('4-2-3-1', '宽版 · 双后腰 · 左右边前卫与前腰', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['CDM','左后腰',39,48], ['CDM','右后腰',61,48],
    ['RM','右边前卫',80,28], ['CAM','前腰',50,28], ['LM','左边前卫',20,28], ['ST','中锋',50,10]
  ]),
  defineFormation('3-5-2', '三中卫 · 双翼卫 · 三中场 · 双中锋', [
    ['GK','门将',50,88], ['CB','左中卫',30,72], ['CB','中卫',50,75], ['CB','右中卫',70,72],
    ['RWB','右翼卫',88,49], ['CM','左中前卫',32,39], ['CM','中前卫',50,43], ['CM','右中前卫',68,39], ['LWB','左翼卫',12,49],
    ['ST','左中锋',35,14], ['ST','右中锋',65,14]
  ]),
  defineFormation('3-4-3', '三中卫 · 平行四中场 · 双边锋', [
    ['GK','门将',50,88], ['CB','左中卫',30,72], ['CB','中卫',50,75], ['CB','右中卫',70,72],
    ['RM','右边前卫',82,44], ['CM','左中前卫',40,42], ['CM','右中前卫',60,42], ['LM','左边前卫',18,44],
    ['RW','右边锋',83,17], ['ST','中锋',50,12], ['LW','左边锋',17,17]
  ]),
  defineFormation('5-3-2', '三中卫与双翼卫 · 三中场 · 双中锋', [
    ['GK','门将',50,90], ['RWB','右翼卫',88,60], ['CB','左中卫',30,73], ['CB','中卫',50,76], ['CB','右中卫',70,73], ['LWB','左翼卫',12,60],
    ['CM','左中前卫',30,41], ['CM','中前卫',50,44], ['CM','右中前卫',70,41],
    ['ST','左中锋',35,14], ['ST','右中锋',65,14]
  ]),
  defineFormation('4-1-4-1', '单后腰 · 平行四中场 · 单中锋', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['CDM','后腰',50,51], ['RM','右边前卫',82,33], ['CM','左中前卫',39,33], ['CM','右中前卫',61,33], ['LM','左边前卫',18,33],
    ['ST','中锋',50,10]
  ]),
  defineFormation('4-3-1-2', '窄版 · 三中前卫 · 单前腰 · 双中锋', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['CM','右中前卫',72,46], ['CM','中前卫',50,49], ['CM','左中前卫',28,46],
    ['CAM','前腰',50,29], ['ST','左中锋',35,12], ['ST','右中锋',65,12]
  ]),
  defineFormation('4-3-2-1', '圣诞树 · 三中前卫 · 双前腰 · 单中锋', [
    ['GK','门将',50,88], ['RB','右后卫',82,65], ['CB','左中卫',38,70], ['CB','右中卫',62,70], ['LB','左后卫',18,65],
    ['CM','右中前卫',72,46], ['CM','中前卫',50,49], ['CM','左中前卫',28,46],
    ['CAM','右前腰',65,28], ['CAM','左前腰',35,28], ['ST','中锋',50,10]
  ]),
  defineFormation('5-4-1', '三中卫与双翼卫 · 平行四中场 · 单中锋', [
    ['GK','门将',50,90], ['RWB','右翼卫',88,60], ['CB','左中卫',30,73], ['CB','中卫',50,76], ['CB','右中卫',70,73], ['LWB','左翼卫',12,60],
    ['RM','右边前卫',82,35], ['CM','左中前卫',39,39], ['CM','右中前卫',61,39], ['LM','左边前卫',18,35],
    ['ST','中锋',50,12]
  ])
];

// Functional roles: wingbacks remain defenders even when a 3-5-2 counts them in its middle line.
function getRolePositions(formation) {
  const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  formation.positions.forEach(p => counts[p.role]++);
  return counts;
}

const TEAMS_DATA = ROSTERS_2026.map(t => ({ ...t, players: t.players.map(p => ({ ...p, positions: [...p.positions] })) }));
TEAMS_DATA.forEach(t => {
  const best = [...t.players].sort((a, b) => b.rating - a.rating).slice(0, 11);
  t.strength = Math.round(best.reduce((sum, p) => sum + p.rating, 0) / best.length);
});

// Each group plays six games across three rounds.
const GROUP_MATCHES = 'ABCDEFGHIJKL'.split('').flatMap(group => {
  const teams = TEAMS_DATA.filter(t => t.group === group);
  return [[0,1,1], [2,3,1], [0,2,2], [1,3,2], [0,3,3], [1,2,3]]
    .map(([h, a, round]) => ({ group, home: teams[h].id, away: teams[a].id, round }));
});
