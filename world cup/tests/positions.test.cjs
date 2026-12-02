const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','app','tournament','persistence']){
  vm.runInContext(fs.readFileSync(path.join(root,`js/${file}.js`),'utf8'),ctx,{filename:file});
}
vm.runInContext(`
const expected={
 '4-4-2':{GK:1,RB:1,CB:2,LB:1,RM:1,CM:2,LM:1,ST:2},
 '4-3-3':{GK:1,RB:1,CB:2,LB:1,CM:3,RW:1,ST:1,LW:1},
 '4-2-3-1':{GK:1,RB:1,CB:2,LB:1,CDM:2,RM:1,CAM:1,LM:1,ST:1},
 '3-5-2':{GK:1,CB:3,RWB:1,LWB:1,CM:3,ST:2},
 '3-4-3':{GK:1,CB:3,RM:1,LM:1,CM:2,RW:1,LW:1,ST:1},
 '5-3-2':{GK:1,CB:3,RWB:1,LWB:1,CM:3,ST:2},
 '4-1-4-1':{GK:1,RB:1,CB:2,LB:1,CDM:1,CM:2,RM:1,LM:1,ST:1},
 '4-3-1-2':{GK:1,RB:1,CB:2,LB:1,CM:3,CAM:1,ST:2},
 '4-3-2-1':{GK:1,RB:1,CB:2,LB:1,CM:3,CAM:2,ST:1},
 '5-4-1':{GK:1,CB:3,RWB:1,LWB:1,RM:1,LM:1,CM:2,ST:1}
};
assert.equal(FORMATIONS.length,10);
for(const f of FORMATIONS){
  const counts={};
  assert.equal(f.positions.length,11);assert(f.description);
  assert.equal(new Set(f.positions.map(p=>p.x+','+p.y)).size,11);
  for(const p of f.positions){
    counts[p.code]=(counts[p.code]||0)+1;
    assert.equal(p.role,POSITION_ROLES[p.code]);
    assert(p.x>0&&p.x<100&&p.y>0&&p.y<100);
  }
  assert.deepEqual(counts,expected[f.id],f.id);
  for(const team of TEAMS_DATA){
    const lineup=generateAILineup(team,f.id);
    assert.equal(new Set(lineup.map(p=>p.id)).size,11);
    lineup.forEach((p,i)=>assert.equal(p.slotPosition,f.positions[i].code));
    assert.equal(lineup[0].adaptation,1,'AI keeps a natural goalkeeper');
    assert.equal(generateAIBench(team,lineup).length,15);
  }
}
const wide=FORMATIONS.find(f=>f.id==='4-2-3-1').positions;
assert.equal(wide[7].code,'RM');assert.equal(wide[9].code,'LM');
assert(wide[7].x-wide[9].x>=50,'wide attacking midfielders remain on the flanks');
console.log('PASS: 10 authentic formation variants, consistent slot roles and 480 unique recommended lineups');

const attributes={rating:87,pace:81,shooting:79,passing:88,dribbling:85,defending:66,physical:75};
for(const natural of Object.keys(POSITION_ROLES)){
  const p={id:'matrix',name:'matrix',positions:[natural],position:POSITION_ROLES[natural],...attributes};
  for(const target of Object.keys(POSITION_ROLES)){
    const factor=natural===target?1:natural==='GK'||target==='GK'?.4:POSITION_ROLES[natural]===POSITION_ROLES[target]?.9:.7;
    const assigned=assignToPosition(p,target);
    assert.equal(positionFactor(p,target),factor,natural+' -> '+target);
    for(const key of ABILITY_ATTRIBUTES)assert.equal(assigned[key],attributes[key]*(key==='physical'?1:factor));
    assert.equal(assignToPosition(assigned,natural).rating,attributes.rating,'natural role restores base ability');
    assert.equal(assignToPosition(assigned,target).rating,assigned.rating,'no repeated discount');
  }
}
const hybrid={...attributes,position:'MID',positions:['CM','ST']};
assert.equal(positionFactor(hybrid,'CAM'),.9);assert.equal(positionFactor(hybrid,'RW'),.9);
assert.equal(positionFactor(assignToPosition(hybrid,'CB'),'RB'),.7,'an assigned slot never becomes a natural role');
assert.equal(positionFactor(hybrid,'GK'),.4);
assert.equal(positionFactor({...hybrid,positions:['GK','ST']},'ST'),.4,'goalkeeper crossover always uses 40%');
for(const team of TEAMS_DATA)for(const player of team.players){
  for(const role of ['GK','DEF','MID','FWD'])assert.equal(canPlayRole(player,role),player.positions.some(p=>POSITION_ROLES[p]===role));
}
for(const [id,code] of [['GER_06','RB'],['AUT_08','CDM'],['ENG_05','CDM'],['ENG_15','LB'],['ENG_24','CM'],['CRO_09','ST'],['USA_08','RWB'],['MAR_03','LB']]){
  const p=TEAMS_DATA.flatMap(t=>t.players).find(p=>p.id===id);
  assert.equal(positionFactor(p,code),1,id+' reality-reviewed position');
  assert(canPlayRole(p,POSITION_ROLES[code]),id+' must appear in every natural-role filter');
}
for(const t of TEAMS_DATA)for(const p of t.players){
  if(p.positions.includes('LW'))assert(p.positions.includes('LM'));
  if(p.positions.includes('RW'))assert(p.positions.includes('RM'));
}
for(const id of ['ENG_07','EGY_10','ESP_19']){
  const p=TEAMS_DATA.flatMap(t=>t.players).find(p=>p.id===id);
  assert.equal(positionFactor(p,'RM'),1,'FC26 right wingers fit wide 4-2-3-1 without loss');
}
console.log('PASS: full position matrix applies 100/90/70/40% to all attributes; natural multi-role positions survive reassignment');

const team=teamById('ENG'),f=FORMATIONS.find(f=>f.id==='4-2-3-1');
const oldLineup=generateAILineup(team,f.id);
const winger=team.players.find(p=>p.id==='ENG_07');
const used=oldLineup.findIndex(p=>p.id===winger.id);
if(used>=0)[oldLineup[used],oldLineup[7]]=[oldLineup[7],oldLineup[used]];
else oldLineup[7]=assignToPosition(winger,'RM');
oldLineup[7]=assignToPosition(winger,'CAM');
oldLineup[7].adaptation=.6;
for(const key of ABILITY_ATTRIBUTES)oldLineup[7][key]=oldLineup[7].baseAttributes[key]*.6;
const away=teamById('SCO'),awayLineup=generateAILineup(away);
const live=createMatchState('ENG','SCO',oldLineup,awayLineup,generateAIBench(team,oldLineup),generateAIBench(away,awayLineup),{seed:919,userSide:'home'});
live.sides.home.slotCodes=f.positions.map(p=>p.code);live.sides.home.slotCodes[7]='CAM';live.sides.home.slotCodes[9]='CAM';
live.minute=27;live.status='paused';live.score={home:2,away:1};
issueLiveCard(live,'home',live.sides.home.lineup[2].id,true);
const before={rng:live.rngState,events:JSON.stringify(live.events),score:JSON.stringify(live.score)};
const legacy={positionRulesVersion:2,selectedTeam:'ENG',selectedFormation:f.id,draftFormation:f.id,lineup:oldLineup,draftSlots:cloneMatchValue(oldLineup),draftUndo:cloneMatchValue(oldLineup),bench:generateAIBench(team,oldLineup),liveMatch:live,matchHistory:[{id:'past',homeScore:3,awayScore:2}]};
migratePositionRules(legacy);
assert.equal(legacy.lineup[7].slotPosition,'RM');assert.equal(legacy.lineup[7].rating,winger.rating);
assert.equal(live.sides.home.slotCodes[7],'RM');assert.equal(live.sides.home.slotCodes[9],'LM');
assert.equal(live.sides.home.lineup[7].adaptation,1);assert.equal(live.sides.home.lineup[2],null);
assert.equal(live.minute,27);assert.equal(live.rngState,before.rng);
assert.equal(JSON.stringify(live.events),before.events);assert.equal(JSON.stringify(live.score),before.score);
const once=JSON.stringify(legacy);migratePositionRules(legacy);assert.equal(JSON.stringify(legacy),once);
assert.equal(legacy.matchHistory[0].homeScore,3);
const revised=cloneMatchValue(legacy),james=team.players.find(p=>p.id==='ENG_24');
revised.positionRulesVersion=2;revised.liveMatch=null;
const jamesIndex=revised.lineup.findIndex(p=>p.id===james.id);
if(jamesIndex>=0)[revised.lineup[jamesIndex],revised.lineup[5]]=[revised.lineup[5],revised.lineup[jamesIndex]];
revised.lineup[5]=assignToPosition({...james,positions:['RB']},'CDM');
assert.equal(revised.lineup[5].adaptation,.7);
revised.bench=generateAIBench(team,revised.lineup);revised.draftSlots=cloneMatchValue(revised.lineup);
migratePositionRules(revised);
assert.equal(revised.lineup[5].adaptation,1,'already-version-2 saves receive newly reviewed positions');
assert.equal(revised.lineup[5].rating,james.rating);
console.log('PASS: legacy saves migrate wide slots and old 60% ratings once; red-card vacancies, clock, RNG and match history stay intact');
`,ctx,{timeout:120000});
