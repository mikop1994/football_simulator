const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');const ctx=vm.createContext({assert,console,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','app','tournament'])
 vm.runInContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),ctx,{filename:file});
vm.runInContext(`
function remaining(physical,slot,minutes){let stamina=100;for(let minute=1;minute<=minutes;minute++)stamina-=staminaLoss({physical},slot,minute);return stamina;}
for(const physical of [20,40,60,75,90,99]){assert(remaining(physical,'GK',90)>=94);assert(remaining(physical,'GK',120)>=91);}
assert(remaining(90,'CM',90)-remaining(60,'CM',90)>25);
assert(Math.abs(remaining(75,'CM',90)-55)<.01);
assert(remaining(90,'CM',90)>65&&remaining(60,'CM',90)<40);
assert(staminaLoss({physical:75},'CM',46)>staminaLoss({physical:75},'CM',45));
console.log('PASS: independent goalkeeper fatigue stays above 90 through extra time; physical 60/75/90 produces visible outfield fitness gaps');
const a=teamById('MEX'),b=teamById('RSA');
function fixture(){const home=generateAILineup(a,'4-3-3'),away=generateAILineup(b,'4-3-3');return createMatchState(a.id,b.id,home,away,generateAIBench(a,home),generateAIBench(b,away),{seed:42,userSide:'home'});}
let m=fixture();resumeMatchState(m);pauseMatchState(m);let side=m.sides.home;
const defender=side.lineup[1],forward=side.bench.find(p=>canPlayRole(p,'FWD')),ids=side.lineup.map(p=>p.id);
ids[1]=forward.id;[ids[1],ids[9]]=[ids[9],ids[1]];
const fitness=JSON.stringify(side.fitness),rng=m.rngState;
assert(applyMatchPlan(m,'home','3-4-3',ids).ok);
assert.equal(side.lineup[9].id,forward.id);assert(!activePlayers(side).some(p=>p.id===defender.id));
assert.equal(side.usedSubs,1);assert.equal(JSON.stringify(side.fitness),fitness);assert.equal(m.rngState,rng);assert.equal(m.minute,0);
assert.equal(side.substitutions[0].in.id,forward.id);assert.equal(side.substitutions[0].out.id,defender.id);
assert.equal(side.substitutions[0].slotPosition,'ST');assert.equal(m.events.find(e=>e.type==='substitution').slotPosition,'ST');
const old=JSON.stringify(m);const duplicate=side.lineup.map(p=>p.id);duplicate[2]=duplicate[3];
assert(!applyMatchPlan(m,'home','4-4-2',duplicate).ok);assert.equal(JSON.stringify(m),old);
const returned=side.lineup.map(p=>p.id);returned[1]=defender.id;
assert(!applyMatchPlan(m,'home','4-4-2',returned).ok);assert.equal(JSON.stringify(m),old);
side.usedSubs=5;const overflow=side.lineup.map(p=>p.id);overflow[1]=side.bench[0].id;const limited=JSON.stringify(m);
assert(!applyMatchPlan(m,'home','4-4-2',overflow).ok);assert.equal(JSON.stringify(m),limited);
const reorder=side.lineup.map(p=>p.id);[reorder[2],reorder[3]]=[reorder[3],reorder[2]];
assert(applyMatchPlan(m,'home','4-4-2',reorder).ok);assert.equal(side.usedSubs,5);
m.extraTimeStarted=true;assert(applyMatchPlan(m,'home','4-3-3',overflow).ok);assert.equal(side.usedSubs,6);
console.log('PASS: combined formation/substitution plan replaces a defender with a forward in a final attacking slot; atomic validation and 5/6 limits');
m=fixture();side=m.sides.home;const keeper=side.lineup[0];resumeMatchState(m);pauseMatchState(m);issueLiveCard(m,'home',keeper.id,true);
const backup=side.bench.find(p=>positionFactor(p,'GK')===1),out=side.lineup.findIndex(p=>p&&p.slotPosition!=='GK');
const reduced=side.lineup.map(p=>p?.id||null);reduced[0]=backup.id;reduced[out]=null;
assert(applyMatchPlan(m,'home','5-4-1',reduced).ok);assert.equal(activePlayers(side).length,10);assert.equal(side.lineup[0].id,backup.id);
const fill=side.lineup.map(p=>p?.id||null);fill[out]=side.bench[0].id;const before=JSON.stringify(m);
assert(!applyMatchPlan(m,'home','4-3-3',fill).ok);assert.equal(JSON.stringify(m),before);
m=fixture();side=m.sides.home;const original=side.lineup[1].id;const pre=side.lineup.map(p=>p.id);pre[1]=side.bench[0].id;
assert(applyMatchPlan(m,'home','4-3-3',pre).ok);assert.equal(side.usedSubs,0);assert(side.bench.some(p=>p.id===original));
console.log('PASS: goalkeeper red coverage preserves reduced headcount; prematch changes remain reversible and free');
m=fixture();side=m.sides.home;resumeMatchState(m);pauseMatchState(m);
const planned=side.lineup.map(p=>p.id),one=side.bench[0].id,two=side.bench[1].id,outOne=planned[1],outTwo=planned[2];
planned[9]=one;planned[8]=two;planned[1]=side.lineup[9].id;planned[2]=side.lineup[8].id;
assert(applyMatchPlan(m,'home','4-3-3',planned,[{inId:one,outId:outOne},{inId:two,outId:outTwo}]).ok);
assert.equal(side.substitutions.find(s=>s.in.id===one).out.id,outOne);assert.equal(side.substitutions.find(s=>s.in.id===two).out.id,outTwo);
m=fixture();side=m.sides.home;m.minute=75;const gk=side.lineup[0],other=side.lineup[1];side.fitness[gk.id]={stamina:70,minutes:75};side.fitness[other.id]={stamina:30,minutes:75};
delete m.fitnessRulesVersion;const rngBefore=m.rngState;ensureMatchFitness(m);
assert(side.fitness[gk.id].stamina>95);assert.equal(side.fitness[other.id].stamina,30);assert.equal(m.rngState,rngBefore);
side.fitness[gk.id].stamina=93;ensureMatchFitness(m);assert.equal(side.fitness[gk.id].stamina,93);
console.log('PASS: drag substitution pairs survive final-slot reordering; old goalkeeper fitness migrates once without resetting other players or RNG');
`,ctx,{timeout:30000});
