const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,legacyBenchmark:Boolean(process.env.CARDS_ENGINE_PATH),document:{addEventListener(){}}});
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
  let yellows=0,directReds=0,secondYellowReds=0,matchesWithRed=0,minimum=Infinity,maximum=0;
  const count=1500;
  for(let i=0;i<count;i++){
    const a=squads[i%squads.length],b=squads[(i+17)%squads.length];
    const m=createMatchState(a.team.id,b.team.id,a.lineup,b.lineup,a.bench,b.bench,{
      seed:(Math.imul(i+120001,2246822519)^0xa5b35705)>>>0,
      userSide,homeTactic:tactics[i%5],awayTactic:tactics[(i+2)%5]
    });
    runMatchToEnd(m);
    const n=m.events.filter(e=>e.type==='yellow').length;
    yellows+=n;
    const redEvents=m.events.filter(e=>e.type==='red');
    matchesWithRed+=Number(redEvents.length>0);
    for(const red of redEvents){
      if(red.secondYellow){
        secondYellowReds++;
        assert.equal(m.events.filter(e=>e.type==='yellow'&&e.side===red.side&&e.player_id===red.player_id).length,2);
      }else directReds++;
    }
    minimum=Math.min(minimum,n);maximum=Math.max(maximum,n);
    assert.equal(m.minute,90,'regulation matches still finish at 90 minutes');
    for(const side of Object.values(m.sides)){
      assert(side.sentOff.every(id=>!side.lineup.some(p=>p?.id===id)));
    }
  }
  const mean=yellows/count;
  assert(mean>=3&&mean<=5,'yellow-card average must remain within 3–5');
  assert(minimum<3&&maximum>5,'3–5 is an average, not a forced quota');
  const directRedMean=directReds/count, secondYellowRedMean=secondYellowReds/count;
  if(!legacyBenchmark){
    assert(directRedMean>=.035&&directRedMean<=.095,'straight reds are uncommon but possible');
    assert(secondYellowRedMean>=.015&&secondYellowRedMean<=.095,'second yellow stays possible, but booked players are more cautious');
    assert(directRedMean+secondYellowRedMean<=.17,'at most 0.17 dismissals per match on average');
  }
  samples.push({mode:userSide?'manual manager':'AI vs AI',matches:count,yellowMean:Number(mean.toFixed(3)),
    directReds,secondYellowReds,redMean:Number(((directReds+secondYellowReds)/count).toFixed(3)),matchesWithRed,minimum,maximum});
}
console.log('PASS: yellow and red-card frequency across 3000 real-squad matches and five tactics: '+JSON.stringify(samples));
`,ctx,{timeout:120000});
