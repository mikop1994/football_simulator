const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const context = vm.createContext({assert,console,document:{addEventListener(){},getElementById(){return null;}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','app','tournament','leaderboards','persistence'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8'),context,{filename:file});
vm.runInContext(`
const home='MEX',away='RSA';
const [a,b,c]=teamById(home).players;
const [x,y]=teamById(away).players;
const legacy={home,away,homeScore:2,awayScore:0,scorers:[
  {team:home,player_id:a.id,player_name:a.name},
  {team:home,player_id:x.id,player_name:x.name,isOwnGoal:true}
],playerReport:{teamId:home,players:[
  {id:a.id,name:a.name,rating:7,minutes:90},{id:c.id,name:c.name,rating:6,minutes:0}
]}};
const modern={home,away,homeScore:0,awayScore:1,extraTime:{home:1,away:0},penalties:{home:5,away:4},events:[
  {type:'goal',team:home,player_id:b.id,assist_id:a.id},
  {type:'goal',team:away,player_id:x.id,assist_id:y.id},
  {type:'penalty',team:home,player_id:a.id,scored:true},
  {type:'yellow',team:home,player_id:b.id},
  {type:'yellow',team:home,player_id:b.id},
  {type:'red',team:home,player_id:b.id,secondYellow:true},
  {type:'red',team:away,player_id:x.id}
],playerRatings:{home:[[a.id,90,78],[b.id,88,57]],away:[[x.id,120,75],[y.id,120,66]]}};
const all=collectPlayerLeaderboards([legacy,modern]);
const mine=collectPlayerLeaderboards([legacy,modern],home);
assert.equal(Object.keys(all.boards).length,5);
assert.equal(all.ratingTeams,3); assert.equal(all.expectedTeams,4);
assert.equal(mine.ratingTeams,2); assert.equal(mine.expectedTeams,2);
assert.equal(all.missingEvents,1); assert.equal(all.missingAssists,1);
assert.equal(all.boards.goals.length,3);
assert.equal(all.boards.goals.find(p=>p.id===x.id).goals,1);
assert.equal(all.boards.goals.find(p=>p.id===a.id).goals,1);
assert.equal(all.boards.assists.length,2); assert.equal(mine.boards.assists[0].id,a.id);
assert.equal(mine.boards.yellows[0].yellows,2);
assert.equal(mine.boards.reds[0].reds,1);
assert.equal(all.boards.reds.length,2); assert.equal(mine.boards.reds.length,1);
assert.equal(mine.boards.rating.length,2); assert.equal(mine.boards.rating[0].rating,7.4);
assert.equal(mine.boards.rating[0].appearances,2); assert.equal(mine.boards.rating[0].minutes,180);
assert.match(playerLeaderboardTable(all,'rating','world'),/覆盖 3\\/4/);
assert.match(playerLeaderboardTable(all,'assists','world'),/缺少|没有助攻字段/);
assert.match(playerLeaderboardTable(all,'reds','world'),/1 场旧战报/);
console.log('PASS: both scopes, extra time, no own-goals or shootouts, cards, average rating and legacy coverage');

Game.selectedTeam=home;
Game.selectedFormation='4-3-3';Game.lineup=generateAILineup(teamById(home),'4-3-3');
const ai=GROUP_MATCHES.find(f=>f.home!==home&&f.away!==home);
const real=GROUP_MATCHES.find(f=>f.home===home||f.away===home);
const simulated=[real,ai].map(d=>{
  const match=createFixtureMatch(groupDescriptor(d));
  runMatchToEnd(match);commitFinishedMatch(match);commitFinishedMatch(match);
  const report=Game.matchHistory.at(-1);
  assert.equal(report.home,d.home);assert.equal(report.away,d.away);
  for(const side of ['home','away']){
    const records=report.playerRatings[side];
    assert(records.length>=11);
    assert(records.every(([id,minutes,rating])=>typeof id==='string'&&minutes>0&&rating>=10&&rating<=100));
    assert.equal(records.length,new Set(records.map(row=>row[0])).size);
  }
  return report;
});
assert.equal(Game.matchHistory.length,2);
assert(!simulated[1].playerReport);
assert.equal(collectPlayerLeaderboards(Game.matchHistory).ratingTeams,4);
assert.equal(collectPlayerLeaderboards(Game.matchHistory,home).ratingTeams,1);
console.log('PASS: both teams from live and AI fixtures, one record per result');
`,context,{timeout:30000});
