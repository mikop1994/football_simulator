// Serializable minute-by-minute simulation. No DOM, timers or precomputed results.
const TACTICS = {
  'all-attack': { name: '全力进攻', intensity: 1, possession: 1.04, description: '大幅压上，承担更高失球风险' },
  attack: { name: '进攻', intensity: 0.5, possession: 1.02, description: '适度压上，小幅增加进攻与风险' },
  balanced: { name: '均衡', intensity: 0, possession: 1, description: '保持攻守平衡' },
  defense: { name: '防守', intensity: -0.5, possession: 0.98, description: '适度回收，保留部分进攻出口' },
  'all-defense': { name: '全力防守', intensity: -1, possession: 0.96, description: '深度回收，明显牺牲进攻机会' }
};
const FITNESS_RULES_VERSION=2;

function cloneMatchValue(value) { return JSON.parse(JSON.stringify(value)); }
function liveRandom(match) {
  match.rngState = (Math.imul(match.rngState, 1664525) + 1013904223) >>> 0;
  return match.rngState / 4294967296;
}
function activePlayers(side) { return side.lineup.filter(Boolean); }
function matchFormationId(side) {
  return FORMATIONS.find(f => f.positions.map(p => p.code).join(',') === side.slotCodes.join(','))?.id || null;
}
function ensureMatchFitness(match) {
  for (const side of Object.values(match.sides)) {
    side.formationId ||= matchFormationId(side);
    if (side.fitness) continue;
    const present = [...activePlayers(side), ...side.bench];
    const missingIds = [...side.sentOff, ...side.substitutedOut].filter(id => !present.some(p => p.id === id));
    const missing = typeof TEAMS_DATA === 'undefined' ? [] : TEAMS_DATA.flatMap(t => t.players).filter(p => missingIds.includes(p.id));
    side.squad = cloneMatchValue([...present, ...missing]);
    side.fitness = Object.fromEntries(side.squad.map(p => [p.id, { stamina: 100, minutes: 0 }]));
    // Older saves have no fitness. Replay only participation, without rerolling events.
    const onField = new Map(activePlayers(side).map(p => [p.id, p.slotPosition]));
    const teamEvents = match.events.filter(e => e.team === side.teamId);
    for (const e of [...teamEvents].reverse()) {
      if (e.type === 'substitution') { onField.delete(e.player_id); onField.set(e.outId, e.slotPosition); }
      if (e.type === 'red') onField.set(e.player_id, 'CM');
    }
    for (let minute = 1; minute <= match.minute; minute++) {
      teamEvents.filter(e => e.minute === minute).forEach(e => {
        if (e.type === 'substitution') { onField.delete(e.outId); onField.set(e.player_id, e.slotPosition); }
        if (e.type === 'red') onField.delete(e.player_id);
      });
      for (const [id, slot] of onField) {
        const p = side.squad.find(p => p.id === id);
        if (!p) continue;
        side.fitness[id].minutes++;
        side.fitness[id].stamina = Math.max(0, side.fitness[id].stamina - staminaLoss(p, slot, minute));
      }
    }
  }
  if(match.fitnessRulesVersion!==FITNESS_RULES_VERSION){
    for(const side of Object.values(match.sides))for(const p of activePlayers(side)){
      if(p.slotPosition!=='GK'||!preferredPositions(p).includes('GK'))continue;
      const fitness=side.fitness[p.id];let consumed=0;
      for(let minute=Math.max(1,match.minute-fitness.minutes+1);minute<=match.minute;minute++)consumed+=staminaLoss(p,'GK',minute);
      fitness.stamina=Math.max(fitness.stamina,100-consumed);
    }
    match.fitnessRulesVersion=FITNESS_RULES_VERSION;
  }
}
function staminaLoss(player, slot, minute) {
  const enduranceRating = player.baseAttributes?.physical ?? player.physical ?? 75;
  if(slot==='GK'){
    const load=Math.max(.9,Math.min(1.1,1+(65-enduranceRating)*.002));
    return (minute<=45?.045:minute<=90?.07:.085)*load;
  }
  const endurance=Math.max(.6,Math.min(1.6,Math.exp((75-enduranceRating)*.02)));
  return (minute <= 45 ? 0.28 : minute <= 90 ? 0.72 : 0.84) * endurance;
}
function matchPlayerAttributes(side, player, slot = player.slotPosition) {
  const base=player.baseAttributes||player,factor=positionFactor(player,slot);
  const assigned={...player,baseAttributes:base,position:POSITION_ROLES[slot],slotPosition:slot,adaptation:factor,rating:base.rating*factor};
  const stamina=Math.max(0,Math.min(100,side.fitness?.[player.id]?.stamina??100));
  for(const [key,floor] of Object.entries({pace:.6,shooting:.8,passing:.8,dribbling:.8,defending:.6})){
    assigned[key]=(base[key]??base.rating)*factor*(floor+(1-floor)*stamina/100);
  }
  // Stamina (legacy key physical) is fixed. Remaining fitness and position
  // affect effective outfield abilities, not this endurance rating.
  assigned.physical=base.physical??base.rating;
  assigned.rating=positionContribution(assigned);
  return assigned;
}
function matchPlayerRating(side, player, slot = player.slotPosition) { return matchPlayerAttributes(side,player,slot).rating; }
function matchPlayerStats(match, sideKey, player) {
  const side = match.sides[sideKey], events = match.events;
  const goals = events.filter(e => e.type === 'goal' && e.team === side.teamId && e.player_id === player.id && !e.isOwnGoal).length;
  const assists = events.filter(e => e.type === 'goal' && e.team === side.teamId && !e.isOwnGoal && e.assist_id === player.id).length;
  const yellows = side.yellows[player.id] || 0, red = side.sentOff.includes(player.id);
  const ownGoals = events.filter(e => e.type === 'goal' && (e.playerTeam || (e.team === match.home ? match.away : match.home)) === side.teamId && e.player_id === player.id && e.isOwnGoal).length;
  const fitness = side.fitness?.[player.id] || { stamina: 100, minutes: 0 };
  return { ...fitness, goals, assists, yellows, red,
    rating: Math.max(1, Math.min(10, 6 + goals + assists * 0.6 - yellows * 0.3 - (red ? 1.2 : 0) - ownGoals * 0.8)) };
}
function changeMatchFormation(match, sideKey, formationId, playerIds = null) {
  const side = match.sides[sideKey], formation = FORMATIONS.find(f => f.id === formationId);
  if (!side || !formation || !canManageMatch(match)) return { ok: false, message: '请先暂停比赛' };
  const currentIds=side.lineup.map(p=>p?.id||null),ids=playerIds??currentIds;
  const normalized=list=>JSON.stringify([...list].map(id=>id??'').sort());
  if(!Array.isArray(ids)||ids.length!==11||normalized(ids)!==normalized(currentIds))return {ok:false,message:'请使用当前场上球员，保留红牌空位'};
  if(side.formationId===formationId&&ids.every((id,i)=>id===currentIds[i]))return {ok:true,message:''};
  const players=new Map(activePlayers(side).map(p=>[p.id,p]));
  const reposition=side.formationId===formationId;
  side.lineup=ids.map((id,i)=>id?assignToPosition(players.get(id),formation.positions[i]):null);
  side.slotCodes = formation.positions.map(p => p.code); side.formationId = formationId;
  liveEvent(match, 'formation', { side: sideKey, team: side.teamId, formation: formationId, reposition });
  return { ok: true, message: reposition?'站位已调整':`已改为 ${formationId}` };
}
function applyMatchPlan(match,sideKey,formationId,playerIds,replacementPairs=[]) {
  const side=match.sides[sideKey],formation=FORMATIONS.find(f=>f.id===formationId);
  if(!side||!formation||!canManageMatch(match))return {ok:false,message:'请先暂停比赛'};
  if(!Array.isArray(playerIds)||playerIds.length!==11)return {ok:false,message:'阵容不完整'};
  const current=activePlayers(side),ids=playerIds.filter(Boolean),allowed=new Map([...current,...side.bench].map(p=>[p.id,p]));
  if(ids.length!==current.length)return {ok:false,message:'红牌空位不能补人'};
  if(new Set(ids).size!==ids.length||ids.some(id=>!allowed.has(id)||side.sentOff.includes(id)||side.substitutedOut.includes(id)))return {ok:false,message:'球员不可重复或重新登场'};
  const currentIds=new Set(current.map(p=>p.id)),incoming=ids.filter(id=>!currentIds.has(id));
  const outgoing=current.filter(p=>!ids.includes(p.id));
  if(incoming.length!==outgoing.length)return {ok:false,message:'换人名单不完整'};
  if(match.status!=='prematch'&&side.usedSubs+incoming.length>substitutionLimit(match))return {ok:false,message:`只剩${substitutionLimit(match)-side.usedSubs}个换人名额`};
  // Validate the whole plan before touching the live state. Substitutions and
  // repositioning share one transaction, so a forward can replace a defender
  // and take any final slot without an intermediate position penalty.
  const next=cloneMatchValue(match),nextSide=next.sides[sideKey],subStart=nextSide.substitutions.length,eventStart=next.events.length;
  const replaced=new Set();
  for(let i=0;i<incoming.length;i++){
    const requested=Array.isArray(replacementPairs)?replacementPairs.find(pair=>pair.inId===incoming[i]):null;
    const out=outgoing.find(p=>p.id===requested?.outId&&!replaced.has(p.id))||outgoing.find(p=>!replaced.has(p.id));
    const outIndex=nextSide.lineup.findIndex(p=>p?.id===out.id);replaced.add(out.id);
    const result=substituteMatchPlayer(next,sideKey,outIndex,incoming[i]);
    if(!result.ok)return result;
  }
  const changed=changeMatchFormation(next,sideKey,formationId,playerIds);
  if(!changed.ok)return changed;
  for(const record of nextSide.substitutions.slice(subStart)){
    const index=playerIds.indexOf(record.in.id),p=nextSide.lineup[index];
    record.slotPosition=formation.positions[index].code;
    record.in={...compactMatchPlayer(p),matchRating:matchPlayerRating(nextSide,p)};
  }
  for(const event of next.events.slice(eventStart).filter(e=>e.type==='substitution')){
    const index=playerIds.indexOf(event.player_id);event.slotPosition=formation.positions[index].code;event.adaptation=nextSide.lineup[index].adaptation;
  }
  Object.assign(side,nextSide);match.events=next.events;
  return {ok:true,message:incoming.length?`已换${incoming.length}人`:changed.message,substitutions:incoming.length};
}
function liveEvent(match, type, details = {}) {
  const event = { id: match.events.length + 1, minute: match.minute, phase: match.phase, type, ...details };
  match.events.push(event);
  return event;
}
function createMatchState(home, away, homeLineup, awayLineup, homeBench, awayBench, options = {}) {
  function side(teamId, lineup, bench, tactic) {
    const starters = cloneMatchValue(lineup);
    const ids = new Set(starters.map(p => p.id));
    return { teamId, lineup: starters, slotCodes: starters.map(p => p.slotPosition || preferredPositions(p)[0]),
      bench: cloneMatchValue(bench.filter(p => !ids.has(p.id))), tactic: TACTICS[tactic] ? tactic : 'balanced',
      usedSubs: 0, substitutions: [], substitutedOut: [], sentOff: [], yellows: {}, possessionTotal: 0,
      shots: 0, shotsOnTarget: 0 };
  }
  const match = { id: options.id || `${home}-${away}-${Date.now()}`, descriptor: options.descriptor || null,
    home, away, knockout: Boolean(options.knockout), userSide: options.userSide || null,
    minute: 0, phase: 'regular', status: 'prematch', breakType: null,
    extraTimeStarted: false, regularScore: null, score: { home: 0, away: 0 }, penalties: null,
    events: [], committed: false, rngState: (options.seed ?? Math.floor(Math.random() * 4294967295)) >>> 0,
    sides: { home: side(home, homeLineup, homeBench, options.homeTactic), away: side(away, awayLineup, awayBench, options.awayTactic) } };
  ensureMatchFitness(match);
  return match;
}
function canManageMatch(match) { return ['prematch', 'paused', 'break'].includes(match.status) && match.phase !== 'penalties'; }
function substitutionLimit(match) { return match.extraTimeStarted ? 6 : 5; }
function changeMatchTactic(match, sideKey, tactic) {
  if (!canManageMatch(match) || !TACTICS[tactic] || !match.sides[sideKey]) return false;
  const side = match.sides[sideKey];
  if (side.tactic === tactic) return true;
  side.tactic = tactic;
  liveEvent(match, 'tactic', { side: sideKey, team: side.teamId, tactic });
  return true;
}
function substituteMatchPlayer(match, sideKey, outIndex, inId, targetIndex = outIndex, automatic = false, reason = null) {
  const side = match.sides[sideKey];
  if (!side || (!automatic && !canManageMatch(match)) || match.status === 'finished' || match.phase === 'penalties') return { ok: false, message: '请先暂停比赛再换人' };
  const out = side.lineup[outIndex], incoming = side.bench.find(p => p.id === inId);
  if (!out || !incoming || side.substitutedOut.includes(inId) || side.sentOff.includes(inId)) return { ok: false, message: '请选择场上球员和未登场的替补' };
  if (targetIndex !== outIndex && !(side.lineup[targetIndex] === null && side.slotCodes[targetIndex] === 'GK')) return { ok: false, message: '只能替换原位置，或填补空缺的门将位置' };
  const beforeKickoff = match.status === 'prematch';
  if (!beforeKickoff && side.usedSubs >= substitutionLimit(match)) return { ok: false, message: '本场换人名额已用完' };
  const slot = side.slotCodes[targetIndex];
  const assigned = assignToPosition(incoming, slot);
  side.bench = side.bench.filter(p => p.id !== inId);
  side.lineup[outIndex] = null;
  side.lineup[targetIndex] = assigned;
  if (beforeKickoff) {
    // Pre-match changes are reversible and do not spend substitutions.
    side.bench.push(out);
  } else {
    side.usedSubs++;
    side.substitutedOut.push(out.id);
    side.substitutions.push({ minute: match.minute, slotPosition: slot, reason,
      in: { ...compactMatchPlayer(assigned), matchRating: matchPlayerRating(side, assigned) },
      out: { ...compactMatchPlayer(out), matchRating: matchPlayerRating(side, out) } });
    liveEvent(match, 'substitution', { side: sideKey, team: side.teamId, player_id: incoming.id, player_name: incoming.name,
      outId: out.id, outName: out.name, slotPosition: slot, adaptation: assigned.adaptation, reason });
  }
  return { ok: true, message: beforeKickoff ? '首发已调整，不占换人名额' : `换人完成，剩余${substitutionLimit(match) - side.usedSubs}个名额` };
}
function compactMatchPlayer(player) {
  return { id: player.id, name: player.name, rating: player.rating, shooting: player.shooting,
    position: player.position, slotPosition: player.slotPosition };
}
function resumeMatchState(match) {
  if (match.status === 'finished' || match.status === 'playing') return false;
  if (match.status === 'prematch') liveEvent(match, 'kickoff');
  else if (match.status === 'break') {
    if (match.breakType === 'extra') { match.phase = 'extra'; liveEvent(match, 'extra-start'); }
    else if (match.breakType === 'penalties') { match.phase = 'penalties'; beginLivePenalties(match); }
    else liveEvent(match, 'restart', { half: match.breakType });
  }
  match.status = 'playing'; match.breakType = null;
  return true;
}
function pauseMatchState(match) { if (match.status === 'playing') { match.status = 'paused'; return true; } return false; }
function chooseLivePlayer(match, players, weights, attribute = 'rating', draw, multiplier = () => 1) {
  if (!players.length) return null;
  const chances = players.map(p => (weights[p.position] ?? 1) * Math.pow(Math.max(1, p[attribute]??p.rating),2) * multiplier(p));
  let roll = (draw ?? liveRandom(match)) * chances.reduce((a, b) => a + b, 0);
  for (let i = 0; i < players.length; i++) { roll -= chances[i]; if (roll < 0) return players[i]; }
  return players[players.length - 1];
}
function issueLiveCard(match, sideKey, playerId, directRed = false) {
  const side = match.sides[sideKey], index = side.lineup.findIndex(p => p?.id === playerId);
  if (index < 0) return;
  const player = side.lineup[index];
  if (!directRed) {
    side.yellows[playerId] = (side.yellows[playerId] || 0) + 1;
    liveEvent(match, 'yellow', { side: sideKey, team: side.teamId, player_id: playerId, player_name: player.name });
  }
  if (directRed || side.yellows[playerId] >= 2) {
    side.sentOff.push(playerId); side.lineup[index] = null;
    liveEvent(match, 'red', { side: sideKey, team: side.teamId, player_id: playerId, player_name: player.name, secondYellow: !directRed });
  }
}
function liveStrength(side) {
  const players = activePlayers(side).map(p => matchPlayerAttributes(side,p)), tactic = TACTICS[side.tactic];
  const numbers = Math.pow(players.length / 11, 0.9);
  const goalkeeper = players.some(p => p.slotPosition === 'GK');
  // Separate actual ability from tactical intent. Tactics change opportunity
  // volume once; they do not multiply accuracy and finishing a second/third time.
  const average=(weights,formula)=>weightedStrength(players.map(p=>({...p,rating:formula(p)})),weights);
  return { attack: average({GK:.05,DEF:.3,MID:.9,FWD:1.2},p=>p.pace*.4+p.dribbling*.4+p.passing*.2)*numbers,
    defense: average({GK:1.3,DEF:1.2,MID:.6,FWD:.15},p=>p.defending)*numbers*(goalkeeper?1:.62),
    possession: Math.max(1,average({GK:.05,DEF:.6,MID:1.4,FWD:.8},p=>p.pace*.25+p.dribbling*.45+p.passing*.3)*tactic.possession*numbers), tactic };
}
function liveShotQuality(attack, defense) {
  const difference = attack - defense;
  return {
    accuracy: Math.max(0.22, Math.min(0.56, 0.38 + difference * 0.004)),
    // A rating-point gap has a stable effect on finishing odds. Equal teams
    // retain the previous 30% conversion baseline; every side can still score.
    conversion: Math.max(0.07, Math.min(0.62, 1 / (1 + Math.exp(-(Math.log(0.3 / 0.7) + difference * 0.035)))))
  };
}
function liveTacticalEffect(side, opponent) {
  // Use current, position-adjusted on-field ability, including red-card and
  // missing-goalkeeper penalties. Tactical intent never feeds back into ability.
  const ability = (side.attack + side.defense) / 2;
  const otherAbility = (opponent.attack + opponent.defense) / 2;
  const execution = Math.max(-1, Math.min(1,
    0.65 * (ability - otherAbility) / 20 + 0.35 * (ability - 75) / 20));
  const intensity = side.tactic.intensity;
  const commitment = Math.abs(intensity);
  // Extremes have a larger marginal sacrifice than marginal benefit. The
  // middle steps remain moderate, so neither extreme is a free upgrade.
  const benefit = commitment * (1 + 0.2 * commitment);
  const cost = commitment * (1 + 0.6 * commitment);
  if (intensity >= 0) {
    return { attack: 1 + benefit * (0.12 + 0.06 * execution),
      exposure: 1 + cost * (0.13 - 0.05 * execution) };
  }
  // Good teams also retain more of an outlet when defending. Every defensive
  // setting still trades away scoring opportunities to reduce chances conceded.
  return { attack: 1 - cost * (0.12 - 0.03 * execution),
    exposure: 1 - benefit * (0.10 + 0.03 * execution) };
}
function liveChances(match) {
  const home = liveStrength(match.sides.home), away = liveStrength(match.sides.away);
  const homeTactics = liveTacticalEffect(home, away), awayTactics = liveTacticalEffect(away, home);
  const possession = Math.max(0.22, Math.min(0.78, home.possession / (home.possession + away.possession)));
  // Cap the underlying rate first, so a large ability gap cannot erase the
  // attacking cost of defending. Leave bounded headroom for tactical pressure.
  const homeBaseShots = Math.min(0.42, 0.125 * home.attack / Math.max(20, away.defense) * possession / 0.5);
  const awayBaseShots = Math.min(0.42, 0.125 * away.attack / Math.max(20, home.defense) * (1 - possession) / 0.5);
  return { home, away, possession,
    homeShots: Math.min(0.55, homeBaseShots * homeTactics.attack * awayTactics.exposure),
    awayShots: Math.min(0.55, awayBaseShots * awayTactics.attack * homeTactics.exposure) };
}
function simulateLiveShot(match, sideKey, attack, defense) {
  const side = match.sides[sideKey], otherKey = sideKey === 'home' ? 'away' : 'home', other = match.sides[otherKey];
  const players = activePlayers(side).map(p=>matchPlayerAttributes(side,p)), opponents = activePlayers(other).map(p=>matchPlayerAttributes(other,p));
  if (!players.length || !opponents.length) return;
  side.shots++;
  // Choose the shooter before resolving the attempt. Finishing uses his current
  // shooting, rather than rolling a goal from the team's overall rating.
  const shooter=chooseLivePlayer(match,players,{GK:.015,DEF:1,MID:3,FWD:6},'shooting');
  const { accuracy, conversion } = liveShotQuality(shooter.shooting, defense);
  if (liveRandom(match) >= accuracy) return;
  side.shotsOnTarget++;
  if (liveRandom(match) >= conversion) return;
  const ownGoal = liveRandom(match) < 0.03;
  const scorer = ownGoal ? chooseLivePlayer(match, opponents, { GK: 0.5, DEF: 8, MID: 3, FWD: 1 }) : shooter;
  match.score[sideKey]++;
  const assistant = ownGoal ? null : chooseLivePlayer(match, players.filter(p => p.id !== scorer.id), { GK: 0.05, DEF: 1, MID: 4, FWD: 3 },'passing');
  liveEvent(match, 'goal', { side: sideKey, team: side.teamId, playerTeam: ownGoal ? other.teamId : side.teamId,
    player_id: scorer.id, player_name: scorer.name, isOwnGoal: ownGoal,
    assist_id: assistant?.id || null, assist_name: assistant?.name || null,
    score: { ...match.score } });
}
function liveAutoManager(match, sideKey) {
  if (match.userSide === sideKey) return;
  const side = match.sides[sideKey], otherKey = sideKey === 'home' ? 'away' : 'home';
  const emptyKeeper = side.slotCodes.findIndex((code,i) => code === 'GK' && !side.lineup[i]);
  if (emptyKeeper >= 0 && side.usedSubs < substitutionLimit(match)) {
    const keeper = side.bench.filter(p => positionFactor(p,'GK') === 1).sort((a,b) => matchPlayerRating(side,b,'GK')-matchPlayerRating(side,a,'GK'))[0];
    const out = side.lineup.map((p,i)=>({p,i})).filter(x=>x.p).sort((a,b)=>matchPlayerRating(side,a.p)-matchPlayerRating(side,b.p))[0];
    if (keeper && out) substituteMatchPlayer(match,sideKey,out.i,keeper.id,emptyKeeper,true,'goalkeeper-cover');
  }
  if (match.minute === 60 || match.minute === 75) {
    const next = match.score[sideKey] < match.score[otherKey] ? 'attack' : match.score[sideKey] > match.score[otherKey] ? 'defense' : 'balanced';
    if (next !== side.tactic) { side.tactic = next; liveEvent(match, 'tactic', { side: sideKey, team: side.teamId, tactic: next }); }
  }
  // Check options at these moments, rather than forcing a fixed number of swaps.
  const turns = { 46: 1, 55: 1, 65: 2, 75: 1, 85: 1, 100: 1, 110: 1 };
  for (let n = 0; n < (turns[match.minute] || 0); n++) {
    if (side.usedSubs >= substitutionLimit(match)) break;
    let best = null;
    side.bench.forEach(player => side.lineup.forEach((out, index) => {
      if (!out || side.slotCodes[index] === 'GK' || positionFactor(player, side.slotCodes[index]) !== 1) return;
      const gain = matchPlayerRating(side, player, side.slotCodes[index]) - matchPlayerRating(side, out);
      const protectBooking = (side.yellows[out.id] || 0) > 0 && gain >= -2 && match.score[sideKey] >= match.score[otherKey];
      if (gain <= 0 && !protectBooking) return;
      const value = gain + (protectBooking ? 3 : 0);
      if (!best || value > best.value) best = { index, id: player.id, value, reason: protectBooking ? 'protect-booking' : player.rating <= out.rating ? 'fresh-legs' : 'upgrade' };
    }));
    if (!best) break;
    substituteMatchPlayer(match, sideKey, best.index, best.id, best.index, true, best.reason);
  }
}
function finishMatchState(match, reason = null) {
  match.status = 'finished'; match.breakType = null;
  liveEvent(match, 'fulltime', { score: { ...match.score }, reason });
}
function beginLivePenalties(match) {
  const count = Math.min(activePlayers(match.sides.home).length, activePlayers(match.sides.away).length);
  function takers(side) { return activePlayers(side).map(p=>matchPlayerAttributes(side,p)).sort((a,b)=>b.shooting-a.shooting||a.id.localeCompare(b.id)).slice(0,count).map(compactMatchPlayer); }
  match.penalties = { home: 0, away: 0, log: [], winner: null, takers: { home: takers(match.sides.home), away: takers(match.sides.away) } };
  liveEvent(match, 'penalties-start');
}
function stepLivePenalty(match) {
  const p = match.penalties, index = p.log.length, sideKey = index % 2 === 0 ? 'home' : 'away';
  const round = Math.floor(index / 2), takers = p.takers[sideKey], player = takers[round % takers.length];
  const scored = liveRandom(match) < Math.max(0.45, Math.min(0.92, 0.75 + ((player.shooting??player.rating) - 75) * 0.006));
  if (scored) p[sideKey]++;
  p.log.push({ team: sideKey, player: player.name, player_id: player.id, scored, round: round + 1 });
  liveEvent(match, 'penalty', { side: sideKey, team: match.sides[sideKey].teamId, player_name: player.name, player_id: player.id, scored, round: round + 1 });
  const homeKicks = Math.ceil(p.log.length / 2), awayKicks = Math.floor(p.log.length / 2);
  if (homeKicks <= 5 && awayKicks <= 5) {
    if (p.home > p.away + 5 - awayKicks || p.away > p.home + 5 - homeKicks) p.winner = p.home > p.away ? 'home' : 'away';
  }
  if (homeKicks >= 5 && homeKicks === awayKicks && p.home !== p.away) p.winner = p.home > p.away ? 'home' : 'away';
  if (p.winner) finishMatchState(match);
}
function stepMatchState(match) {
  if (match.status !== 'playing') return false;
  if (match.phase === 'penalties') { stepLivePenalty(match); return true; }
  ensureMatchFitness(match);
  match.minute++;
  for (const side of Object.values(match.sides)) for (const p of activePlayers(side)) {
    const fitness = side.fitness[p.id];
    fitness.minutes++;
    fitness.stamina = Math.max(0, fitness.stamina - staminaLoss(p, p.slotPosition, match.minute));
  }
  ['home', 'away'].forEach(key => {
    liveAutoManager(match, key);
    const side = match.sides[key], players = activePlayers(side);
    if (!players.length) return;
    // Keep the same two seeded draws per team/minute as before. Draw the candidate
    // first, then use it only if the referee has a card to show.
    const candidateDraw = liveRandom(match), card = liveRandom(match);
    const straightRedRate = 0.00035, yellowRate = 0.018;
    if (card >= straightRedRate + yellowRate) return;
    const straightRed = card < straightRedRate;
    // Booked players play more cautiously. This lowers second-yellow dismissals
    // without lowering the overall yellow-card rate or disabling a second booking.
    const player = chooseLivePlayer(match, players, { GK: 0.1, DEF: 1.5, MID: 1.4, FWD: 1 }, 'rating',
      candidateDraw, p => !straightRed && side.yellows[p.id] ? 0.28 : 1);
    issueLiveCard(match, key, player.id, straightRed);
  });
  // Fewer than seven active players ends play; forfeits are kept separate from scored goals.
  const insufficient = ['home', 'away'].find(key => activePlayers(match.sides[key]).length < 7);
  if (insufficient) { match.forfeitWinner = insufficient === 'home' ? 'away' : 'home'; finishMatchState(match, 'insufficient-players'); return true; }
  const chances = liveChances(match);
  match.sides.home.possessionTotal += chances.possession;
  match.sides.away.possessionTotal += 1 - chances.possession;
  if (liveRandom(match) < chances.homeShots) simulateLiveShot(match, 'home', chances.home.attack, chances.away.defense);
  if (liveRandom(match) < chances.awayShots) simulateLiveShot(match, 'away', chances.away.attack, chances.home.defense);
  if (match.minute === 45 || match.minute === 105) {
    match.status = 'break'; match.breakType = match.minute === 45 ? 'halftime' : 'extra-halftime'; liveEvent(match, 'halftime');
  } else if (match.minute === 90) {
    match.regularScore = { ...match.score };
    if (match.knockout && match.score.home === match.score.away) {
      match.extraTimeStarted = true; match.status = 'break'; match.breakType = 'extra'; liveEvent(match, 'extra-break');
    } else finishMatchState(match);
  } else if (match.minute === 120) {
    if (match.score.home === match.score.away) { match.status = 'break'; match.breakType = 'penalties'; liveEvent(match, 'penalties-break'); }
    else finishMatchState(match);
  }
  return true;
}
function liveMatchStats(match) {
  const total = match.sides.home.possessionTotal + match.sides.away.possessionTotal;
  const possession = total ? Math.round(match.sides.home.possessionTotal / total * 100) : 50;
  return { home: { possession, shots: match.sides.home.shots, shotsOnTarget: match.sides.home.shotsOnTarget },
    away: { possession: 100 - possession, shots: match.sides.away.shots, shotsOnTarget: match.sides.away.shotsOnTarget } };
}
function matchStateResult(match) {
  if (match.status !== 'finished') throw new Error('比赛尚未结束');
  const regular = match.regularScore || match.score;
  const scorers = match.events.filter(e => e.type === 'goal').map(e => ({ ...e }));
  const result = { id: match.id, home: match.home, away: match.away, homeScore: regular.home, awayScore: regular.away,
    simulated: true, minute: match.minute, scorers, events: cloneMatchValue(match.events), stats: liveMatchStats(match),
    substitutions: { home: cloneMatchValue(match.sides.home.substitutions), away: cloneMatchValue(match.sides.away.substitutions) } };
  ensureMatchFitness(match);
  // Keep this compact: the result is persisted for all 104 fixtures.
  const reports = Object.fromEntries(['home','away'].map(key => [key, match.sides[key].squad
    .filter(p => match.sides[key].fitness[p.id]?.minutes > 0)
    .map(p => ({ id:p.id, name:p.name, ...matchPlayerStats(match,key,p) }))]));
  result.playerRatings = Object.fromEntries(Object.entries(reports).map(([key,players]) =>
    [key,players.map(p => [p.id,p.minutes,Math.round(p.rating*10)])]));
  if (match.userSide) {
    const side = match.sides[match.userSide];
    const played = reports[match.userSide];
    result.playerReport = { teamId: side.teamId, slots: side.lineup.map(p => p?.id || null), slotCodes: [...side.slotCodes],
      players: [...played,...activePlayers(side).filter(p=>!played.some(a=>a.id===p.id))
        .map(p => ({ id:p.id,name:p.name,...matchPlayerStats(match,match.userSide,p) }))] };
  }
  if (match.extraTimeStarted) result.extraTime = { home: match.score.home - regular.home, away: match.score.away - regular.away };
  if (match.penalties?.winner) result.penalties = { home: match.penalties.home, away: match.penalties.away, winner: match.penalties.winner, log: cloneMatchValue(match.penalties.log) };
  if (match.forfeitWinner) result.forfeitWinner = match.forfeitWinner;
  return result;
}
function runMatchToEnd(match) {
  let guard = 0;
  while (match.status !== 'finished') {
    if (++guard > 10000) throw new Error('比赛无法结束');
    if (match.status !== 'playing') resumeMatchState(match);
    stepMatchState(match);
  }
  return matchStateResult(match);
}
