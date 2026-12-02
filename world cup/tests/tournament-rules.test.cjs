const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({assert,console,document:{addEventListener(){},getElementById(){return null;}}});
for(const file of ['rosters','positions','data','tournament-rules','simulation','match-engine','app','tournament','persistence'])
  vm.runInContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),ctx,{filename:file});
vm.runInContext(`
function result(home,away,homeScore,awayScore,events=[]){return {id:'group-'+home+'-'+away,stage:'group',home,away,homeScore,awayScore,events};}
Game.matchHistory=[result('MEX','RSA',1,0),result('MEX','KOR',0,1),result('MEX','CZE',1,0),result('RSA','KOR',3,0),result('RSA','CZE',9,0),result('KOR','CZE',0,0)];
let rows=computeGroupStandings('A');assert.equal(rows[0].team.id,'MEX');assert(rows[1].gd>rows[0].gd);
const y={type:'yellow',team:'MEX',player_id:'x'},r={type:'red',team:'MEX',player_id:'x'};
assert.equal(teamConduct('MEX',[{events:[y,r]}]),-5);
assert.equal(teamConduct('MEX',[{events:[y,y,{...r,secondYellow:true}]}]),-3);
Game.matchHistory=GROUP_MATCHES.filter(m=>m.group==='A').map(m=>result(m.home,m.away,0,0));
assert.equal(computeGroupStandings('A')[0].team.id,'MEX');
Game.matchHistory[0].events=[{...r,team:'MEX'}];assert.notEqual(computeGroupStandings('A')[0].team.id,'MEX');
console.log('PASS: head-to-head precedes overall goal difference; fair-play cards count once; FIFA ranking settles complete ties');

Object.assign(Game,createInitialGame());Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');
for(let round=1;round<=3;round++)for(const d of GROUP_MATCHES.filter(m=>m.round===round).map(groupDescriptor)){
  const match=createFixtureMatch(d);runMatchToEnd(match);commitFinishedMatch(match);
}
assert.equal(Game.matchHistory.length,72);showKnockoutBracket(getKnockoutQualifiers());
for(let ri=0;ri<4;ri++){
  const fixtures=currentRoundFixtures();
  const completed=fixtures.map(d=>{const m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);return m;});
  if(ri===3){
    const last=completed[0],entry=Game.knockoutBracket.rounds[3].matches[0];Game.selectedTeam=entry.loser.team.id;
    Game.knockoutBracket.userEliminated=false;
    assert.equal(Game.knockoutBracket.thirdPlace.home.team.id,entry.loser.team.id);
  }
}
const third=thirdPlaceDescriptor(),final=koDescriptor(4,0);
assert(third.home===Game.selectedTeam||third.away===Game.selectedTeam);assert(fixtureIsAvailable(third));
const finalist=createFixtureMatch(final);runMatchToEnd(finalist);commitFinishedMatch(finalist);
const champion=Game.knockoutBracket.champion.id;assert.equal(Game.knockoutComplete,false);
Game.selectedFormation='4-3-3';Game.lineup=generateAILineup(teamById(Game.selectedTeam),'4-3-3');
const bronze=createFixtureMatch(third);runMatchToEnd(bronze);commitFinishedMatch(bronze);commitFinishedMatch(bronze);
assert.equal(Game.knockoutComplete,true);assert.equal(Game.knockoutBracket.champion.id,champion);
assert.equal(Game.matchHistory.length,104);assert.equal(Game.matchHistory.filter(m=>m.stage==='third-place').length,1);
assert(Game.knockoutBracket.thirdPlace.winner);
const legacy=cloneMatchValue(Game);delete legacy.knockoutBracket.thirdPlace;legacy.matchHistory=legacy.matchHistory.filter(m=>m.stage!=='third-place');
migrateTournament(legacy);assert(legacy.knockoutBracket.thirdPlace);assert.equal(legacy.knockoutComplete,false);
console.log('PASS: 104-match official route, semifinal losers play for bronze, final before bronze preserves champion, idempotent results and legacy final migration');
`,ctx,{timeout:30000});
