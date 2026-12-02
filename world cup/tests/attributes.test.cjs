const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','app','tournament'])
  vm.runInContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),ctx,{filename:file});
vm.runInContext(`
const all=TEAMS_DATA.flatMap(t=>t.players);
for(const p of all){for(const key of [...Object.keys(ATTRIBUTE_LABELS),'rating'])assert(Number.isInteger(p[key])&&p[key]>=1&&p[key]<=99,p.id+' '+key);assert(p.attributesSource);}
assert.equal(all.filter(p=>p.fc26Id).length,938);
const sample={id:'test',name:'test',positions:['CM'],position:'MID',rating:80,pace:80,shooting:80,passing:80,dribbling:80,defending:80,physical:80};
const assigned=assignToPosition(sample,'CM'),side={fitness:{test:{stamina:100}}};
for(const stamina of [100,75,50,25,0]){
  side.fitness.test.stamina=stamina;const actual=matchPlayerAttributes(side,assigned);
  for(const [key,floor] of Object.entries({pace:.6,shooting:.8,passing:.8,dribbling:.8,defending:.6}))assert(Math.abs(actual[key]-80*(floor+(1-floor)*stamina/100))<1e-9);
  assert.equal(actual.physical,80);assert.equal(assignToPosition(assigned,'GK').physical,80);assert.equal(assigned.pace,80);
}
const f=FORMATIONS.find(f=>f.id==='4-3-3');
function lineup(prefix){return f.positions.map((slot,i)=>assignToPosition({...sample,id:prefix+i,positions:[slot.code],position:slot.role},slot));}
function fixture(seed){return createMatchState('A','B',lineup('a'),lineup('b'),[],[],{seed,userSide:'home'});}
for(const attribute of ['pace','dribbling']){
  const low=fixture(1),high=cloneMatchValue(low);
  for(const p of high.sides.home.lineup){p.baseAttributes[attribute]=95;p[attribute]=95;}
  for(const p of low.sides.home.lineup){p.baseAttributes[attribute]=50;p[attribute]=50;}
  assert(liveChances(high).homeShots>liveChances(low).homeShots,attribute+' boosts attacking opportunity');
  assert(liveChances(high).possession>liveChances(low).possession,attribute+' boosts possession');
}
const lowDefense=fixture(1),highDefense=cloneMatchValue(lowDefense);
for(const p of lowDefense.sides.home.lineup){p.baseAttributes.defending=40;p.defending=40;}
for(const p of highDefense.sides.home.lineup){p.baseAttributes.defending=95;p.defending=95;}
assert(liveChances(highDefense).awayShots<liveChances(lowDefense).awayShots);
let highGoals=0,lowGoals=0,highAssists=0,lowAssists=0;
for(let seed=1;seed<=1200;seed++){
  for(const shooting of [40,95]){
    const m=fixture(seed);for(const p of m.sides.home.lineup){p.baseAttributes.shooting=shooting;p.shooting=shooting;}
    for(let i=0;i<12;i++)simulateLiveShot(m,'home',80,80);
    if(shooting===95)highGoals+=m.score.home;else lowGoals+=m.score.home;
  }
  const m=fixture(seed);const players=activePlayers(m.sides.home).filter(p=>p.position==='MID');
  players[0].passing=95;players[1].passing=30;
  const chosen=chooseLivePlayer(m,players.slice(0,2),{MID:1},'passing');
  if(chosen.id===players[0].id)highAssists++;else lowAssists++;
}
assert(highGoals>lowGoals*2);assert(highAssists>lowAssists*4);
const m=fixture(42);m.minute=120;m.phase='penalties';
m.sides.home.lineup.forEach((p,i)=>{p.baseAttributes.shooting=40+i*5;m.sides.home.fitness[p.id].stamina=i*10;});
beginLivePenalties(m);const takers=m.penalties.takers.home;
for(let i=1;i<takers.length;i++)assert(takers[i-1].shooting>=takers[i].shooting);
assert(takers.every(p=>Number.isFinite(p.shooting)));
console.log('PASS: 1248 six-attribute profiles, exact linear floors, fixed physical, pace/dribbling advantage, defending, shooting, passing and fatigue-aware penalty order');

const rules=WORLD_CUP_RULES;
assert.equal(Object.keys(rules.thirdPlaced).length,495);
for(const [groups,allocation] of Object.entries(rules.thirdPlaced)){
  assert.equal(new Set(Object.values(allocation)).size,8);
  assert.equal(Object.values(allocation).map(x=>x[1]).sort().join(''),groups);
  const qualifiers=[];
  for(const g of 'ABCDEFGHIJKL'){
    const teams=TEAMS_DATA.filter(t=>t.group===g);
    for(let i=0;i<2;i++)qualifiers.push({team:teams[i],group:g,groupPosition:i+1});
    if(groups.includes(g))qualifiers.push({team:teams[2],group:g,groupPosition:3});
  }
  showKnockoutBracket(qualifiers);const matches=Game.knockoutBracket.rounds[0].matches;
  assert.equal(new Set(matches.flatMap(m=>[m.home.team.id,m.away.team.id])).size,32);
  for(const match of matches)assert.notEqual(match.home.team.group,match.away.team.group);
  assert.equal(matches[0].home.team.id,TEAMS_DATA.filter(t=>t.group==='A')[1].id);
  assert.equal(matches[0].away.team.id,TEAMS_DATA.filter(t=>t.group==='B')[1].id);
}
assert.equal(new Set(Object.values(rules.fifaRanks)).size,48);
console.log('PASS: all 495 official allocations, 32 unique entrants, group avoidance and official ranking tiebreak snapshot');
`,ctx,{timeout:30000});
