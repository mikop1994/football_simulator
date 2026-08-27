// ============================================================
// 2026 世界杯足球小游戏 - 比赛模拟引擎（优化版）
// ============================================================
// 优化目标：比赛结果更真实，强队大比分输给弱队的情况极少出现
// 改进点：
//   1. 区分进攻/防守强度，分别建模
//   2. 指数放大强弱差距，避免xG过于接近
//   3. 大幅降低随机方差（从stddev=8降至~5%）
//   4. 极端比分校验，防止不现实的爆冷

// ---------- 正态分布随机 (Box-Muller) ----------
function normalRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// ---------- 泊松分布随机 ----------
function poissonRandom(lambda) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

// ---------- 计算球队综合强度（用于显示和控球率）----------
function calcTeamStrength(lineup) {
  if (!lineup || lineup.length === 0) return 50;
  const weights = { GK: 0.8, DEF: 1.0, MID: 1.1, FWD: 1.0 };
  let weighted = 0, total = 0;
  lineup.forEach(p => {
    const w = weights[p.position] || 1.0;
    weighted += p.rating * w;
    total += w;
  });
  return Math.round(total > 0 ? weighted / total : 50);
}

// ---------- 进攻强度（前锋+中场加权）----------
function calcAttackStrength(lineup) {
  if (!lineup || lineup.length === 0) return 75;
  const weights = { GK: 0.1, DEF: 0.3, MID: 0.8, FWD: 1.2 };
  let weighted = 0, totalW = 0;
  lineup.forEach(p => {
    const w = weights[p.position] || 0.5;
    weighted += p.rating * w;
    totalW += w;
  });
  return totalW > 0 ? weighted / totalW : 75;
}

// ---------- 防守强度（门将+后卫加权）----------
function calcDefenseStrength(lineup) {
  if (!lineup || lineup.length === 0) return 75;
  const weights = { GK: 1.2, DEF: 1.1, MID: 0.6, FWD: 0.1 };
  let weighted = 0, totalW = 0;
  lineup.forEach(p => {
    const w = weights[p.position] || 0.5;
    weighted += p.rating * w;
    totalW += w;
  });
  return totalW > 0 ? weighted / totalW : 75;
}

// ---------- 生成球员名字 ----------
function generateScorerName(team, position) {
  // 从阵容中找一个合适位置的球员
  const candidates = team.filter(p => p.position === position);
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)].name;
  }
  return `${position}球员`;
}

// ---------- 进球者生成 ----------
function generateScorers(lineup, goals, teamId, subbedIn) {
  const subIds = new Set((subbedIn || []).map(p => p.id));
  const scorers = [];
  for (let i = 0; i < Math.min(goals, 5); i++) {
    // 按位置加权：FWD 55%, MID 30%, DEF 12%, GK 3%
    const roll = Math.random();
    let pos;
    if (roll < 0.55) pos = 'FWD';
    else if (roll < 0.85) pos = 'MID';
    else if (roll < 0.97) pos = 'DEF';
    else pos = 'GK';

    const available = lineup.filter(p => p.position === pos);
    // 如果该位置没有球员，从前锋中选
    const pool = available.length > 0 ? available : lineup.filter(p => p.position === 'FWD');
    const player = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : lineup[0];

    // 替补球员进球时间在65分钟（换人）之后
    const minute = subIds.has(player.id)
      ? randInt(65, 90)
      : (randInt(1, 90 + 5) > 90 ? randInt(90, 120) : randInt(1, 90));

    // 检查是否重复 (简化：有概率乌龙)
    const isOwnGoal = Math.random() < 0.03; // 3% 乌龙

    scorers.push({
      player_id: player.id,
      player_name: player.name,
      team: isOwnGoal ? 'own' : teamId,
      minute,
      isOwnGoal
    });
  }
  return scorers;
}

// ---------- 65分钟对位换人 ----------
// 按位置对位换上：替补替换同位置评分最低的首发
// 返回换人后阵容、实际登场替补、换人明细
function applySubstitutions(lineup, bench) {
  if (!bench || bench.length === 0) {
    return { lineup: [...lineup], subbedIn: [], subs: [] };
  }

  const result = [...lineup];
  const subbedIn = [];
  const subs = []; // { in: 替补球员, out: 被换下首发 }

  ['GK', 'DEF', 'MID', 'FWD'].forEach(pos => {
    // 该位置场上首发（带索引，评分从高到低，末尾最弱）
    const starters = result
      .map((p, idx) => ({ p, idx }))
      .filter(x => x.p.position === pos)
      .sort((a, b) => b.p.rating - a.p.rating);

    // 该位置替补（评分从高到低，强的先上）
    const subsIn = bench
      .filter(p => p.position === pos)
      .sort((a, b) => b.rating - a.rating);

    // 从最弱首发开始逐个替换
    let weakestIdx = starters.length - 1;
    for (const sub of subsIn) {
      if (weakestIdx < 0) break; // 该位置已无首发可换（如场上只有1名门将）
      const target = starters[weakestIdx];
      result[target.idx] = sub;
      subbedIn.push(sub);
      subs.push({ in: sub, out: target.p });
      weakestIdx--;
    }
  });

  return { lineup: result, subbedIn, subs };
}

