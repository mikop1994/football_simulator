const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','simulation','match-engine','app']){
  vm.runInContext(fs.readFileSync(path.join(root,`js/${file}.js`),'utf8'),ctx,{filename:file});
}
vm.runInContext(`
const formation=FORMATIONS.find(f=>f.id==='4-3-3');
function player(id,rating,positions){return {id,name:id,position:POSITION_ROLES[positions[0]],positions,rating,pace:rating,shooting:rating,passing:rating,defending:rating,physical:rating};}
function uniform(prefix,rating){return formation.positions.map((slot,i)=>assignToPosition(player(prefix+i,rating,[slot.code]),slot));}
function fixture(weak=75,seed=1){
  return createMatchState('S','W',uniform('S',85),uniform('W',weak),[],[],{seed,id:'balance-test'});
}

// Greater ability gaps improve both accuracy and finishing, without forbidding goals.
let previous=null;
for(const difference of [-80,-20,-15,-10,-5,0,5,10,15,20,80]){
  const q=liveShotQuality(80+difference,80);
  assert(q.accuracy>0&&q.accuracy<1&&q.conversion>0&&q.conversion<1);
  if(previous){assert(q.accuracy>=previous.accuracy);assert(q.conversion>=previous.conversion);}
  previous=q;
}
assert(Math.abs(liveShotQuality(85,85).accuracy-.38)<1e-12);
assert(Math.abs(liveShotQuality(85,85).conversion-.3)<1e-12);
const neutral=fixture(),baseline=liveChances(neutral),quality=liveShotQuality(baseline.home.attack,baseline.away.defense);
let priorHome=0,priorAway=0;
for(const id of ['all-defense','defense','balanced','attack','all-attack']){
  neutral.sides.home.tactic=id;const c=liveChances(neutral);
  assert.deepEqual(liveShotQuality(c.home.attack,c.away.defense),quality,'tactics must not multiply finishing quality');
  assert(c.homeShots>priorHome&&c.awayShots>priorAway,'attack trades more chances for more defensive risk');
  assert(c.homeShots/baseline.homeShots>.8&&c.homeShots/baseline.homeShots<1.25);
  assert(c.awayShots/baseline.awayShots>.8&&c.awayShots/baseline.awayShots<1.25);
  priorHome=c.homeShots;priorAway=c.awayShots;
}
console.log('PASS: opportunity quality increases with ability; equal-team baseline preserved; tactics affect volume once within a bounded range');

function aiFixture(){const m=fixture();m.status='playing';m.minute=55;return m;}
let m=aiFixture();m.sides.home.bench=[player('lowCB',80,['CB']),player('lowCM',80,['CM']),player('lowST',80,['ST'])];
liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,0,'do not spend substitutions to weaken a healthy lineup');
m=aiFixture();m.sides.home.bench=[player('upgrade',88,['CB'])];liveAutoManager(m,'home');
assert.equal(m.sides.home.usedSubs,1);assert.equal(m.sides.home.substitutions[0].reason,'upgrade');
assert(m.sides.home.substitutions[0].in.rating>m.sides.home.substitutions[0].out.rating);
for(const [deficit,expected] of [[false,1],[true,0]]){
  m=aiFixture();m.sides.home.bench=[player('yellowCover',84,['CB'])];
  m.sides.home.yellows[m.sides.home.lineup[2].id]=1;
  if(deficit)m.score.away=1;
  liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,expected);
  if(expected){assert.equal(m.sides.home.substitutions[0].reason,'protect-booking');assert.equal(m.sides.home.substitutions[0].out.id,'S2');}
}
m=aiFixture();m.sides.home.bench=[player('tooWeak',82,['CB'])];m.sides.home.yellows.S2=1;
liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,0,'yellow protection cannot justify an arbitrary downgrade');
m=aiFixture();m.userSide='home';m.sides.home.bench=[player('upgrade',95,['CB'])];
liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,0,'user decisions remain manual');

// Red-card keeper coverage is an emergency, not a voluntary downgrade.
m=aiFixture();m.sides.home.bench=[player('reserveGK',75,['GK'])];issueLiveCard(m,'home','S0',true);
liveAutoManager(m,'home');assert.equal(activePlayers(m.sides.home).length,10);
assert.equal(m.sides.home.lineup[0].slotPosition,'GK');assert.equal(m.sides.home.substitutions[0].reason,'goalkeeper-cover');
m=aiFixture();m.sides.home.bench=[player('upgrade',88,['CB'])];m.sides.home.usedSubs=5;
liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,5);
m.extraTimeStarted=true;m.minute=110;liveAutoManager(m,'home');assert.equal(m.sides.home.usedSubs,6);
console.log('PASS: AI skips pointless swaps; upgrades, protects bookings, covers keeper reds and respects 5/6-person limits and user control');

// Independent fixed seed set, not the seed set used to tune the audit report.
const originalManager=liveAutoManager,originalCards=issueLiveCard;
liveAutoManager=()=>{};issueLiveCard=()=>{};
const results=[];
for(const weak of [85,75,70,65]){
  const n=2000;let strongWins=0,draws=0,weakWins=0;
  for(let i=0;i<n;i++){
    const flipped=i%2===1,m=fixture(weak,(Math.imul(i+50001,2246822519)^0x85ebca6b)>>>0);
    if(flipped){[m.sides.home,m.sides.away]=[m.sides.away,m.sides.home];[m.home,m.away]=[m.away,m.home];}
    const r=runMatchToEnd(m),s=flipped?r.awayScore:r.homeScore,w=flipped?r.homeScore:r.awayScore;
    if(s>w)strongWins++;else if(s===w)draws++;else weakWins++;
  }
  results.push({weak,strongWin:strongWins/n,draw:draws/n,weakWin:weakWins/n});
}
liveAutoManager=originalManager;issueLiveCard=originalCards;
const [equal,gap10,gap15,gap20]=results;
assert(Math.abs(equal.strongWin-equal.weakWin)<.08);
assert(gap10.weakWin>.07&&gap10.weakWin<.16);
assert(gap15.weakWin>.02&&gap15.weakWin<.09);
assert(gap20.weakWin>0&&gap20.weakWin<.055);
assert(gap10.weakWin>gap15.weakWin&&gap15.weakWin>gap20.weakWin);
assert(gap10.strongWin>.65&&gap15.strongWin>.75&&gap20.strongWin>.85);
console.log('PASS: 8000 independent matches retain upsets and increase strong-team advantage: '+JSON.stringify(results));
`,ctx,{timeout:120000});
