const KNOCKOUT_NAMES = ['32强', '16强', '8强', '半决赛', '决赛'];
function teamById(id) { return TEAMS_DATA.find(t => t.id === id); }
function fixtureId(d) { return d.thirdPlace ? 'third-place-103' : d.kind === 'group' ? `group-${d.home}-${d.away}` : `ko-${d.roundIndex}-${d.matchIndex}`; }
function groupDescriptor(m) { return { ...m, kind: 'group' }; }
function koDescriptor(roundIndex, matchIndex) {
  const match = Game.knockoutBracket?.rounds[roundIndex]?.matches[matchIndex];
  return match ? { kind:'knockout', roundIndex, matchIndex, home:match.home.team.id, away:match.away.team.id } : null;
}
function thirdPlaceDescriptor() {
  const m=Game.knockoutBracket?.thirdPlace;
  return m?{kind:'knockout',thirdPlace:true,roundIndex:4,matchIndex:0,home:m.home.team.id,away:m.away.team.id}:null;
}
function fixtureStageName(d) { return d.thirdPlace?'季军赛':d.kind==='group'?`小组第${d.round}轮`:KNOCKOUT_NAMES[d.roundIndex]; }
function playedFixture(d) { return Game.matchHistory.find(m => m.id === fixtureId(d) || (d.kind==='group'&&m.stage==='group'&&m.home===d.away&&m.away===d.home)); }
function isUserFixture(d) { return d.home === Game.selectedTeam || d.away === Game.selectedTeam; }
// Simplified game discipline: every third yellow, direct red or second-yellow red
// produces one ban, served only when this player's team completes its next match.
function rebuildDiscipline(game = Game) {
  const discipline = {};
  for (const result of game.matchHistory) {
    for (const teamId of [result.home, result.away]) {
      const players = discipline[teamId] ||= {};
      Object.values(players).forEach(p => { p.ban = Math.max(0, p.ban - 1); });
      const newBans = new Set();
      for (const e of result.events || []) {
        if (e.team !== teamId || !['yellow', 'red'].includes(e.type)) continue;
        const state = players[e.player_id] ||= { yellows: 0, ban: 0 };
        if (e.type === 'yellow') {
          state.yellows++;
          if (state.yellows >= 3) { state.yellows -= 3; newBans.add(e.player_id); }
        } else newBans.add(e.player_id);
      }
      newBans.forEach(id => { players[id].ban = 1; });
    }
  }
  game.discipline = discipline;
}
function repairPrematchAvailability(match) {
  if(match?.status !== 'prematch')return {ok:true};
  const plans=[];
  for(const side of Object.values(match.sides)){
    if([...activePlayers(side),...side.bench].every(p=>isPlayerAvailable(side.teamId,p.id)))continue;
    const available=teamById(side.teamId).players.filter(p=>isPlayerAvailable(side.teamId,p.id));
    const lineup=side.lineup.map(p=>p&&isPlayerAvailable(side.teamId,p.id)?p:null);
    const used=new Set(lineup.filter(Boolean).map(p=>p.id));
    for(let i=0;i<lineup.length;i++){
      if(lineup[i])continue;
      const pick=available.filter(p=>!used.has(p.id)).sort((a,b)=>effectiveContribution(b,side.slotCodes[i])-effectiveContribution(a,side.slotCodes[i]))[0];
      if(!pick)return {ok:false,message:'可用球员不足11人，无法开赛'};
      lineup[i]=assignToPosition(pick,side.slotCodes[i]);used.add(pick.id);
    }
    plans.push({side,lineup,bench:available.filter(p=>!used.has(p.id))});
  }
  for(const {side,lineup,bench} of plans){
    side.lineup=lineup;side.bench=bench;
    for(const p of [...lineup,...bench]){
      if(!side.squad.some(s=>s.id===p.id))side.squad.push(cloneMatchValue(p));
      side.fitness[p.id] ||= {stamina:100,minutes:0};
    }
  }
  return {ok:true};
}
function disciplineNotice(teamId) {
  const team = teamById(teamId);
  const banned = team.players.filter(p => !isPlayerAvailable(teamId, p.id));
  const booked = team.players.filter(p => Game.discipline?.[teamId]?.[p.id]?.yellows > 0);
  if(!banned.length&&!booked.length)return '';
  return `<div class="discipline-notice">${banned.length?`<p><strong>本场禁赛</strong> ${banned.map(p=>h(p.name)).join('、')}</p>`:''}${booked.length?`<p>黄牌 ${booked.map(p=>`${h(p.name)} ${Game.discipline[teamId][p.id].yellows}/3`).join(' · ')}</p>`:''}<details><summary>停赛规则</summary><p>红牌或累计3黄，停赛1场。</p></details></div>`;
}
function startTournament() {
  if (Game.lineup.length !== 11) return;
  Game.tournamentStarted = true; Game.matchHistory = []; Game.groupRound = 1; Game.viewedGroupRound = 1;
  Game.groupStageCompleted = false; Game.knockoutBracket = null; Game.knockoutComplete = false;
  Game.liveMatch = null; Game.matchReport = null; Game.matchQueue = null; Game.isChampion = false;
  Game.quickSimulation=null;Game.formationDraft=null;
  Game.discipline = {};
  recomputeUserStats(); renderTournament(); saveGame();
}
function teamConduct(teamId, matches) {
  let total=0;
  for(const m of matches){
    const cards=new Map();
    for(const e of m.events||[]){
      if(e.team!==teamId||!['yellow','red'].includes(e.type))continue;
      const c=cards.get(e.player_id)||{y:0,red:null};
      if(e.type==='yellow')c.y++;else c.red=e.secondYellow?'indirect':'direct';cards.set(e.player_id,c);
    }
    for(const c of cards.values())total-=c.red==='direct'?(c.y?5:4):c.red==='indirect'?3:c.y?1:0;
  }
  return total;
}
function rankingTie(a,b){return WORLD_CUP_RULES.fifaRanks[a.team.id]-WORLD_CUP_RULES.fifaRanks[b.team.id];}
function compareThirdPlaces(a,b){return b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||b.conduct-a.conduct||rankingTie(a,b);}
function computeGroupStandings(group) {
  const matches=Game.matchHistory.filter(m=>m.stage==='group'&&teamById(m.home)?.group===group);
  const rows=TEAMS_DATA.filter(t => t.group === group).map(team => {
    let pts=0,w=0,d=0,l=0,gf=0,ga=0,played=0;
    Game.matchHistory.filter(m => m.stage === 'group' && (m.home === team.id || m.away === team.id)).forEach(m => {
      played++; const own=m.home===team.id?m.homeScore:m.awayScore, other=m.home===team.id?m.awayScore:m.homeScore;
      gf+=own;ga+=other;
      if(m.forfeitWinner){if(m.forfeitWinner===(m.home===team.id?'home':'away')){pts+=3;w++;}else l++;}
      else if(own>other){pts+=3;w++;}else if(own===other){pts++;d++;}else l++;
    });
    return { team,pts,w,d,l,gf,ga,gd:gf-ga,played,conduct:teamConduct(team.id,matches) };
  });
  function partition(items,compare){
    const sorted=[...items].sort(compare),groups=[];
    for(const row of sorted){const last=groups[groups.length-1];if(last&&compare(last[0],row)===0)last.push(row);else groups.push([row]);}
    return groups;
  }
  function resolve(tied){
    if(tied.length<2)return tied;
    const ids=new Set(tied.map(r=>r.team.id));
    const mini=new Map(tied.map(r=>[r.team.id,{pts:0,gd:0,gf:0}]));
    for(const m of matches.filter(m=>ids.has(m.home)&&ids.has(m.away))){
      for(const side of ['home','away']){
        const row=mini.get(m[side]),own=m[side+'Score'],other=m[(side==='home'?'away':'home')+'Score'];
        row.gf+=own;row.gd+=own-other;
        row.pts+=m.forfeitWinner?(m.forfeitWinner===side?3:0):own>other?3:own===other?1:0;
      }
    }
    const groups=partition(tied,(a,b)=>{const x=mini.get(a.team.id),y=mini.get(b.team.id);return y.pts-x.pts||y.gd-x.gd||y.gf-x.gf;});
    if(groups.length>1)return groups.flatMap(resolve);
    return [...tied].sort((a,b)=>b.gd-a.gd||b.gf-a.gf||b.conduct-a.conduct||rankingTie(a,b));
  }
  return partition(rows,(a,b)=>b.pts-a.pts).flatMap(resolve);
}
function getKnockoutQualifiers() {
  const top=[],third=[];
  'ABCDEFGHIJKL'.split('').forEach(group=>{
    const rows=computeGroupStandings(group);
    top.push({...rows[0],group,groupPosition:1,rank:'小组第一'},{...rows[1],group,groupPosition:2,rank:'小组第二'});
    third.push({...rows[2],group,groupPosition:3,rank:'最佳第三名'});
  });
  third.sort(compareThirdPlaces);
  return [...top,...third.slice(0,8)];
}
function checkGroupStageComplete() {
  const incomplete=[1,2,3].find(round=>GROUP_MATCHES.filter(m=>m.round===round).some(m=>!playedFixture(groupDescriptor(m))));
  Game.groupRound=incomplete||3; Game.groupStageCompleted=!incomplete;
}
function showKnockoutBracket(qualifiers) {
  const entrants=new Map();
  for(const q of qualifiers){
    const group=q.group||q.team.group;
    const place=q.groupPosition||computeGroupStandings(group).findIndex(row=>row.team.id===q.team.id)+1;
    entrants.set(place+group,{...q,team:{id:q.team.id,name:q.team.name,flag:q.team.flag,group:q.team.group,strength:q.team.strength}});
  }
  const thirdGroups=[...entrants.keys()].filter(k=>k[0]==='3').map(k=>k[1]).sort().join('');
  const allocation=WORLD_CUP_RULES.thirdPlaced[thirdGroups];
  if(!allocation||entrants.size!==32)throw new Error('晋级名单不完整，无法生成官方32强对阵');
  const matches=WORLD_CUP_RULES.round32.map(([home,away],i)=>({home:entrants.get(home),away:entrants.get(away.startsWith('3@')?allocation[away.slice(2)]:away),result:null,matchNumber:73+i}));
  Game.knockoutBracket={rounds:KNOCKOUT_NAMES.map((name,i)=>({name,matches:i===0?matches:[]})),currentRound:0,
    rulesVersion:WORLD_CUP_RULES.version,thirdPlace:null,thirdGroups,
    userEliminated:!qualifiers.some(q=>q.team.id===Game.selectedTeam),isChampion:false,champion:null};
}
function proceedToKnockout() {
  checkGroupStageComplete();
  if (!Game.groupStageCompleted) return;
  if (!Game.knockoutBracket) showKnockoutBracket(getKnockoutQualifiers());
  renderTournament(); saveGame();
}
function advanceKnockoutIfReady() {
  const bracket=Game.knockoutBracket;
  if (!bracket) return;
  const ri=bracket.currentRound,round=bracket.rounds[ri];
  if (!round.matches.every(m=>m.result)) return;
  if (ri===4) {
    bracket.champion=round.matches[0].winner.team;
    bracket.isChampion=bracket.champion.id===Game.selectedTeam;
    Game.isChampion=bracket.isChampion;Game.knockoutComplete=Boolean(bracket.thirdPlace?.result);return;
  }
  const next=bracket.rounds[ri+1];
  if(!next.matches.length){
    const routes=bracket.rulesVersion===WORLD_CUP_RULES.version?WORLD_CUP_RULES.routes[ri]:null;
    const pairs=routes?routes.map(pair=>pair.map(number=>round.matches.find(m=>m.matchNumber===number))):Array.from({length:round.matches.length/2},(_,i)=>[round.matches[2*i],round.matches[2*i+1]]);
    const starts=[89,97,101,104];
    pairs.forEach(([a,b],i)=>next.matches.push({home:a.winner,away:b.winner,result:null,matchNumber:starts[ri]+i}));
  }
  if(ri===3&&!bracket.thirdPlace)bracket.thirdPlace={home:round.matches[0].loser,away:round.matches[1].loser,result:null,matchNumber:103};
  bracket.currentRound=ri+1;
}
function resultWinnerSide(result) {
  if(result.forfeitWinner)return result.forfeitWinner;
  if(result.penalties)return result.penalties.winner;
  return koFinalScore(result,'home')>koFinalScore(result,'away')?'home':'away';
}
function isFinalFixture(d) { return Boolean(d?.kind==='knockout'&&d.roundIndex===4&&!d.thirdPlace); }
function tournamentFinalResult() {
  return Game.knockoutBracket?.rounds[4]?.matches[0]?.result||Game.matchHistory.find(m=>m.stage==='final')||null;
}
function championBannerHTML(result,showReport=false) {
  if(!result)return '';
  const team=teamById(result[resultWinnerSide(result)]);if(!team)return '';
  return `<section class="world-champion" data-champion="${h(team.id)}" aria-label="2026世界杯冠军"><svg class="champion-cup" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 10h24v14c0 10-5 17-12 17S20 34 20 24V10Z" fill="currentColor"/><path d="M20 15H10v7c0 9 6 13 15 13M44 15h10v7c0 9-6 13-15 13M32 40v11M22 55h20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="champion-copy"><span class="champion-label">2026 世界杯冠军</span><h2 class="champion-name">${teamFlagHTML(team)}<span>${h(team.name)}</span></h2></div>${showReport?`<button class="btn btn-ghost" onclick="openHistoryMatch('${h(result.id)}')">决赛战报</button>`:''}</section>`;
}
function commitFinishedMatch(match) {
  if(match.status!=='finished')return;
  const d=match.descriptor;
  if(Game.matchHistory.some(m=>m.id===match.id)||playedFixture(d)){match.committed=true;return;}
  const result=matchStateResult(match);
  result.stage=d.kind==='group'?'group':d.thirdPlace?'third-place':d.roundIndex===4?'final':'knockout';
  result.thirdPlace=Boolean(d.thirdPlace);
  result.round=d.round;result.group=d.group;result.roundIndex=d.roundIndex;result.matchIndex=d.matchIndex;
  Game.matchHistory.push(result);
  rebuildDiscipline();
  if(d.kind==='knockout'){
    const entry=d.thirdPlace?Game.knockoutBracket.thirdPlace:Game.knockoutBracket.rounds[d.roundIndex].matches[d.matchIndex];
    entry.result=result;const winner=resultWinnerSide(result);
    entry.winner=entry[winner];entry.loser=entry[winner==='home'?'away':'home'];
    if(entry.loser.team.id===Game.selectedTeam&&d.roundIndex!==3)Game.knockoutBracket.userEliminated=true;
    advanceKnockoutIfReady();
  }else checkGroupStageComplete();
  match.committed=true;recomputeUserStats();saveGame();
}
function currentRoundFixtures() {
  if(Game.knockoutBracket){
    const ri=Game.knockoutBracket.currentRound;
    return [...(ri===4&&Game.knockoutBracket.thirdPlace?[thirdPlaceDescriptor()]:[]),...Game.knockoutBracket.rounds[ri].matches.map((_,i)=>koDescriptor(ri,i))];
  }
  return GROUP_MATCHES.filter(m=>m.round===Game.viewedGroupRound).map(groupDescriptor);
}
function fixtureIsAvailable(d) {
  if(playedFixture(d))return true;
  return d.kind==='group'?!Game.knockoutBracket&&d.round===Game.groupRound:Game.knockoutBracket&&d.roundIndex===Game.knockoutBracket.currentRound;
}
function createFixtureMatch(d) {
  const homeTeam=teamById(d.home),awayTeam=teamById(d.away);
  function lineupFor(team) {
    if (team.id !== Game.selectedTeam) return generateAILineup(team);
    const formation = FORMATIONS.find(f => f.id === Game.selectedFormation);
    if (!formation) throw new Error('请选择合法阵型');
    const used = new Set();
    const lineup = formation.positions.map((slot, i) => {
      const p = team.players.find(p => p.id === Game.lineup[i]?.id);
      if (!p || !isPlayerAvailable(team.id, p.id) || used.has(p.id)) return null;
      used.add(p.id); return assignToPosition(p, slot);
    });
    // Preserve the manager's available starters; fill only unavailable slots.
    lineup.forEach((p, i) => {
      if (p) return;
      const pick = team.players.filter(p => !used.has(p.id) && isPlayerAvailable(team.id, p.id))
        .sort((a, b) => effectiveContribution(b, formation.positions[i]) - effectiveContribution(a, formation.positions[i]))[0];
      if (!pick) throw new Error('可用球员不足11人，无法开赛');
      used.add(pick.id); lineup[i] = assignToPosition(pick, formation.positions[i]);
    });
    return lineup;
  }
  const home=lineupFor(homeTeam),away=lineupFor(awayTeam);
  // All remaining registered players are eligible substitutes for each new match.
  const homeBench=generateAIBench(homeTeam,home),awayBench=generateAIBench(awayTeam,away);
  Game.fixtureSeeds ||= {};
  const seed=Game.fixtureSeeds[fixtureId(d)] ??= Math.floor(Math.random()*4294967296)>>>0;
  return createMatchState(d.home,d.away,home,away,homeBench,awayBench,{id:fixtureId(d),descriptor:d,knockout:d.kind==='knockout',seed,
    userSide:d.home===Game.selectedTeam?'home':d.away===Game.selectedTeam?'away':null,
    homeTactic:d.home===Game.selectedTeam?Game.tactic:'balanced',awayTactic:d.away===Game.selectedTeam?Game.tactic:'balanced'});
}
function openFixture(d) {
  if(quickSimulationRunning)return;
  if(!d||!fixtureIsAvailable(d))return;
  if(Game.liveMatch&&Game.liveMatch.status!=='finished'){
    showScreen('screen-match');renderMatchView();return;
  }
  stopMatchClock();
  const result=playedFixture(d);
  if(result){Game.liveMatch=null;Game.matchReport=result;}
  else{
    let match;
    try { match=createFixtureMatch(d); } catch(error) { Game.managerMessage=error.message;renderTournament();saveGame();return; }
    Game.matchReport=null;Game.managerMessage='';
    if(isUserFixture(d))Game.liveMatch=match;
    else{runMatchToEnd(match);commitFinishedMatch(match);Game.liveMatch=null;Game.matchReport=playedFixture(d);}
  }
  showScreen('screen-match');renderMatchView();saveGame();
}
function simulateGroupMatch(home,away) {
  const fixture=GROUP_MATCHES.find(m=>m.home===home&&m.away===away);
  if(fixture){Game.matchQueue=null;openFixture(groupDescriptor(fixture));}
}
function simulateOneKoMatch(ri,mi) { Game.matchQueue=null;openFixture(koDescriptor(ri,mi)); }
function openHistoryMatch(id) {
  if(quickSimulationRunning)return;
  if(Game.liveMatch&&Game.liveMatch.status!=='finished')return;
  const result=Game.matchHistory.find(m=>m.id===id);if(!result)return;
  stopMatchClock();Game.matchQueue=null;Game.liveMatch=null;Game.matchReport=result;showScreen('screen-match');renderMatchView();
}
function startRoundQueue(othersOnly) {
  if(quickSimulationRunning)return;
  if(Game.liveMatch&&Game.liveMatch.status!=='finished'){showScreen('screen-match');renderMatchView();return;}
  const fixtures=currentRoundFixtures().filter(d=>!playedFixture(d)&&fixtureIsAvailable(d)&&(!othersOnly||!isUserFixture(d)));
  if(!fixtures.length)return;
  Game.matchQueue={items:fixtures,index:0,othersOnly};openFixture(fixtures[0]);
}
let quickSimulationRunning=false;
async function quickSimulateRound() {
  if(quickSimulationRunning)return;
  if(Game.liveMatch&&Game.liveMatch.status!=='finished'){showScreen('screen-match');renderMatchView();return;}
  let job=Game.quickSimulation;
  if(!job||job.complete){
    const items=currentRoundFixtures().filter(d=>!playedFixture(d)&&fixtureIsAvailable(d)&&!isUserFixture(d));
    if(!items.length)return;
    job=Game.quickSimulation={items:cloneMatchValue(items),completed:[],complete:false,resultsOpen:true,resultsView:currentScheduleView()};
  }
  quickSimulationRunning=true;Game.matchQueue=null;Game.liveMatch=null;Game.matchReport=null;
  try{
    for(const d of job.items){
      if(isUserFixture(d))continue;
      if(!playedFixture(d)){
        // Fixed descriptor list prevents progression into the next round.
        const match=createFixtureMatch(d);runMatchToEnd(match);commitFinishedMatch(match);
      }
      const id=fixtureId(d);if(!job.completed.includes(id))job.completed.push(id);
      renderTournament();saveGame();
      await new Promise(resolve=>setTimeout(resolve,0));
      if(Game.quickSimulation!==job)return;
    }
    job.complete=true;
  }catch(error){Game.managerMessage=`快速模拟已暂停：${error.message}。已完成比赛已保存，可继续。`;}
  finally{quickSimulationRunning=false;renderTournament();saveGame();}
}
function currentScheduleView() { return Game.knockoutBracket?`knockout-${Game.knockoutBracket.currentRound}`:`group-${Game.viewedGroupRound}`; }
function quickSimulationView(job) {
  const first=job.items[0];return first?(first.kind==='group'?`group-${first.round}`:`knockout-${first.roundIndex}`):null;
}
function setQuickResultsOpen(open) {
  const job=Game.quickSimulation;if(!job)return;
  job.resultsOpen=open;job.resultsView=currentScheduleView();saveGame();
}
function quickSimulationHTML() {
  const job=Game.quickSimulation;if(!job)return '';
  const view=currentScheduleView();
  if(job.resultsView==null){job.resultsView=quickSimulationView(job);job.resultsOpen??=true;}
  if(job.complete&&job.resultsView!==view){job.resultsView=view;job.resultsOpen=false;}
  const label=job.items.length?fixtureStageName(job.items[0]):'本轮';
  return `<details class="quick-results" id="quick-results" ${!job.complete||job.resultsOpen?'open':''} ontoggle="if(this.isConnected)setQuickResultsOpen(this.open)"><summary>${h(label)} · ${job.complete?'快速模拟结果':'快速模拟进度'}<small>${job.completed.length}/${job.items.length}</small></summary>${job.complete?'':'<p>进度已保存</p>'}<div class="quick-result-list">${job.items.map(d=>{
    const result=playedFixture(d);if(!result)return '';
    return `<button class="recap-row" onclick="openHistoryMatch('${h(result.id)}')"><span>${h(teamById(d.home).name)} ${koFinalScore(result,'home')} : ${koFinalScore(result,'away')} ${h(teamById(d.away).name)}</span><span>查看战报 →</span></button>`;
  }).join('')}</div></details>`;
}
function continueMatchQueue() {
  if(Game.liveMatch&&Game.liveMatch.status!=='finished')return;
  Game.liveMatch=null;Game.matchReport=null;
  const queue=Game.matchQueue;
  if(queue){
    queue.index++;
    while(queue.index<queue.items.length&&playedFixture(queue.items[queue.index]))queue.index++;
    if(queue.index<queue.items.length){openFixture(queue.items[queue.index]);return;}
  }
  returnToFixtures();
}
function returnToFixtures() {
  if(Game.liveMatch&&Game.liveMatch.status!=='finished')return;
  stopMatchClock();Game.liveMatch=null;Game.matchReport=null;Game.matchQueue=null;
  showScreen('screen-tournament');renderTournament();saveGame();
}
function setViewedRound(round) {
  if(round>Game.groupRound||round<1||round>3)return;
  Game.viewedGroupRound=round;renderTournament();saveGame();
}
function setScheduleScope(scope) { Game.scheduleScope=scope;renderTournament();saveGame(); }
function renderFixtureCard(d) {
  if(isFinalFixture(d))return renderFinalFixture(d);
  const home=teamById(d.home),away=teamById(d.away),result=playedFixture(d),user=isUserFixture(d);
  const available=fixtureIsAvailable(d),score=result?`${koFinalScore(result,'home')} : ${koFinalScore(result,'away')}`:'VS';
  const onclick=result?`openHistoryMatch('${result.id}')`:d.kind==='group'?`simulateGroupMatch('${d.home}','${d.away}')`:d.thirdPlace?'openFixture(thirdPlaceDescriptor())':`simulateOneKoMatch(${d.roundIndex},${d.matchIndex})`;
  return `<article class="fixture-card ${user?'user-fixture':''}" id="match-${d.home}-${d.away}">
    <div class="fixture-eyebrow">${d.thirdPlace?'季军赛 · ':''}${user?'你的比赛':d.kind==='group'?`${d.group}组`:'淘汰赛'} ${result?'· 已结束':''}</div>
    <div class="fixture-teams"><span>${teamFlagHTML(home)} ${h(home.name)}</span><strong>${score}</strong><span>${teamFlagHTML(away)} ${h(away.name)}</span></div>
    ${result?.penalties?`<p class="fixture-note">点球 ${result.penalties.home} : ${result.penalties.away}</p>`:''}
    ${result?.forfeitWinner?'<p class="fixture-note">人数不足，比赛终止</p>':''}
    <button class="btn ${user?'btn-primary':'btn-ghost'}" ${available&&!quickSimulationRunning?'':'disabled'} onclick="${onclick}">${result?'查看战报':user?'制定战术 · 进入比赛':'模拟比赛'}</button></article>`;
}
function renderFinalFixture(d) {
  const home=teamById(d.home),away=teamById(d.away),result=playedFixture(d),user=isUserFixture(d);
  const winner=result?resultWinnerSide(result):null,available=fixtureIsAvailable(d)&&!quickSimulationRunning;
  const score=result?`${koFinalScore(result,'home')} : ${koFinalScore(result,'away')}`:'VS';
  const action=result?`openHistoryMatch('${result.id}')`:`simulateOneKoMatch(${d.roundIndex},${d.matchIndex})`;
  const team=(side,t)=>`<div class="final-fixture-team ${winner===side?'final-winner':''}"><span class="final-team-flag">${teamFlagHTML(t)}</span><strong>${h(t.name)}</strong></div>`;
  return `<article class="fixture-card final-fixture ${user?'user-fixture':''}" id="match-${d.home}-${d.away}"><div class="final-fixture-heading"><span>2026 世界杯</span><h3>决赛</h3></div><div class="final-fixture-teams">${team('home',home)}<div class="final-fixture-score"><strong>${score}</strong><span>${result?'全场结束':'争夺冠军'}</span></div>${team('away',away)}</div>${result?.penalties?`<p class="fixture-note">点球 ${result.penalties.home} : ${result.penalties.away}</p>`:result?.extraTime?'<p class="fixture-note">加时赛</p>':''}${result?.forfeitWinner?'<p class="fixture-note">人数不足，比赛终止</p>':''}<button class="btn btn-gold" ${available?'':'disabled'} onclick="${action}">${result?'回顾决赛':user?'执教决赛':'模拟决赛'}</button></article>`;
}
function standingsHTML(group) {
  return `<div class="table-scroll"><table class="standings-table"><thead><tr><th>#</th><th>球队</th><th>赛</th><th>胜</th><th>平</th><th>负</th><th>进/失</th><th>净胜</th><th>积分</th></tr></thead><tbody>${computeGroupStandings(group).map((s,i)=>`<tr class="${s.team.id===Game.selectedTeam?'user-team':''}"><td>${i+1}</td><td>${teamFlagHTML(s.team)} ${h(s.team.name)}</td><td>${s.played}</td><td>${s.w}</td><td>${s.d}</td><td>${s.l}</td><td>${s.gf}/${s.ga}</td><td>${s.gd}</td><td class="pts">${s.pts}</td></tr>`).join('')}</tbody></table></div>`;
}
function renderTournament() {
  if(!Game.tournamentStarted)return;
  checkGroupStageComplete();
  const team=teamById(Game.selectedTeam),bracket=Game.knockoutBracket;
  const ownMatches=Game.matchHistory.filter(m=>m.home===team.id||m.away===team.id);
  let html=`<div class="journey-header"><div><span class="eyebrow">${teamFlagHTML(team)} ${h(team.name)}</span><h2>${bracket?KNOCKOUT_NAMES[bracket.currentRound]:'小组赛'}</h2><p>${ownMatches.length}场 · ${Game.stats.wins}胜 ${Game.stats.draws}平 ${Game.stats.losses}负</p></div><span class="tactic-chip">${TACTICS[Game.tactic].name}</span></div>`;
  const finalResult=tournamentFinalResult();
  if(finalResult)html+=championBannerHTML(finalResult,true);
  if(typeof playerLeaderboardHTML==='function' && Game.matchHistory.length) html+=playerLeaderboardHTML();
  html += disciplineNotice(team.id);
  if(bracket&&bracket.rulesVersion!==WORLD_CUP_RULES.version)html+='<p class="round-help">此旧存档已开始淘汰赛，保留原有对阵；新征程采用官方固定落位。</p>';
  if(Game.managerMessage)html += `<p class="manager-message" role="status">${h(Game.managerMessage)}</p>`;
  if(bracket?.userEliminated||Game.knockoutComplete){
    html+=`<div class="journey-notice">${Game.isChampion?'🏆 恭喜夺冠！':Game.knockoutComplete?'本届赛事已结束。':bracket?.userEliminated?'你的征程已结束，可以继续查看其他比赛。':'本届赛事已结束。'}<button class="btn btn-gold" onclick="showFinalResult(Game.isChampion)">查看我的总结</button></div>`;
  }
  if(!bracket){
    html+=`<div class="round-tabs">${[1,2,3].map(r=>`<button class="pool-tab ${Game.viewedGroupRound===r?'active':''}" ${r>Game.groupRound?'disabled':''} onclick="setViewedRound(${r})">小组第${r}轮</button>`).join('')}</div>`;
  }
  const fixtures=currentRoundFixtures(),pending=fixtures.filter(d=>!playedFixture(d)&&fixtureIsAvailable(d));
  const others=pending.filter(d=>!isUserFixture(d));
  html+=`<div class="quick-action"><button class="btn btn-gold" id="quick-simulate-others" ${quickSimulationRunning||!(others.length||(Game.quickSimulation&&!Game.quickSimulation.complete))?'disabled':''} onclick="quickSimulateRound()">${quickSimulationRunning?`模拟中 ${Game.quickSimulation.completed.length}/${Game.quickSimulation.items.length}`:Game.quickSimulation&&!Game.quickSimulation.complete?'继续模拟':'快速模拟其余比赛'}</button></div>`;
  html+=`<div class="round-actions"><button class="btn btn-primary" id="queue-all" ${pending.length&&!quickSimulationRunning?'':'disabled'} onclick="startRoundQueue(false)">逐场模拟整轮 <small>${pending.length}场待赛</small></button><button class="btn btn-ghost" id="queue-others" ${others.length&&!quickSimulationRunning?'':'disabled'} onclick="startRoundQueue(true)">逐场模拟其余比赛 <small>${others.length}场待赛</small></button></div>`;
  html+=quickSimulationHTML();
  if(!bracket){
    html+=`<div class="fixture-filter"><label for="schedule-scope">赛程显示</label><select id="schedule-scope" onchange="setScheduleScope(this.value)"><option value="group" ${Game.scheduleScope==='group'?'selected':''}>我的小组</option><option value="round" ${Game.scheduleScope==='round'?'selected':''}>本轮全部小组</option></select></div>`;
  }
  const visible=fixtures.filter(d=>bracket||Game.scheduleScope==='round'||d.group===team.group);
  html+=`<div class="fixtures-grid">${visible.map(renderFixtureCard).join('')}</div>`;
  if(!bracket&&Game.viewedGroupRound<Game.groupRound)html+=`<div class="center-action"><button class="btn btn-gold" onclick="setViewedRound(${Game.groupRound})">进入第${Game.groupRound}轮</button></div>`;
  if(!bracket&&Game.groupStageCompleted)html+=`<div class="center-action"><button class="btn btn-gold" id="btn-proceed-knockout" onclick="proceedToKnockout()">查看32强对阵</button></div>`;
  html+=`<section class="standings-panel"><div class="panel-heading"><h3>小组积分榜</h3><select aria-label="查看小组积分榜" onchange="document.getElementById('standings-content').innerHTML=standingsHTML(this.value)">${'ABCDEFGHIJKL'.split('').map(g=>`<option ${g===team.group?'selected':''}>${g}</option>`).join('')}</select></div><div id="standings-content">${standingsHTML(team.group)}</div></section>`;
  if(bracket&&bracket.currentRound>0)html+=`<details class="history-panel"><summary>之前轮次的淘汰赛</summary>${bracket.rounds.map((round,ri)=>ri<bracket.currentRound&&round.matches.some(m=>m.result)?`<h3>${round.name}</h3><div class="fixtures-grid">${round.matches.map((m,mi)=>m.result?renderFixtureCard(koDescriptor(ri,mi)):'').join('')}</div>`:'').join('')}</details>`;
  $('tournament-container').innerHTML=html;
}
function renderJourneyRecap() {
  const area=$('journey-recap');if(!area)return;
  const matches=Game.matchHistory.filter(m=>m.home===Game.selectedTeam||m.away===Game.selectedTeam);
  area.innerHTML=`<h3>我的比赛回顾</h3><div class="recap-list">${matches.map(m=>`<button class="recap-row" onclick="openHistoryMatch('${m.id}')"><span>${m.stage==='group'?`小组第${m.round}轮`:m.stage==='third-place'?'季军赛':KNOCKOUT_NAMES[m.roundIndex]}</span><strong>${h(teamById(m.home).name)} ${koFinalScore(m,'home')} : ${koFinalScore(m,'away')} ${h(teamById(m.away).name)}</strong><span>查看战报 →</span></button>`).join('')}</div>`;
}
