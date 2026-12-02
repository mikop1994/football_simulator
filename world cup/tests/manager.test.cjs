const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const storage = new Map();
const ctx = vm.createContext({ assert, console, document: { addEventListener(){}, getElementById(){return null;} },
  localStorage: { getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v) } });
for (const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','draft','app','tournament','persistence'])
  vm.runInContext(fs.readFileSync(path.join(root, 'js', file+'.js'), 'utf8'), ctx, {filename:file});
vm.runInContext(`
function fixture(seed=400) {
  const a=teamById('MEX'), b=teamById('RSA'), home=generateAILineup(a,'4-3-3'), away=generateAILineup(b,'4-3-3');
  return createMatchState(a.id,b.id,home,away,generateAIBench(a,home),generateAIBench(b,away),{seed,userSide:'home',id:'manager',descriptor:{kind:'group',round:1}});
}
let m=fixture(), side=m.sides.home, p=side.lineup[5];
const reference={physical:75};
const firstHalf=Array.from({length:45},(_,i)=>staminaLoss(reference,'CM',i+1)).reduce((a,b)=>a+b,0);
const secondHalf=Array.from({length:45},(_,i)=>staminaLoss(reference,'CM',i+46)).reduce((a,b)=>a+b,0);
assert(firstHalf>=11&&firstHalf<=15,'first-half fatigue is noticeable but moderate');
assert(secondHalf>=27&&secondHalf<=36&&secondHalf>firstHalf*2,'second half remains faster');
assert(100-firstHalf-secondHalf>=50&&100-firstHalf-secondHalf<=60,'full-match reference fitness stays in the intended range');
assert(staminaLoss(p,'CM',46)>staminaLoss(p,'CM',45)*2);
assert(staminaLoss({...p,baseAttributes:{physical:90}},'CM',60)<staminaLoss({...p,baseAttributes:{physical:50}},'CM',60));
assert.equal(staminaLoss(assignToPosition(p,'GK'),'CM',50),staminaLoss(p,'CM',50));
const bench=side.bench[0], benchBefore=JSON.stringify(side.fitness[bench.id]);
resumeMatchState(m);while(m.minute<45)stepMatchState(m);
assert.equal(JSON.stringify(side.fitness[bench.id]),benchBefore);
const halfFitness=cloneMatchValue(side.fitness);resumeMatchState(m);pauseMatchState(m);
assert.deepEqual(side.fitness,halfFitness);
side.fitness[p.id].stamina=40;
const raw=p.rating, tired=matchPlayerRating(side,p);
assert(tired<raw);assert.equal(p.rating,raw);
const fresh={...p,id:'fresh',baseAttributes:{...p.baseAttributes,rating:p.baseAttributes.rating-5}};
assert(matchPlayerRating(side,fresh)>tired);
assert(substituteMatchPlayer(m,'home',5,bench.id).ok);
assert.equal(side.fitness[bench.id].stamina,100);
const formerMinutes=side.fitness[p.id].minutes;resumeMatchState(m);stepMatchState(m);pauseMatchState(m);
assert.equal(side.fitness[p.id].minutes,formerMinutes);
const restored=cloneMatchValue(m);runMatchToEnd(m);runMatchToEnd(restored);assert.deepEqual(m,restored);
assert(side.fitness[bench.id].stamina<100);
console.log('PASS: half/physical/position fatigue, real ability loss, fresh substitutes, pause/bench/restore');

m=fixture();side=m.sides.home;resumeMatchState(m);pauseMatchState(m);
issueLiveCard(m,'home',side.lineup[2].id,true);
const ids=activePlayers(side).map(p=>p.id).sort(), fitness=JSON.stringify(side.fitness), rng=m.rngState;
for(const f of FORMATIONS){
  const before=cloneMatchValue(m);
  const originalOrder=side.lineup.map(p=>p?.id||null);
  assert(changeMatchFormation(m,'home',f.id).ok);
  assert.deepEqual(side.lineup.map(p=>p?.id||null),originalOrder,'formation selection must not automatically reorder players');
  assert.deepEqual(activePlayers(side).map(p=>p.id).sort(),ids);
  assert.equal(activePlayers(side).length,10);assert.equal(side.usedSubs,0);
  assert.equal(JSON.stringify(side.fitness),fitness);assert.equal(m.rngState,rng);assert.equal(m.minute,0);
  side.lineup.forEach((p,i)=>{if(p){assert.equal(p.slotPosition,side.slotCodes[i]);assert.equal(p.rating,effectiveRating(p,p.slotPosition));}});
}
const manualIds=side.lineup.map(p=>p?.id||null),originalIds=[...manualIds];
[manualIds[1],manualIds[9]]=[manualIds[9],manualIds[1]];
assert(changeMatchFormation(m,'home',side.formationId,manualIds).ok);
assert.deepEqual(side.lineup.map(p=>p?.id||null),manualIds);
const invalid=[...manualIds];invalid[1]=invalid[9];const unchanged=JSON.stringify(m);
assert(!changeMatchFormation(m,'home','4-3-3',invalid).ok);assert.equal(JSON.stringify(m),unchanged);
const excluded=[...manualIds];excluded[1]=side.bench[0].id;
assert(!changeMatchFormation(m,'home','4-3-3',excluded).ok);assert.equal(JSON.stringify(m),unchanged);
assert(changeMatchFormation(m,'home',side.formationId,originalIds).ok);
resumeMatchState(m);const playing=JSON.stringify(m);assert(!changeMatchFormation(m,'home','4-4-2').ok);assert.equal(JSON.stringify(m),playing);
console.log('PASS: all ten formations preserve reduced headcount, raw ability, fitness, clock, RNG and subs');

m=fixture();side=m.sides.home;
const scorer=side.lineup[9], assist=side.lineup[5];
liveEvent(m,'goal',{side:'home',team:m.home,player_id:scorer.id,assist_id:assist.id});
assert.equal(matchPlayerStats(m,'home',scorer).rating,7);
assert.equal(matchPlayerStats(m,'home',assist).rating,6.6);
issueLiveCard(m,'home',assist.id);issueLiveCard(m,'home',assist.id);
const stats=matchPlayerStats(m,'home',assist);assert.equal(stats.yellows,2);assert(stats.red);assert.equal(stats.assists,1);
for(let seed=1;seed<60;seed++){
  const trial=fixture(seed);runMatchToEnd(trial);
  for(const e of trial.events.filter(e=>e.type==='goal')){
    if(e.isOwnGoal)assert.equal(e.assist_id,null);
    else { assert(e.assist_id);assert.notEqual(e.player_id,e.assist_id);assert(trial.sides[e.side].squad.some(p=>p.id===e.assist_id)); }
  }
}
console.log('PASS: simple performance score, assists and both card types');

Object.assign(Game,createInitialGame());Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);Game.hasStarted=true;
const banned=Game.lineup[2].id;
const pending=fixture();
const event=(type,id=banned)=>({type,team:'MEX',player_id:id});
const result=(id,home,away,events=[])=>({id,home,away,events});
Game.matchHistory=[result('one','MEX','RSA',[event('red')])];rebuildDiscipline();
assert(!isPlayerAvailable('MEX',banned));
assert(pending.sides.home.lineup.some(p=>p.id===banned));
assert(repairPrematchAvailability(pending).ok);
assert(![...pending.sides.home.lineup,...pending.sides.home.bench].some(p=>p.id===banned));
const discipline=JSON.stringify(Game.discipline);rebuildDiscipline();assert.equal(JSON.stringify(Game.discipline),discipline);
Game.matchHistory.push(result('other','USA','ENG'));rebuildDiscipline();assert(!isPlayerAvailable('MEX',banned));
assert(!generateAILineup(teamById('MEX')).some(p=>p.id===banned));
const next=createFixtureMatch({kind:'group',round:2,home:'MEX',away:'KOR'});
assert(![...next.sides.home.lineup,...next.sides.home.bench].some(p=>p.id===banned));
assert.equal(Game.lineup[2].id,banned);
Game.matchHistory.push(result('served','KOR','MEX'));rebuildDiscipline();assert(isPlayerAvailable('MEX',banned));
Game.matchHistory.push(result('y1','MEX','RSA',[event('yellow'),event('yellow')]));rebuildDiscipline();
assert(isPlayerAvailable('MEX',banned));assert.equal(Game.discipline.MEX[banned].yellows,2);
Game.matchHistory.push(result('y2','MEX','KOR',[event('yellow')]));rebuildDiscipline();
assert(!isPlayerAvailable('MEX',banned));assert.equal(Game.discipline.MEX[banned].yellows,0);
Game.matchHistory.push(result('s2','MEX','RSA'));rebuildDiscipline();assert(isPlayerAvailable('MEX',banned));
Game.matchHistory.push(result('second-yellow','MEX','KOR',[event('yellow'),event('yellow'),event('red')]));rebuildDiscipline();
assert(!isPlayerAvailable('MEX',banned));assert.equal(Game.discipline.MEX[banned].ban,1);
Game.matchHistory.push(result('s3','MEX','RSA'));rebuildDiscipline();assert(isPlayerAvailable('MEX',banned));
console.log('PASS: red and every-third-yellow bans, correct team serving, AI/user filtering and idempotence');

Game.matchHistory=[];rebuildDiscipline();m=fixture();resumeMatchState(m);for(let i=0;i<31;i++)stepMatchState(m);pauseMatchState(m);
changeMatchFormation(m,'home','5-4-1');Game.liveMatch=m;Game.resumeScreen='screen-match';
saveGame();const snapshot=cloneMatchValue(Game.liveMatch);assert(loadStoredGame());assert.deepEqual(Game.liveMatch,snapshot);
const legacy=cloneMatchValue(m);Object.values(legacy.sides).forEach(s=>{delete s.fitness;delete s.squad;delete s.formationId;});
ensureMatchFitness(legacy);const first=JSON.stringify(legacy);ensureMatchFitness(legacy);assert.equal(JSON.stringify(legacy),first);
assert(activePlayers(legacy.sides.home).some(p=>legacy.sides.home.fitness[p.id].stamina<100));
console.log('PASS: save/load preserves formation and fatigue; old saves migrate once');
`, ctx, {timeout:30000});
