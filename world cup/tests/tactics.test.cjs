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
const tactics=['all-defense','defense','balanced','attack','all-attack'];
function uniform(prefix,rating){return formation.positions.map((slot,i)=>assignToPosition({id:prefix+i,name:prefix+i,position:slot.role,positions:[slot.code],rating,pace:rating,shooting:rating,passing:rating,defending:rating,physical:rating},slot));}
function fixture(a,b){return createMatchState('A','B',uniform('A',a),uniform('B',b),[],[],{seed:42});}
function expected(match){
  const c=liveChances(match),h=liveShotQuality(c.home.attack,c.away.defense),a=liveShotQuality(c.away.attack,c.home.defense);
  return {home:c.homeShots*h.accuracy*h.conversion*90,away:c.awayShots*a.accuracy*a.conversion*90};
}
let checked=0;
for(const a of [50,65,75,85,95])for(const b of [50,65,75,85,95])for(const opposition of tactics){
  const m=fixture(a,b);m.sides.away.tactic=opposition;
  let previous=null;
  for(const tactic of tactics){
    m.sides.home.tactic=tactic;
    const chance=liveChances(m),xg=expected(m);
    assert(chance.homeShots>=0&&chance.homeShots<=.55&&chance.awayShots>=0&&chance.awayShots<=.55);
    assert(chance.possession>=.22&&chance.possession<=.78);
    if(previous){assert(xg.home>=previous.home-1e-12);assert(xg.away>=previous.away-1e-12);}
    previous=xg;checked++;
  }
}
console.log('PASS: '+checked+' strength/tactic combinations: more attacking always increases or saturates both scoring and concession rates');

function relativeChanges(a,b){
  const m=fixture(a,b),base=expected(m);
  m.sides.home.tactic='all-attack';const attack=expected(m);
  assert(attack.home>base.home);assert(attack.away>base.away);
  return {scoring:attack.home/base.home,conceding:attack.away/base.away};
}
for(const [strong,weak] of [[85,75],[85,65],[90,70]]){
  const s=relativeChanges(strong,weak),w=relativeChanges(weak,strong);
  assert(s.scoring>w.scoring,'stronger execution increases relative scoring uplift');
  assert(s.conceding<w.conceding,'stronger execution reduces relative defensive exposure');
  assert(w.scoring>1&&w.conceding>1&&s.scoring>1&&s.conceding>1,'all attack never grants free defence');
}
let prior=null;
for(const rating of [60,65,70,75,80,85,90]){
  const c=relativeChanges(rating,80);
  if(prior){assert(c.scoring>prior.scoring);assert(c.conceding<prior.conceding);}
  prior=c;
}
console.log('PASS: strong teams gain more attack and less additional defensive risk, including against the same opponent');

// Defending follows the same strength-aware trade-off in reverse: more
// prevention and a better retained outlet for a team that executes it well.
for(const tactic of ['defense','all-defense']){
  function defenseChanges(a,b){
    const m=fixture(a,b),base=expected(m);m.sides.home.tactic=tactic;const d=expected(m);
    assert(d.home<base.home&&d.away<base.away,'defending always reduces both teams chances');
    return {retainedAttack:d.home/base.home,prevented:1-d.away/base.away};
  }
  for(const [strong,weak] of [[85,75],[85,65],[90,70]]){
    const s=defenseChanges(strong,weak),w=defenseChanges(weak,strong);
    assert(s.retainedAttack>w.retainedAttack,'stronger teams retain a better attacking outlet');
    assert(s.prevented>w.prevented,'stronger teams gain more relative goal prevention');
  }
  let prior=null;
  for(const rating of [60,65,70,75,80,85,90]){
    const d=defenseChanges(rating,80);
    if(prior){assert(d.retainedAttack>prior.retainedAttack);assert(d.prevented>prior.prevented);}
    prior=d;
  }
}
for(const rating of [65,75,85])for(const other of [65,75,85]){
  const m=fixture(rating,other),base=expected(m),rows=[];
  for(const tactic of tactics){m.sides.home.tactic=tactic;rows.push(expected(m));}
  for(let i=1;i<rows.length;i++){
    assert((rows[i].home-rows[i-1].home)/base.home>.025,'adjacent attacking levels remain perceptibly separated');
    assert((rows[i].away-rows[i-1].away)/base.away>.02,'adjacent risk/prevention levels remain separated');
  }
  const strength=liveStrength(m.sides.home),opponent=liveStrength(m.sides.away),effects={};
  for(const tactic of tactics){strength.tactic=TACTICS[tactic];effects[tactic]=liveTacticalEffect(strength,opponent);}
  const moderateAttack=(effects.attack.exposure-1)/(effects.attack.attack-1);
  const extremeAttack=(effects['all-attack'].exposure-1)/(effects['all-attack'].attack-1);
  const moderateDefense=(1-effects.defense.attack)/(1-effects.defense.exposure);
  const extremeDefense=(1-effects['all-defense'].attack)/(1-effects['all-defense'].exposure);
  assert(extremeAttack>moderateAttack,'full attack pays more extra risk per attacking gain');
  assert(extremeDefense>moderateDefense,'full defence pays more attack per defensive gain');
}
console.log('PASS: defence/full defence retain strength-aware trade-offs; all five levels are separated and extremes have increasing marginal costs');

