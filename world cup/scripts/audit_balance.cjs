// Read-only Monte Carlo audit. Does not alter game source or stored games.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const n=Number(process.env.AUDIT_MATCHES||3000);
const output=process.env.AUDIT_OUTPUT_DIR?path.resolve(process.env.AUDIT_OUTPUT_DIR):path.join(root,'tmp','balance-audit');fs.mkdirSync(output,{recursive:true});
function context(){
  const ctx=vm.createContext({console,document:{addEventListener(){}}});
  for(const file of ['rosters','positions','data','simulation','match-engine','app'])vm.runInContext(fs.readFileSync(file==='match-engine'&&process.env.AUDIT_ENGINE_PATH?path.resolve(process.env.AUDIT_ENGINE_PATH):path.join(root,`js/${file}.js`),'utf8'),ctx);
  return ctx;
}
const cases=[
  ...[85,80,75,70,65].map(weak=>({name:`uniform 85-${weak}`,ratings:[85,weak],fixed:true,noCards:true})),
  ...[['ESP','CPV'],['FRA','SEN'],['ARG','JOR'],['ENG','PAN'],['BRA','HAI']].map(teams=>({name:teams.join('-')+' auto',teams})),
  {name:'ESP-CPV no cards',teams:['ESP','CPV'],noCards:true},
  {name:'ESP-CPV no downgrade substitutions',teams:['ESP','CPV'],noDowngrade:true},
  {name:'ESP-CPV fixed balanced / no subs',teams:['ESP','CPV'],fixed:true},
  {name:'ESP-CPV player balanced',teams:['ESP','CPV'],player:true},
  {name:'ESP-CPV knockout',teams:['ESP','CPV'],knockout:true},
  {name:'ESP-CPV player all-attack',teams:['ESP','CPV'],player:true,tactic:'all-attack'},
  {name:'ESP-CPV player all-defense',teams:['ESP','CPV'],player:true,tactic:'all-defense'},
];
const results=[];
for(const config of cases){
  const ctx=context();ctx.config=config;ctx.trials=n;
  if(config.fixed)vm.runInContext('liveAutoManager=()=>{}',ctx);
  if(config.noCards)vm.runInContext('issueLiveCard=()=>{}',ctx);
  if(config.noDowngrade)vm.runInContext(`
    const originalSub=substituteMatchPlayer;
    substituteMatchPlayer=(m,key,index,id,target=index,automatic=false,reason=null)=>{
      const side=m.sides[key],out=side.lineup[index],incoming=side.bench.find(p=>p.id===id);
      if(automatic&&out&&incoming&&target===index&&effectiveRating(incoming,side.slotCodes[target])<out.rating)return {ok:false};
      return originalSub(m,key,index,id,target,automatic,reason);
    };
  `,ctx);
  const result=vm.runInContext(`
    (()=>{
      let strong,weak,strongLineup,weakLineup,strongBench=[],weakBench=[];
      const formation=FORMATIONS.find(f=>f.id==='4-3-3');
      if(config.ratings){
        strong={id:'STRONG'};weak={id:'WEAK'};
        function uniform(id,rating){return formation.positions.map((slot,i)=>assignToPosition({id:id+'_'+i,name:id+i,position:slot.role,positions:[slot.code],rating,pace:rating,shooting:rating,passing:rating,defending:rating,physical:rating},slot));}
        strongLineup=uniform('STRONG',config.ratings[0]);weakLineup=uniform('WEAK',config.ratings[1]);
      }else{
        strong=TEAMS_DATA.find(t=>t.id===config.teams[0]);weak=TEAMS_DATA.find(t=>t.id===config.teams[1]);
        strongLineup=generateAILineup(strong);weakLineup=generateAILineup(weak);
        strongBench=generateAIBench(strong,strongLineup);weakBench=generateAIBench(weak,weakLineup);
      }
      const average=lineup=>lineup.reduce((a,p)=>a+p.rating,0)/lineup.length;
      const totals={strongWins:0,draws:0,weakWins:0,strongGoals:0,weakGoals:0,weakAdvance:0,extra:0,shootouts:0,strongRedMatches:0,weakRedMatches:0,weakWinsWithoutStrongRed:0,downgradeSubs:0,unjustifiedDowngrades:0,totalSubs:0,bigUpsets:0};
      let initial;
      for(let i=0;i<trials;i++){
        const flipped=i%2===1,strongKey=flipped?'away':'home',weakKey=flipped?'home':'away';
        const m=createMatchState(flipped?weak.id:strong.id,flipped?strong.id:weak.id,
          flipped?weakLineup:strongLineup,flipped?strongLineup:weakLineup,
          flipped?weakBench:strongBench,flipped?strongBench:weakBench,
          {seed:(Math.imul(i+1,2654435761)^0x6d2b79f5)>>>0,id:'audit-'+i,knockout:config.knockout,userSide:config.player?strongKey:null,
           homeTactic:!flipped&&config.tactic?config.tactic:'balanced',awayTactic:flipped&&config.tactic?config.tactic:'balanced'});
        if(i===0){
          const c=liveChances(m),quality=(a,d)=>typeof liveShotQuality==='function'?liveShotQuality(a,d):{accuracy:Math.max(.22,Math.min(.57,.38+(a-d)*.0014)),conversion:Math.max(.12,Math.min(.64,.30*a/Math.max(20,d)))};
          const hq=quality(c.home.attack,c.away.defense),aq=quality(c.away.attack,c.home.defense);
          initial={strongPossession:c.possession,strongExpectedGoals90:c.homeShots*hq.accuracy*hq.conversion*90,
            weakExpectedGoals90:c.awayShots*aq.accuracy*aq.conversion*90};
        }
        const result=runMatchToEnd(m),s=result[strongKey+'Score'],w=result[weakKey+'Score'];
        if(s>w)totals.strongWins++;else if(s===w)totals.draws++;else totals.weakWins++;
        totals.strongGoals+=s;totals.weakGoals+=w;
        if(w>=s+3)totals.bigUpsets++;
        const sr=m.sides[strongKey].sentOff.length>0,wr=m.sides[weakKey].sentOff.length>0;
        if(sr)totals.strongRedMatches++;if(wr)totals.weakRedMatches++;
        if(w>s&&!sr)totals.weakWinsWithoutStrongRed++;
        for(const side of Object.values(m.sides))for(const sub of side.substitutions){totals.totalSubs++;if(sub.in.rating<sub.out.rating){totals.downgradeSubs++;if(!['protect-booking','goalkeeper-cover'].includes(sub.reason))totals.unjustifiedDowngrades++;}}
        if(result.extraTime)totals.extra++;
        if(result.penalties)totals.shootouts++;
        if(config.knockout){
          const sg=m.score[strongKey],wg=m.score[weakKey];
          if(m.forfeitWinner===weakKey||wg>sg||result.penalties?.winner===weakKey)totals.weakAdvance++;
        }
      }
      const pct=value=>Number((value/trials*100).toFixed(2));
      return {name:config.name,n:trials,strongRating:Number(average(strongLineup).toFixed(2)),weakRating:Number(average(weakLineup).toFixed(2)),
        strongWinPct:pct(totals.strongWins),drawPct:pct(totals.draws),weakWinPct:pct(totals.weakWins),
        strongGoals:Number((totals.strongGoals/trials).toFixed(3)),weakGoals:Number((totals.weakGoals/trials).toFixed(3)),
        strongRedPct:pct(totals.strongRedMatches),weakRedPct:pct(totals.weakRedMatches),
        weakWinWithoutStrongRedPct:pct(totals.weakWinsWithoutStrongRed),weakBigWinPct:pct(totals.bigUpsets),
        weakAdvancePct:config.knockout?pct(totals.weakAdvance):null,shootoutPct:pct(totals.shootouts),
        downgradeSubPct:totals.totalSubs?Number((totals.downgradeSubs/totals.totalSubs*100).toFixed(2)):0,
        unjustifiedDowngradeSubPct:totals.totalSubs?Number((totals.unjustifiedDowngrades/totals.totalSubs*100).toFixed(2)):0,initial};
    })()
  `,ctx,{timeout:180000});
  results.push(result);console.log(JSON.stringify(result));
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));
}
