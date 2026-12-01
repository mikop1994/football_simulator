// ============================================================
// 2026 世界杯足球小游戏 - 完整数据文件
// ============================================================

// -------------------- 阵型定义 --------------------
const FORMATIONS = [
  // 4-4-2：经典平行中场，4后卫-4中场-2前锋
  {
    id: "4-4-2", name: "4-4-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "右中场",   x: 78, y: 40 },
      { role: "MID", label: "左中中场", x: 42, y: 38 },
      { role: "MID", label: "右中中场", x: 58, y: 38 },
      { role: "MID", label: "左中场",   x: 22, y: 40 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 4-3-3：4后卫-3中场-3前锋(两边锋+中锋)
  {
    id: "4-3-3", name: "4-3-3",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "右中场", x: 75, y: 40 },
      { role: "MID", label: "中中场", x: 50, y: 40 },
      { role: "MID", label: "左中场", x: 25, y: 40 },
      { role: "FWD", label: "右边锋", x: 85, y: 14 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 },
      { role: "FWD", label: "左边锋", x: 15, y: 14 }
    ]
  },
  // 4-2-3-1：双后腰+三前腰+单前锋
  {
    id: "4-2-3-1", name: "4-2-3-1",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "左后腰", x: 42, y: 45 },
      { role: "MID", label: "右后腰", x: 58, y: 45 },
      { role: "MID", label: "右前腰", x: 78, y: 28 },
      { role: "MID", label: "前腰",   x: 50, y: 26 },
      { role: "MID", label: "左前腰", x: 22, y: 28 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 }
    ]
  },
  // 3-5-2：3中卫-5中场(两边翼卫)-2前锋
  {
    id: "3-5-2", name: "3-5-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "左中卫", x: 30, y: 72 },
      { role: "DEF", label: "中后卫", x: 50, y: 75 },
      { role: "DEF", label: "右中卫", x: 70, y: 72 },
      { role: "MID", label: "右翼卫", x: 88, y: 50 },
      { role: "MID", label: "左中场", x: 35, y: 42 },
      { role: "MID", label: "中中场", x: 50, y: 38 },
      { role: "MID", label: "右中场", x: 65, y: 42 },
      { role: "MID", label: "左翼卫", x: 12, y: 50 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 3-4-3：3中卫-4中场(平行)-3前锋
  {
    id: "3-4-3", name: "3-4-3",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "左中卫", x: 30, y: 72 },
      { role: "DEF", label: "中后卫", x: 50, y: 75 },
      { role: "DEF", label: "右中卫", x: 70, y: 72 },
      { role: "MID", label: "右中场",   x: 78, y: 42 },
      { role: "MID", label: "左中中场", x: 42, y: 38 },
      { role: "MID", label: "右中中场", x: 58, y: 38 },
      { role: "MID", label: "左中场",   x: 22, y: 42 },
      { role: "FWD", label: "右边锋", x: 85, y: 14 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 },
      { role: "FWD", label: "左边锋", x: 15, y: 14 }
    ]
  },
  // 5-3-2：5后卫(两边翼卫)-3中场-2前锋
  {
    id: "5-3-2", name: "5-3-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右翼卫", x: 88, y: 60 },
      { role: "DEF", label: "左中卫", x: 30, y: 74 },
      { role: "DEF", label: "中后卫", x: 50, y: 78 },
      { role: "DEF", label: "右中卫", x: 70, y: 74 },
      { role: "DEF", label: "左翼卫", x: 12, y: 60 },
      { role: "MID", label: "左中场", x: 35, y: 42 },
      { role: "MID", label: "中中场", x: 50, y: 38 },
      { role: "MID", label: "右中场", x: 65, y: 42 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 4-1-4-1：单后腰+4中场平行+单前锋
  {
    id: "4-1-4-1", name: "4-1-4-1",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "后腰",   x: 50, y: 48 },
      { role: "MID", label: "右中场",   x: 78, y: 34 },
      { role: "MID", label: "左中中场", x: 42, y: 30 },
      { role: "MID", label: "右中中场", x: 58, y: 30 },
      { role: "MID", label: "左中场",   x: 22, y: 34 },
      { role: "FWD", label: "中锋",   x: 50, y: 10 }
    ]
  }
];

// 球员位置在阵型中的映射（从阵型角色匹配球员位置）
function getRolePositions(formation) {
  const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  formation.positions.forEach(p => counts[p.role]++);
  return counts;
}

// Specific position codes also drive the simulation and substitution fit.
const SLOT_CODES = {
  '门将': 'GK', '右后卫': 'RB', '左后卫': 'LB', '左中卫': 'CB', '右中卫': 'CB', '中后卫': 'CB',
  '右翼卫': 'RWB', '左翼卫': 'LWB', '右中场': 'RM', '左中场': 'LM',
  '中中场': 'CM', '左中中场': 'CM', '右中中场': 'CM', '后腰': 'CDM', '左后腰': 'CDM', '右后腰': 'CDM',
  '右前腰': 'CAM', '左前腰': 'CAM', '前腰': 'CAM', '右边锋': 'RW', '左边锋': 'LW',
  '左前锋': 'ST', '右前锋': 'ST', '中锋': 'ST'
};
FORMATIONS.forEach(f => f.positions.forEach(slot => {
  slot.code = SLOT_CODES[slot.label];
  // In these systems the lateral central midfielders are CMs, not wide midfielders.
  if (['4-3-3', '3-5-2', '5-3-2'].includes(f.id) && ['左中场', '右中场'].includes(slot.label)) slot.code = 'CM';
}));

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