const mismatch=fixture(95,30),mismatchBase=expected(mismatch);
mismatch.sides.home.tactic='all-defense';const sittingBack=expected(mismatch);
assert(sittingBack.home<mismatchBase.home&&sittingBack.away<mismatchBase.away,'a capped strong team cannot defend for free');
mismatch.sides.home.tactic='all-attack';const pressing=expected(mismatch);
assert(pressing.home>mismatchBase.home&&pressing.away>mismatchBase.away,'capped base rates retain room for attacking risk and reward');

const neutral=fixture(85,75),base=liveChances(neutral);
const homeBase=base.home,awayBase=base.away;
assert.equal(base.homeShots,Math.min(.42,.125*homeBase.attack/Math.max(20,awayBase.defense)*base.possession/.5));
assert.equal(base.awayShots,Math.min(.42,.125*awayBase.attack/Math.max(20,homeBase.defense)*(1-base.possession)/.5));
for(const tactic of tactics){
  neutral.sides.home.tactic=tactic;const c=liveChances(neutral);
  assert.deepEqual(liveShotQuality(c.home.attack,c.away.defense),liveShotQuality(homeBase.attack,awayBase.defense),'no finishing bonus on top of the opportunity bonus');
}
neutral.sides.home.tactic='all-attack';
const before=liveTacticalEffect(liveStrength(neutral.sides.home),liveStrength(neutral.sides.away));
issueLiveCard(neutral,'home',neutral.sides.home.lineup[2].id,true);
const after=liveTacticalEffect(liveStrength(neutral.sides.home),liveStrength(neutral.sides.away));
assert(after.attack<before.attack&&after.exposure>before.exposure,'a red card weakens execution and exposes the press');
const flipped=fixture(75,85);flipped.sides.away.tactic='all-attack';
const normal=fixture(85,75);normal.sides.home.tactic='all-attack';
const first=expected(normal),second=expected(flipped);
assert(Math.abs(first.home-second.away)<1e-12&&Math.abs(first.away-second.home)<1e-12,'home/away symmetry');
const saved=cloneMatchValue(normal);runMatchToEnd(normal);runMatchToEnd(saved);assert.deepEqual(normal,saved);
console.log('PASS: balanced baseline and finishing quality preserved; red cards, home/away symmetry and exact save/restore respected');

// Separate seeds from the audit report: a weak side must not obtain a
// frequent three-goal win or a large win-rate jump merely by pressing harder.
const statistical=[],manager=liveAutoManager,cards=issueLiveCard;
liveAutoManager=()=>{};issueLiveCard=()=>{};
for(const weak of [75,65]){
  const rows=[];
  for(const tactic of ['balanced','all-attack']){
    const n=2000;let gf=0,ga=0,wins=0,bigWins=0;
    for(let i=0;i<n;i++){
      const flipped=i%2===1,key=flipped?'home':'away';
      const m=fixture(flipped?weak:85,flipped?85:weak);
      m.rngState=(Math.imul(i+900001,2246822519)^0x93b8e5f7)>>>0;
      m.sides[key].tactic=tactic;runMatchToEnd(m);
      const own=m.score[key],other=m.score[key==='home'?'away':'home'];
      gf+=own;ga+=other;if(own>other)wins++;if(own-other>=3)bigWins++;
    }
    rows.push({weak,tactic,goals:gf/n,conceded:ga/n,win:wins/n,bigWin:bigWins/n});
  }
  assert(rows[1].goals>rows[0].goals,'pressing increases weak-team scoring, too');
  assert(rows[1].conceded>rows[0].conceded,'the extra scoring comes with extra goals conceded');
  assert(rows[1].win<rows[0].win+.03,'no automatic large upset-rate uplift');
  assert(rows[1].bigWin<(weak===75?.025:.005),'three-goal upsets stay uncommon');
  statistical.push(...rows);
}
liveAutoManager=manager;issueLiveCard=cards;
console.log('PASS: 8000 independent-seed matches: '+JSON.stringify(statistical));
`,ctx,{timeout:120000});
