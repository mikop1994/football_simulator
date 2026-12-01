// Positions refer to the slot occupied, independently of the player's preferred role.
const POSITION_LABELS = { GK: '门将', CB: '中卫', LB: '左后卫', RB: '右后卫', LWB: '左翼卫', RWB: '右翼卫', CDM: '后腰', CM: '中场', CAM: '前腰', LM: '左中场', RM: '右中场', LW: '左边锋', RW: '右边锋', ST: '中锋', CF: '影锋' };
const POSITION_ROLES = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD', CF: 'FWD' };
const DEFAULT_POSITIONS = { GK: ['GK'], DEF: ['CB'], MID: ['CM'], FWD: ['ST'] };
const ABILITY_ATTRIBUTES = ['rating', 'pace', 'shooting', 'passing', 'defending', 'physical'];

function preferredPositions(player) {
  return player.positions?.length ? player.positions : (DEFAULT_POSITIONS[player.position] || ['CM']);
}

function positionFactor(player, slot) {
  const code = typeof slot === 'string' ? slot : slot.code;
  return preferredPositions(player).includes(code) ? 1 : 0.6;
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
