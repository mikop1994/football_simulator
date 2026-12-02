// Paired-seed tactic audit. No changes to game state or source files.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const n=Number(process.env.TACTICS_MATCHES||3000);
const output=path.resolve(process.env.TACTICS_OUTPUT||path.join(root,'tmp/tactics-audit.json'));
const managed=process.env.TACTICS_MANAGED==='1';
const modes=(process.env.TACTICS_MODES||'all-defense,defense,balanced,attack,all-attack').split(',');
const ctx=vm.createContext({console,trials:n,managed,modes,document:{addEventListener(){}}});
for(const file of ['rosters','positions','data','simulation','match-engine','app']){
  const source=file==='match-engine'&&process.env.TACTICS_ENGINE_PATH?path.resolve(process.env.TACTICS_ENGINE_PATH):path.join(root,`js/${file}.js`);
  vm.runInContext(fs.readFileSync(source,'utf8'),ctx,{filename:file});
}
const configurations=[
  {name:'85 vs 75',ratings:[85,75]},
  {name:'85 vs 65',ratings:[85,65]},
  {name:'ESP vs CPV',teams:['ESP','CPV']},
  {name:'FRA vs SEN',teams:['FRA','SEN']}
];
const results=[];
for(const config of configurations.filter(c=>process.env.TACTICS_REAL_ONLY!=='1'||c.teams)){
  ctx.config=config;
  const rows=vm.runInContext(`(()=>{
    const formation=FORMATIONS.find(f=>f.id==='4-3-3');
    function uniform(prefix,rating){return formation.positions.map((slot,i)=>assignToPosition({id:prefix+i,name:prefix+i,position:slot.role,positions:[slot.code],rating,pace:rating,shooting:rating,passing:rating,defending:rating,physical:rating},slot));}
    let strong,weak;
    if(config.ratings){strong=uniform('S',config.ratings[0]);weak=uniform('W',config.ratings[1]);}
    else{strong=generateAILineup(TEAMS_DATA.find(t=>t.id===config.teams[0]));weak=generateAILineup(TEAMS_DATA.find(t=>t.id===config.teams[1]));}
    const average=players=>players.reduce((s,p)=>s+p.rating,0)/players.length;
    const originalManager=liveAutoManager,originalCard=issueLiveCard;
    // The control experiment isolates tactics; manager mode also tests cards,
    // substitutions and the opponent AI's live reactions to the score.
    if(!managed){liveAutoManager=()=>{};issueLiveCard=()=>{};}
    const strongTeam=config.teams?TEAMS_DATA.find(t=>t.id===config.teams[0]):null;
    const weakTeam=config.teams?TEAMS_DATA.find(t=>t.id===config.teams[1]):null;
    const strongBench=strongTeam?generateAIBench(strongTeam,strong):[];
    const weakBench=weakTeam?generateAIBench(weakTeam,weak):[];
    const rows=[];
    for(const actor of ['strong','weak'])for(const tactic of modes){
      let gf=0,ga=0,wins=0,draws=0,bigWins=0,expected=null;
      for(let i=0;i<trials;i++){
        const flipped=i%2===1,strongKey=flipped?'away':'home',actingKey=actor==='strong'?strongKey:(flipped?'home':'away');
        const options={id:'tactics-audit',seed:(Math.imul(i+700001,2654435761)^0x4a39b70d)>>>0};
        if(managed)options.userSide=actingKey;
        options[actingKey+'Tactic']=tactic;
        const m=createMatchState('H','A',flipped?weak:strong,flipped?strong:weak,
          managed?(flipped?weakBench:strongBench):[],managed?(flipped?strongBench:weakBench):[],options);
        if(i===0){
          const chances=liveChances(m),opponent=actingKey==='home'?'away':'home';
          const a=chances[actingKey],b=chances[opponent],aq=liveShotQuality(a.attack,b.defense),bq=liveShotQuality(b.attack,a.defense);
          expected={for90:chances[actingKey+'Shots']*aq.accuracy*aq.conversion*90,against90:chances[opponent+'Shots']*bq.accuracy*bq.conversion*90};
        }
        runMatchToEnd(m);
        const a=m.score[actingKey],b=m.score[actingKey==='home'?'away':'home'];
        gf+=a;ga+=b;if(a>b)wins++;else if(a===b)draws++;if(a-b>=3)bigWins++;
      }
      const round=x=>Number(x.toFixed(4));
      rows.push({case:config.name,mode:managed?'manager vs AI':'fixed tactics, no cards/subs',strongRating:round(average(strong)),weakRating:round(average(weak)),actor,tactic,n:trials,goalsFor:round(gf/trials),goalsAgainst:round(ga/trials),winPct:round(wins/trials*100),drawPct:round(draws/trials*100),bigWinPct:round(bigWins/trials*100),expected});
    }
    liveAutoManager=originalManager;issueLiveCard=originalCard;
    return rows;
  })()`,ctx,{timeout:240000});
  results.push(...rows);
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify({case:config.name,rows:rows.filter(x=>['balanced','all-attack'].includes(x.tactic))}));
}
