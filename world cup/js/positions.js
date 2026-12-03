// Positions refer to the slot occupied, independently of the player's preferred role.
const POSITION_LABELS = { GK: '门将', CB: '中卫', LB: '左后卫', RB: '右后卫', LWB: '左翼卫', RWB: '右翼卫', CDM: '后腰', CM: '中场', CAM: '前腰', LM: '左中场', RM: '右中场', LW: '左边锋', RW: '右边锋', ST: '中锋', CF: '影锋' };
const POSITION_ROLES = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD', CF: 'FWD' };
const DEFAULT_POSITIONS = { GK: ['GK'], DEF: ['CB'], MID: ['CM'], FWD: ['ST'] };
const ABILITY_ATTRIBUTES = ['rating', 'pace', 'shooting', 'passing', 'dribbling', 'defending', 'physical'];
const PLAYER_DATA_VERSION = 3;
const ATTRIBUTE_LABELS = {pace:'速度',shooting:'射门',passing:'传球',dribbling:'盘带',defending:'防守',physical:'耐力'};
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
  return (player.baseAttributes?.rating ?? player.rating) * positionFactor(player, slot);
}
function effectiveContribution(player, slot) { return positionContribution(assignToPosition(player, slot)); }

function positionContribution(player) {
  const value = key => player[key] ?? player.rating;
  const weights = player.position === 'GK' ? {defending:.85,passing:.1,pace:.05}
    : player.position === 'DEF' ? {defending:.55,pace:.2,passing:.1,dribbling:.1,shooting:.05}
    : player.position === 'MID' ? {passing:.35,dribbling:.3,pace:.15,defending:.1,shooting:.1}
    : {shooting:.4,pace:.25,dribbling:.25,passing:.1};
  return value('rating') * .35 + Object.entries(weights).reduce((s,[key,weight])=>s+value(key)*weight,0)*.65;
}

function staminaSourceText(player) {
  return player.staminaSource === 'fc26-power-stamina' ? 'FC 26 Stamina' : '按位置估算';
}

function playerAttributesHTML(player) {
  const source=player.attributesSource==='fc26'?'FC26':player.attributesSource==='fc26-gk-derived'?'FC26 · 门将换算':'FC26参考估计';
  return `<details class="player-attributes"><summary>六项能力</summary><div>${Object.entries(ATTRIBUTE_LABELS).map(([key,label])=>`<span>${label}<strong>${displayRating(player[key]??player.rating)}</strong></span>`).join('')}</div><small class="attribute-source">${source} · 耐力：${staminaSourceText(player)}</small></details>`;
}

function displayRating(rating) {
  return Number(rating.toFixed(1)).toString();
}

function assignToPosition(player, slot) {
  const code = typeof slot === 'string' ? slot : slot.code;
  const baseAttributes = Object.fromEntries(ABILITY_ATTRIBUTES.map(a => [a, player.baseAttributes?.[a] ?? player[a] ?? player.baseAttributes?.rating ?? player.rating]));
  const factor = positionFactor(player, code);
  const assigned = { ...player, baseAttributes: { ...baseAttributes }, slotPosition: code,
    position: POSITION_ROLES[code], adaptation: factor };
  ABILITY_ATTRIBUTES.forEach(a => { assigned[a] = baseAttributes[a] * (a==='physical'?1:factor); });
  return assigned;
}

function positionsText(player) {
  return preferredPositions(player).map(p => POSITION_LABELS[p] || p).join(' / ');
}
