const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','simulation','match-engine','app']){
  const source=file==='match-engine'&&process.env.CARDS_ENGINE_PATH?process.env.CARDS_ENGINE_PATH:path.join(root,`js/${file}.js`);
  vm.runInContext(fs.readFileSync(source,'utf8'),ctx,{filename:file});
}
vm.runInContext(`
const squads=TEAMS_DATA.map(t=>{
  const lineup=generateAILineup(t);
  return {team:t,lineup,bench:generateAIBench(t,lineup)};
});
const tactics=['all-attack','attack','balanced','defense','all-defense'];
const samples=[];
for(const userSide of [null,'home']){
  let yellows=0,reds=0,minimum=Infinity,maximum=0;
  const count=1500;
  for(let i=0;i<count;i++){
    const a=squads[i%squads.length],b=squads[(i+17)%squads.length];
    const m=createMatchState(a.team.id,b.team.id,a.lineup,b.lineup,a.bench,b.bench,{
      seed:(Math.imul(i+120001,2246822519)^0xa5b35705)>>>0,
      userSide,homeTactic:tactics[i%5],awayTactic:tactics[(i+2)%5]
    });
    runMatchToEnd(m);
    const n=m.events.filter(e=>e.type==='yellow').length;
    yellows+=n;reds+=m.events.filter(e=>e.type==='red'&&!e.secondYellow).length;
    minimum=Math.min(minimum,n);maximum=Math.max(maximum,n);
    assert.equal(m.minute,90,'regulation matches still finish at 90 minutes');
    for(const side of Object.values(m.sides)){
      assert(side.sentOff.every(id=>!side.lineup.some(p=>p?.id===id)));
    }
  }
  const mean=yellows/count;
  assert(mean>=3&&mean<=5,'yellow-card average must remain within 3–5');
  assert(minimum<3&&maximum>5,'3–5 is an average, not a forced quota');
  samples.push({mode:userSide?'manual manager':'AI vs AI',matches:count,yellowMean:Number(mean.toFixed(3)),directRedMean:Number((reds/count).toFixed(3)),minimum,maximum});
}
console.log('PASS: yellow-card frequency across 3000 real-squad matches and five tactics: '+JSON.stringify(samples));
`,ctx,{timeout:120000});
