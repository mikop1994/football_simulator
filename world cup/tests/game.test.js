const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const elements=new Map(),storage=new Map();
function element(id){
  if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},disabled:false,
    scrollTop:0,scrollHeight:500,clientHeight:500,open:false,classList:{add(){},remove(){},toggle(){}},
    appendChild(){},scrollIntoView(){},setAttribute(){},querySelector(){return element(Symbol())},showModal(){this.open=true},close(){this.open=false}});
  return elements.get(id);
}
const ctx=vm.createContext({assert,console,setTimeout(){},setInterval(){return 1},clearInterval(){},
  window:{scrollTo(){},addEventListener(){}},document:{addEventListener(){},getElementById:element,querySelector:element,querySelectorAll(){return []},createElement(){return element(Symbol())}},
  localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)},removeItem(k){storage.delete(k)}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','draft','app','tournament','match-view','persistence']){
  vm.runInContext(fs.readFileSync(path.join(root,`js/${file}.js`),'utf8'),ctx,{filename:file});
}
vm.runInContext(`
const all=TEAMS_DATA.flatMap(t=>t.players);
assert.equal(TEAMS_DATA.length,48);assert.equal(all.length,1248);assert.equal(new Set(all.map(p=>p.id)).size,1248);
TEAMS_DATA.forEach(t=>{assert.equal(t.players.length,26);t.players.forEach(p=>p.positions.forEach(pos=>assert(POSITION_LABELS[pos])))});
const example={id:'test',name:'Test',position:'MID',positions:['CM','CAM'],rating:87,pace:81,shooting:79,passing:88,dribbling:85,defending:66,physical:75};
const bad=assignToPosition(example,'GK');
ABILITY_ATTRIBUTES.forEach(a=>assert.equal(bad[a],example[a]*(a==='physical'?1:0.4)));
assert.equal(assignToPosition(bad,'CAM').rating,87);assert.equal(assignToPosition(bad,'GK').rating,87*0.4);
assert.equal(assignToPosition(bad,'CDM').rating,87*0.9);assert.equal(assignToPosition(bad,'CB').rating,87*0.7);
const lineups=TEAMS_DATA.map(t=>generateAILineup(t));
function fixture(seed=1,userSide='home',knockout=false){
  return createMatchState('MEX','RSA',lineups[0],lineups[1],generateAIBench(TEAMS_DATA[0],lineups[0]),generateAIBench(TEAMS_DATA[1],lineups[1]),{seed,userSide,knockout,id:'test'});
}
function advance(m,minute){
  while(m.minute<minute&&m.status!=='finished'){
    if(m.status!=='playing')resumeMatchState(m);stepMatchState(m);
  }
}
console.log('PASS: 48 squads, 1248 unique players and exact 100% / 90% / 70% / 40% ability adaptation');

let m=fixture();const before=JSON.stringify(m);assert.equal(stepMatchState(m),false);assert.equal(JSON.stringify(m),before);
assert(changeMatchTactic(m,'home','attack'));resumeMatchState(m);assert.equal(changeMatchTactic(m,'home','defense'),false);
advance(m,23);pauseMatchState(m);const paused=JSON.stringify(m);stepMatchState(m);assert.equal(JSON.stringify(m),paused);
const goalsAtPause=JSON.stringify(m.score);assert(changeMatchTactic(m,'home','all-defense'));assert.equal(JSON.stringify(m.score),goalsAtPause);
const attacking=fixture(22),defending=cloneMatchValue(attacking);
attacking.sides.home.tactic='all-attack';defending.sides.home.tactic='all-defense';
assert(liveChances(attacking).homeShots>liveChances(defending).homeShots);
assert(liveChances(attacking).awayShots>liveChances(defending).awayShots);
const saved=cloneMatchValue(m);runMatchToEnd(m);runMatchToEnd(saved);assert.deepEqual(m,saved);
console.log('PASS: no progress while paused; tactics change future attack/defense; RNG survives exact save/restore');

m=fixture(3);let side=m.sides.home;
const first=side.lineup[1].id,inId=side.bench[0].id;
assert(substituteMatchPlayer(m,'home',1,inId).ok);assert.equal(side.usedSubs,0);
assert(substituteMatchPlayer(m,'home',1,first).ok);assert.equal(side.usedSubs,0);
resumeMatchState(m);advance(m,20);pauseMatchState(m);
for(let i=0;i<5;i++)assert(substituteMatchPlayer(m,'home',1,side.bench[0].id).ok);
assert.equal(side.usedSubs,5);assert.equal(side.substitutions[0].minute,20);
assert(!substituteMatchPlayer(m,'home',1,side.bench[0].id).ok);
assert(!substituteMatchPlayer(m,'home',1,first).ok);
m.knockout=true;m.minute=89;m.rngState=1;m.score={home:0,away:0};m.status='playing';
stepMatchState(m);assert.equal(m.status,'break');assert.equal(m.breakType,'extra');assert.equal(substitutionLimit(m),6);
assert(substituteMatchPlayer(m,'home',1,side.bench[0].id).ok);assert.equal(side.usedSubs,6);
assert(!substituteMatchPlayer(m,'home',1,side.bench[0].id).ok);
const noAutomatic=fixture(4);advance(noAutomatic,80);assert.equal(noAutomatic.sides.home.usedSubs,0);
console.log('PASS: reversible pre-match changes, manual substitutions at minute 20, five-person limit, sixth only in extra time, no automatic user substitutions');

m=fixture(11);resumeMatchState(m);pauseMatchState(m);side=m.sides.home;
const yellowPlayer=side.lineup[2];issueLiveCard(m,'home',yellowPlayer.id);assert.equal(activePlayers(side).length,11);
issueLiveCard(m,'home',yellowPlayer.id);assert.equal(activePlayers(side).length,10);assert(side.sentOff.includes(yellowPlayer.id));
assert(!substituteMatchPlayer(m,'home',2,side.bench[0].id).ok);
const keeperIndex=side.slotCodes.findIndex(c=>c==='GK'),keeper=side.lineup[keeperIndex];
issueLiveCard(m,'home',keeper.id,true);assert.equal(activePlayers(side).length,9);
const benchKeeper=side.bench.find(p=>p.positions.includes('GK'));
const otherIndex=side.lineup.findIndex(Boolean);
assert(substituteMatchPlayer(m,'home',otherIndex,benchKeeper.id,keeperIndex).ok);
assert.equal(activePlayers(side).length,9);assert.equal(side.lineup[keeperIndex].position,'GK');
assert.equal(side.lineup[otherIndex],null);assert.equal(new Set(activePlayers(side).map(p=>p.id)).size,9);
const beforeRed=liveChances(fixture(7));const reduced=fixture(7);issueLiveCard(reduced,'home',reduced.sides.home.lineup[2].id,true);
assert(liveChances(reduced).homeShots<beforeRed.homeShots);assert(liveChances(reduced).awayShots>beforeRed.awayShots);
console.log('PASS: two yellows send off, red reduces team strength, dismissed players cannot be replaced, goalkeeper cover preserves reduced headcount');

let goals=0,cards=0,extra=0,shootouts=0;
for(let i=0;i<10000;i++){
  const a=i%48,b=(i*7+1)%48;
  const state=createMatchState(TEAMS_DATA[a].id,TEAMS_DATA[b].id,lineups[a],lineups[b],generateAIBench(TEAMS_DATA[a],lineups[a]),generateAIBench(TEAMS_DATA[b],lineups[b]),{seed:i+1,knockout:i%2===0,userSide:i%3===0?'home':null,id:'trial-'+i});
  const original={home:new Set(lineups[a].map(p=>p.id)),away:new Set(lineups[b].map(p=>p.id))};
  const result=runMatchToEnd(state),active={home:new Set(original.home),away:new Set(original.away)};
  const yellows={home:new Set(),away:new Set()};let scoreAtEvent={home:0,away:0};
  assert.equal(result.scorers.length,koFinalScore(result,'home')+koFinalScore(result,'away'));
  assert.equal(result.scorers.filter(s=>s.team===state.home).length,koFinalScore(result,'home'));
  assert.equal(result.stats.home.possession+result.stats.away.possession,100);
  for(const e of state.events){
    if(e.type==='substitution'){
      assert(active[e.side].has(e.outId));
      const sub=state.sides[e.side].substitutions.find(s=>s.in.id===e.player_id&&s.out.id===e.outId);
      if(state.userSide!==e.side){
        assert(['upgrade','fresh-legs','protect-booking','goalkeeper-cover'].includes(e.reason));
        if(['upgrade','fresh-legs'].includes(e.reason))assert(sub.in.matchRating>sub.out.matchRating);
        if(e.reason==='protect-booking'){
          assert(yellows[e.side].has(e.outId));assert(sub.in.matchRating>=sub.out.matchRating-2);
          assert(scoreAtEvent[e.side]>=scoreAtEvent[e.side==='home'?'away':'home']);
        }
      }
      active[e.side].delete(e.outId);assert(!active[e.side].has(e.player_id));active[e.side].add(e.player_id);
    }
    if(e.type==='red'){assert(active[e.side].has(e.player_id));active[e.side].delete(e.player_id);cards++;}
    if(e.type==='yellow'){cards++;yellows[e.side].add(e.player_id);}
    if(e.type==='goal'){
      const author=e.playerTeam===state.home?'home':'away';assert(active[author].has(e.player_id));
      assert.equal(e.team===e.playerTeam,!e.isOwnGoal);
      assert(e.phase==='extra'?e.minute>=91&&e.minute<=120:e.minute>=1&&e.minute<=90);goals++;scoreAtEvent[e.side]++;
    }
  }
  for(const key of ['home','away']){
    assert(state.sides[key].usedSubs<=substitutionLimit(state));
    assert(result.stats[key].shots>=result.stats[key].shotsOnTarget);
    assert(result.stats[key].shotsOnTarget>=(result.scorers.filter(s=>s.side===key).length));
  }
  if(result.extraTime)extra++;
  if(result.penalties){shootouts++;assert.notEqual(result.penalties.home,result.penalties.away);assert.equal(result.penalties.winner,result.penalties.home>result.penalties.away?'home':'away');}
}
assert(goals>0&&cards>0&&extra>0&&shootouts>0);
console.log('PASS: 10000 live matches: event/score/stat consistency, eligible scorers, cards, extra time and '+shootouts+' shootouts');

function setup(team='MEX'){
  resetGame();Game.hasStarted=true;Game.selectedTeam=team;Game.selectedFormation='4-3-3';
  Game.lineup=generateAILineup(teamById(team),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);
  Game.bench=generateAIBench(teamById(team),Game.lineup);startTournament();
}
setup();simulateGroupMatch('MEX','KOR');assert.equal(Game.matchHistory.length,0);
startRoundQueue(true);assert(Game.matchReport);assert.equal(Game.matchQueue.items.length,23);
for(let i=1;i<23;i++){const count=Game.matchHistory.length;continueMatchQueue();assert.equal(Game.matchHistory.length,count+1);}
continueMatchQueue();assert.equal(Game.matchHistory.length,23);assert.equal(Game.groupRound,1);
assert(Game.matchHistory.every(m=>m.home!=='MEX'&&m.away!=='MEX'));assert.equal(Game.stats.goals,0);
simulateGroupMatch('MEX','RSA');assert.equal(Game.liveMatch.status,'prematch');assert.equal(Game.matchHistory.length,23);
runMatchToEnd(Game.liveMatch);commitFinishedMatch(Game.liveMatch);commitFinishedMatch(Game.liveMatch);
assert.equal(Game.matchHistory.length,24);assert.equal(Game.groupRound,2);
setup();startRoundQueue(false);assert.equal(Game.liveMatch.status,'prematch');assert.equal(Game.matchQueue.items.length,24);
continueMatchQueue();assert.equal(Game.matchQueue.index,0);assert.equal(Game.matchHistory.length,0);
runMatchToEnd(Game.liveMatch);commitFinishedMatch(Game.liveMatch);continueMatchQueue();assert.equal(Game.matchQueue.index,1);assert.equal(Game.matchHistory.length,2);
saveGame();const queueIndex=Game.matchQueue.index,historyLength=Game.matchHistory.length;assert(loadStoredGame());
assert.equal(Game.matchQueue.index,queueIndex);assert.equal(Game.matchHistory.length,historyLength);
console.log('PASS: round locking, all/other-only one-match-per-click queues, no skipped user fixture, idempotent results and queue restore');

let maximumBytes=0;
for(const teamId of ['MEX','ESP','CUR']){
  setup(teamId);
  for(let round=1;round<=3;round++)for(const g of GROUP_MATCHES.filter(m=>m.round===round)){
    const state=createFixtureMatch(groupDescriptor(g));runMatchToEnd(state);commitFinishedMatch(state);
  }
  assert(Game.groupStageCompleted);assert.equal(Game.matchHistory.length,72);assert.equal(getKnockoutQualifiers().length,32);
  proceedToKnockout();
  while(!Game.knockoutComplete){
    const fixtures=currentRoundFixtures().filter(d=>!playedFixture(d));
    for(const d of fixtures){const state=createFixtureMatch(d);runMatchToEnd(state);commitFinishedMatch(state);}
  }
  assert.equal(Game.matchHistory.length,104);assert.equal(new Set(Game.matchHistory.map(m=>m.id)).size,104);
  assert(Game.knockoutBracket.champion);assert.equal(Game.knockoutBracket.rounds[4].matches.length,1);
  recomputeUserStats();const own=Game.matchHistory.filter(m=>m.home===teamId||m.away===teamId);
  assert.equal(Game.stats.wins+Game.stats.draws+Game.stats.losses,own.length);
  assert.equal(Game.stats.goals,own.reduce((n,m)=>n+koFinalScore(m,m.home===teamId?'home':'away'),0));
  // Group rankings must exclude knockout fixtures even after the final.
  assert(computeGroupStandings(teamById(teamId).group).every(s=>s.played===3));
  saveGame();const raw=localStorage.getItem(SAVE_KEY);maximumBytes=Math.max(maximumBytes,raw.length*2);
  assert(raw.length*2<4.5*1024*1024);assert(loadStoredGame());assert.equal(Game.matchHistory.length,104);
}
console.log('PASS: three complete 104-match tournaments, fixed bracket/third place and group-only standings; largest save '+Math.round(maximumBytes/1024)+' KiB');

setup();const descriptor=groupDescriptor(GROUP_MATCHES[0]);Game.liveMatch=createFixtureMatch(descriptor);Game.state='screen-match';Game.resumeScreen='screen-match';
resumeMatchState(Game.liveMatch);advance(Game.liveMatch,32);saveGame();
const minute=Game.liveMatch.minute,rng=Game.liveMatch.rngState,events=Game.liveMatch.events.length;
assert(loadStoredGame());assert.equal(Game.liveMatch.status,'paused');assert.equal(Game.liveMatch.minute,minute);assert.equal(Game.liveMatch.rngState,rng);assert.equal(Game.liveMatch.events.length,events);
const originalGame=JSON.stringify(Game);localStorage.setItem(SAVE_KEY,'{broken');assert.equal(loadStoredGame(),false);assert.equal(JSON.stringify(Game),originalGame);
console.log('PASS: mid-match restore pauses at the same minute/RNG/events; invalid save fails without overwriting current state');
`,ctx,{timeout:180000});
