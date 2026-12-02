// Positions refer to the slot occupied, independently of the player's preferred role.
const POSITION_LABELS = { GK: '门将', CB: '中卫', LB: '左后卫', RB: '右后卫', LWB: '左翼卫', RWB: '右翼卫', CDM: '后腰', CM: '中场', CAM: '前腰', LM: '左中场', RM: '右中场', LW: '左边锋', RW: '右边锋', ST: '中锋', CF: '影锋' };
const POSITION_ROLES = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD', CF: 'FWD' };
const DEFAULT_POSITIONS = { GK: ['GK'], DEF: ['CB'], MID: ['CM'], FWD: ['ST'] };
const ABILITY_ATTRIBUTES = ['rating', 'pace', 'shooting', 'passing', 'defending', 'physical'];
const POSITION_RULES_VERSION = 3;
const POSITION_RULES_HINT = '适配100% · 同职能90% · 跨职能70% · 门将互串40%';

function preferredPositions(player) {
  return player.positions?.length ? player.positions : (DEFAULT_POSITIONS[player.position] || ['CM']);
}

function canPlayRole(player, role) {
  return preferredPositions(player).some(code => POSITION_ROLES[code] === role);
}

function positionFactor(player, slot) {
  const code = typeof slot === 'string' ? slot : slot.code;
  const positions = preferredPositions(player);
  if (code === 'GK') return positions.includes('GK') ? 1 : 0.4;
  if (positions.includes('GK')) return 0.4;
  if (positions.includes(code)) return 1;
  return positions.some(p => POSITION_ROLES[p] === POSITION_ROLES[code]) ? 0.9 : 0.7;
}

function positionPercent(factor) { return `${Math.round(factor * 100)}%`; }
function positionFitText(factor) {
  return `${factor === 1 ? '适配' : factor === 0.9 ? '同职能客串' : factor === 0.7 ? '跨职能客串' : '门将互串'} · ${positionPercent(factor)}`;
}

function effectiveRating(player, slot) {
  const base = player.baseAttributes?.rating ?? player.rating;
  return base * positionFactor(player, slot);
}

function displayRating(rating) {
  return Number(rating.toFixed(1)).toString();
}

function assignToPosition(player, slot) {
  const code = typeof slot === 'string' ? slot : slot.code;
  const baseAttributes = player.baseAttributes || Object.fromEntries(ABILITY_ATTRIBUTES.map(a => [a, player[a] ?? player.rating]));
  const factor = positionFactor(player, code);
  const assigned = { ...player, baseAttributes: { ...baseAttributes }, slotPosition: code,
    position: POSITION_ROLES[code], adaptation: factor };
  ABILITY_ATTRIBUTES.forEach(a => { assigned[a] = baseAttributes[a] * factor; });
  return assigned;
}

function positionsText(player) {
  return preferredPositions(player).map(p => POSITION_LABELS[p] || p).join(' / ');
}
