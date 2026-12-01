// Shared strength calculations used by the live match engine.
function weightedStrength(lineup, weights) {
  if (!lineup?.length) return 50;
  let value = 0, total = 0;
  lineup.forEach(p => { const weight = weights[p.position] || 1; value += p.rating * weight; total += weight; });
  return value / total;
}
function calcTeamStrength(lineup) {
  return Math.round(weightedStrength(lineup, { GK: 0.8, DEF: 1, MID: 1.1, FWD: 1 }));
}
function calcAttackStrength(lineup) {
  return weightedStrength(lineup, { GK: 0.1, DEF: 0.3, MID: 0.8, FWD: 1.2 });
}
function calcDefenseStrength(lineup) {
  return weightedStrength(lineup, { GK: 1.2, DEF: 1.1, MID: 0.6, FWD: 0.1 });
}