// ---------- 核心比赛模拟（优化版）----------
function simulateMatch(homeLineup, awayLineup, homeBench, awayBench) {
  homeBench = homeBench || [];
  awayBench = awayBench || [];

  // 0. 65分钟对位换人
  const homeSub = applySubstitutions(homeLineup, homeBench);
  const awaySub = applySubstitutions(awayLineup, awayBench);
  const homeAfter = homeSub.lineup;
  const awayAfter = awaySub.lineup;

  // 1. 分段计算攻防强度：前65分钟用首发，65-90分钟用换人后阵容
  const W1 = 65 / 90, W2 = 25 / 90;
  const homeAttack = calcAttackStrength(homeLineup) * W1 + calcAttackStrength(homeAfter) * W2;
  const homeDefense = calcDefenseStrength(homeLineup) * W1 + calcDefenseStrength(homeAfter) * W2;
  const awayAttack = calcAttackStrength(awayLineup) * W1 + calcAttackStrength(awayAfter) * W2;
  const awayDefense = calcDefenseStrength(awayLineup) * W1 + calcDefenseStrength(awayAfter) * W2;

  // 综合强度（用于控球率和冷门概率）
  const homeOverall = (homeAttack * 0.5 + homeDefense * 0.5);
  const awayOverall = (awayAttack * 0.5 + awayDefense * 0.5);
  const ratingDiff = homeOverall - awayOverall;

  // 2. 基于攻防比计算期望进球（使用平方放大强弱差距）
  //    基准场均进球 ≈ 2.0（更接近真实世界杯数据）
  //    (attack / defense)^2 使强弱差距更明显
  const BASE_XG = 2.0;
  const rawXgHome = BASE_XG * Math.pow(homeAttack / Math.max(40, awayDefense), 2);
  const rawXgAway = BASE_XG * Math.pow(awayAttack / Math.max(40, homeDefense), 2);

  // 3. 小幅随机扰动（原版 stddev=8 过大，改为 ~6% 的 xG 扰动）
  const homeVar = 1 + Math.max(-0.12, Math.min(0.12, normalRandom() * 0.05));
  const awayVar = 1 + Math.max(-0.12, Math.min(0.12, normalRandom() * 0.05));

  let effXgHome = Math.max(0.15, Math.min(5.0, rawXgHome * homeVar));
  let effXgAway = Math.max(0.15, Math.min(5.0, rawXgAway * awayVar));

  // 4. 冷门概率调节：如果强弱差距大，额外降低弱队进球期望
  //    差距每多 5 分，弱队 xG 乘 0.85，强队 xG 乘 1.05
  if (ratingDiff > 5) {
    effXgHome *= (1 + 0.04 * Math.min(3, (ratingDiff - 5) / 5));
    effXgAway *= (1 - 0.12 * Math.min(3, (ratingDiff - 5) / 5));
  } else if (ratingDiff < -5) {
    effXgAway *= (1 + 0.04 * Math.min(3, (-ratingDiff - 5) / 5));
    effXgHome *= (1 - 0.12 * Math.min(3, (-ratingDiff - 5) / 5));
  }

  // 重新限制范围
  effXgHome = Math.max(0.15, Math.min(5.0, effXgHome));
  effXgAway = Math.max(0.15, Math.min(5.0, effXgAway));

  // 5. 泊松分布产生实际进球（最多重试 2 次以防止极端比分）
  let homeScore, awayScore;
  for (let attempt = 0; attempt < 3; attempt++) {
    homeScore = poissonRandom(effXgHome);
    awayScore = poissonRandom(effXgAway);

    // 真实性校验：综合实力差距 > 8 时，弱队不能赢 3+ 球
    if (ratingDiff > 8 && awayScore >= homeScore + 3) continue;
    if (ratingDiff < -8 && homeScore >= awayScore + 3) continue;

    // 综合实力差距 > 16 时，弱队不能赢球（最多平局）
    if (ratingDiff > 16 && awayScore > homeScore) continue;
    if (ratingDiff < -16 && homeScore > awayScore) continue;

    // 总进球数不超过 8（世界杯比赛中极罕见）
    if (homeScore + awayScore > 8) continue;

    break; // 通过所有校验
  }

  // 6. 生成进球者（换人后阵容，替补球员也能进球且时间≥65分钟）
  const allScorers = [
    ...generateScorers(homeAfter, homeScore, 'home', homeSub.subbedIn),
    ...generateScorers(awayAfter, awayScore, 'away', awaySub.subbedIn)
  ];

  // 7. 比赛统计
  const totalShotsA = homeScore * 3 + randInt(1, 6);
  const totalShotsB = awayScore * 3 + randInt(1, 6);
  const sotA = Math.max(homeScore, randInt(1, Math.round(totalShotsA * 0.4)));
  const sotB = Math.max(awayScore, randInt(1, Math.round(totalShotsB * 0.4)));

  // 控球率基于综合强度（更温和）
  const posDiff = Math.round((homeOverall - awayOverall) * 0.25);
  const possessionA = Math.min(62, Math.max(38, 50 + posDiff));
  const possessionB = 100 - possessionA;

  // 排序进球按时间
  allScorers.sort((a, b) => a.minute - b.minute);

  return {
    homeScore,
    awayScore,
    scorers: allScorers,
    substitutions: {
      home: homeSub.subs,
      away: awaySub.subs
    },
    homeLineupAfter: homeAfter,
    awayLineupAfter: awayAfter,
    stats: {
      home: {
        possession: possessionA,
        shots: totalShotsA,
        shotsOnTarget: sotA,
        yellowCards: randInt(0, 3),
        redCards: Math.random() < 0.05 ? 1 : 0
      },
      away: {
        possession: possessionB,
        shots: totalShotsB,
        shotsOnTarget: sotB,
        yellowCards: randInt(0, 3),
        redCards: Math.random() < 0.05 ? 1 : 0
      }
    }
  };
}

// ---------- 30分钟加时赛 ----------
function simulateExtraTime(homeLineup, awayLineup) {
  const homeAttack = calcAttackStrength(homeLineup);
  const homeDefense = calcDefenseStrength(homeLineup);
  const awayAttack = calcAttackStrength(awayLineup);
  const awayDefense = calcDefenseStrength(awayLineup);

  // 加时30分钟，球员疲劳更谨慎，进球期望约为常规时间1/3再打7折
  const BASE_XG = 2.0 * (30 / 90) * 0.7;
  const rawXgHome = BASE_XG * Math.pow(homeAttack / Math.max(40, awayDefense), 2);
  const rawXgAway = BASE_XG * Math.pow(awayAttack / Math.max(40, homeDefense), 2);

  const effXgHome = Math.max(0.05, Math.min(2.5, rawXgHome));
  const effXgAway = Math.max(0.05, Math.min(2.5, rawXgAway));

  const home = poissonRandom(effXgHome);
  const away = poissonRandom(effXgAway);

  // 生成加时进球者（minute 91-120）
  const scorers = [
    ...generateScorers(homeLineup, home, 'home', []).map(s => ({ ...s, minute: randInt(91, 120) })),
    ...generateScorers(awayLineup, away, 'away', []).map(s => ({ ...s, minute: randInt(91, 120) }))
  ];
  scorers.sort((a, b) => a.minute - b.minute);

  return { home, away, scorers };
}

// ---------- 点球大战 ----------
function pickPenaltyTakers(lineup) {
  return [...lineup]
    .sort((a, b) => (b.shooting || b.rating) - (a.shooting || a.rating))
    .slice(0, 5);
}

function penaltySuccessRate(rating) {
  // 基础约75%，随能力浮动，范围约 60%-90%
  return Math.min(0.9, Math.max(0.6, 0.75 + (rating - 75) * 0.006));
}

function simulatePenaltyShootout(homeLineup, awayLineup) {
  const homeTakers = pickPenaltyTakers(homeLineup);
  const awayTakers = pickPenaltyTakers(awayLineup);

  let hs = 0, as = 0;
  const log = [];

  // 前5轮
  for (let i = 0; i < 5; i++) {
    const ht = homeTakers[i % homeTakers.length];
    const at = awayTakers[i % awayTakers.length];
    const hScored = Math.random() < penaltySuccessRate(ht.rating);
    if (hScored) hs++;
    log.push({ team: 'home', player: ht.name, scored: hScored });
    const aScored = Math.random() < penaltySuccessRate(at.rating);
    if (aScored) as++;
    log.push({ team: 'away', player: at.name, scored: aScored });
  }

  // 突然死亡（若5轮后仍平）
  let round = 5;
  while (hs === as && round < 30) {
    const ht = homeTakers[round % homeTakers.length];
    const at = awayTakers[round % awayTakers.length];
    const hScored = Math.random() < penaltySuccessRate(ht.rating);
    if (hScored) hs++;
    log.push({ team: 'home', player: ht.name, scored: hScored });
    const aScored = Math.random() < penaltySuccessRate(at.rating);
    if (aScored) as++;
    log.push({ team: 'away', player: at.name, scored: aScored });
    round++;
  }

  const winner = hs > as ? 'home' : 'away';
  return { home: hs, away: as, winner, log };
}

// ---------- 模拟非用户比赛 (简化快速) ----------
function simulateAIMatch(teamAId, teamBId) {
  const teamA = TEAMS_DATA.find(t => t.id === teamAId);
  const teamB = TEAMS_DATA.find(t => t.id === teamBId);
  const lineupA = generateAILineup(teamA);
  const lineupB = generateAILineup(teamB);
  const benchA = generateAIBench(teamA, lineupA);
  const benchB = generateAIBench(teamB, lineupB);
  const result = simulateMatch(lineupA, lineupB, benchA, benchB);
  result.home = teamAId;
  result.away = teamBId;
  result.simulated = true;
  result.stage = 'group';
  return result;
}
