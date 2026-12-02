const KNOCKOUT_NAMES = ['32强', '16强', '8强', '半决赛', '决赛'];
function teamById(id) { return TEAMS_DATA.find(t => t.id === id); }
function fixtureId(d) { return d.kind === 'group' ? `group-${d.home}-${d.away}` : `ko-${d.roundIndex}-${d.matchIndex}`; }
function groupDescriptor(m) { return { ...m, kind: 'group' }; }
function koDescriptor(roundIndex, matchIndex) {
  const match = Game.knockoutBracket?.rounds[roundIndex]?.matches[matchIndex];
  return match ? { kind:'knockout', roundIndex, matchIndex, home:match.home.team.id, away:match.away.team.id } : null;
}
function playedFixture(d) { return Game.matchHistory.find(m => m.id === fixtureId(d)); }
function isUserFixture(d) { return d.home === Game.selectedTeam || d.away === Game.selectedTeam; }
function startTournament() {
  if (Game.lineup.length !== 11) return;
  Game.tournamentStarted = true; Game.matchHistory = []; Game.groupRound = 1; Game.viewedGroupRound = 1;
  Game.groupStageCompleted = false; Game.knockoutBracket = null; Game.knockoutComplete = false;
  Game.liveMatch = null; Game.matchReport = null; Game.matchQueue = null; Game.isChampion = false;
  recomputeUserStats(); renderTournament(); saveGame();
}
function computeGroupStandings(group) {
  return TEAMS_DATA.filter(t => t.group === group).map(team => {
    let pts=0,w=0,d=0,l=0,gf=0,ga=0,played=0;
    Game.matchHistory.filter(m => m.stage === 'group' && (m.home === team.id || m.away === team.id)).forEach(m => {
      played++; const own=m.home===team.id?m.homeScore:m.awayScore, other=m.home===team.id?m.awayScore:m.homeScore;
      gf+=own;ga+=other;
      if(m.forfeitWinner){if(m.forfeitWinner===(m.home===team.id?'home':'away')){pts+=3;w++;}else l++;}
      else if(own>other){pts+=3;w++;}else if(own===other){pts++;d++;}else l++;
    });
    return { team,pts,w,d,l,gf,ga,gd:gf-ga,played };
  }).sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.team.id.localeCompare(b.team.id));
}
function getKnockoutQualifiers() {
  const top=[],third=[];
  'ABCDEFGHIJKL'.split('').forEach(group=>{
    const rows=computeGroupStandings(group);
    top.push({...rows[0],group,rank:'小组第一'},{...rows[1],group,rank:'小组第二'});
    third.push({...rows[2],group,rank:'最佳第三名'});
  });
  third.sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.team.id.localeCompare(b.team.id));
  return [...top,...third.slice(0,8)];
}
function checkGroupStageComplete() {
  const incomplete=[1,2,3].find(round=>GROUP_MATCHES.filter(m=>m.round===round).some(m=>!playedFixture(groupDescriptor(m))));
  Game.groupRound=incomplete||3; Game.groupStageCompleted=!incomplete;
}
function showKnockoutBracket(qualifiers) {
  const seeded=[...qualifiers].sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.team.id.localeCompare(b.team.id)).map(q=>({
    ...q,team:{id:q.team.id,name:q.team.name,flag:q.team.flag,group:q.team.group,strength:q.team.strength}
  }));
  const matches=Array.from({length:16},(_,i)=>({home:seeded[i],away:seeded[31-i],result:null}));
  Game.knockoutBracket={rounds:KNOCKOUT_NAMES.map((name,i)=>({name,matches:i===0?matches:[]})),currentRound:0,
    userEliminated:!seeded.some(q=>q.team.id===Game.selectedTeam),isChampion:false,champion:null};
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
    Game.isChampion=bracket.isChampion;Game.knockoutComplete=true;return;
  }
  const next=bracket.rounds[ri+1];
  if(!next.matches.length) for(let i=0;i<round.matches.length;i+=2) next.matches.push({home:round.matches[i].winner,away:round.matches[i+1].winner,result:null});
  bracket.currentRound=ri+1;
}
function resultWinnerSide(result) {
  if(result.forfeitWinner)return result.forfeitWinner;
  if(result.penalties)return result.penalties.winner;
  return koFinalScore(result,'home')>koFinalScore(result,'away')?'home':'away';
}
function commitFinishedMatch(match) {
  if(match.status!=='finished')return;
  const d=match.descriptor;
  if(Game.matchHistory.some(m=>m.id===match.id)){match.committed=true;return;}
  const result=matchStateResult(match);
  result.stage=d.kind==='group'?'group':d.roundIndex===4?'final':'knockout';
  result.round=d.round;result.group=d.group;result.roundIndex=d.roundIndex;result.matchIndex=d.matchIndex;
  Game.matchHistory.push(result);
  if(d.kind==='knockout'){
    const entry=Game.knockoutBracket.rounds[d.roundIndex].matches[d.matchIndex];
    entry.result=result;const winner=resultWinnerSide(result);
    entry.winner=entry[winner];entry.loser=entry[winner==='home'?'away':'home'];
    if(entry.loser.team.id===Game.selectedTeam)Game.knockoutBracket.userEliminated=true;
    advanceKnockoutIfReady();
  }else checkGroupStageComplete();
  match.committed=true;recomputeUserStats();saveGame();
}
function currentRoundFixtures() {
  if(Game.knockoutBracket){
    const ri=Game.knockoutBracket.currentRound;
    return Game.knockoutBracket.rounds[ri].matches.map((_,i)=>koDescriptor(ri,i));
  }
  return GROUP_MATCHES.filter(m=>m.round===Game.viewedGroupRound).map(groupDescriptor);
}
function fixtureIsAvailable(d) {
  if(playedFixture(d))return true;
  return d.kind==='group'?!Game.knockoutBracket&&d.round===Game.groupRound:Game.knockoutBracket&&d.roundIndex===Game.knockoutBracket.currentRound;
}
function createFixtureMatch(d) {
  const homeTeam=teamById(d.home),awayTeam=teamById(d.away);
  const home=d.home===Game.selectedTeam?Game.lineup:generateAILineup(homeTeam);
  const away=d.away===Game.selectedTeam?Game.lineup:generateAILineup(awayTeam);
  // All remaining registered players are eligible substitutes for each new match.
  const homeBench=generateAIBench(homeTeam,home),awayBench=generateAIBench(awayTeam,away);
  return createMatchState(d.home,d.away,home,away,homeBench,awayBench,{id:fixtureId(d),descriptor:d,knockout:d.kind==='knockout',
    userSide:d.home===Game.selectedTeam?'home':d.away===Game.selectedTeam?'away':null,
    homeTactic:d.home===Game.selectedTeam?Game.tactic:'balanced',awayTactic:d.away===Game.selectedTeam?Game.tactic:'balanced'});
}
function openFixture(d) {
  if(!d||!fixtureIsAvailable(d))return;
  if(Game.liveMatch&&Game.liveMatch.status!=='finished'){
    showScreen('screen-match');renderMatchView();return;
  }
  stopMatchClock();
  const result=playedFixture(d);
  if(result){Game.liveMatch=null;Game.matchReport=result;}
  else{
    const match=createFixtureMatch(d);Game.matchReport=null;Game.managerMessage='';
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
  if(Game.liveMatch&&Game.liveMatch.status!=='finished')return;
  const result=Game.matchHistory.find(m=>m.id===id);if(!result)return;
  stopMatchClock();Game.matchQueue=null;Game.liveMatch=null;Game.matchReport=result;showScreen('screen-match');renderMatchView();
}
function startRoundQueue(othersOnly) {
  if(Game.liveMatch&&Game.liveMatch.status!=='finished'){showScreen('screen-match');renderMatchView();return;}
  const fixtures=currentRoundFixtures().filter(d=>!playedFixture(d)&&fixtureIsAvailable(d)&&(!othersOnly||!isUserFixture(d)));
  if(!fixtures.length)return;
  Game.matchQueue={items:fixtures,index:0,othersOnly};openFixture(fixtures[0]);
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
  const home=teamById(d.home),away=teamById(d.away),result=playedFixture(d),user=isUserFixture(d);
  const available=fixtureIsAvailable(d),score=result?`${koFinalScore(result,'home')} : ${koFinalScore(result,'away')}`:'VS';
  const onclick=result?`openHistoryMatch('${result.id}')`:d.kind==='group'?`simulateGroupMatch('${d.home}','${d.away}')`:`simulateOneKoMatch(${d.roundIndex},${d.matchIndex})`;
  return `<article class="fixture-card ${user?'user-fixture':''}" id="match-${d.home}-${d.away}">
    <div class="fixture-eyebrow">${user?'你的比赛':d.kind==='group'?`${d.group}组`:'淘汰赛'} ${result?'· 已结束':''}</div>
    <div class="fixture-teams"><span>${teamFlagHTML(home)} ${h(home.name)}</span><strong>${score}</strong><span>${teamFlagHTML(away)} ${h(away.name)}</span></div>
    ${result?.penalties?`<p class="fixture-note">点球 ${result.penalties.home} : ${result.penalties.away}</p>`:''}
    ${result?.forfeitWinner?'<p class="fixture-note">人数不足，比赛终止</p>':''}
    <button class="btn ${user?'btn-primary':'btn-ghost'}" ${available?'':'disabled'} onclick="${onclick}">${result?'查看战报':user?'制定战术 · 进入比赛':'模拟比赛'}</button></article>`;
}
function standingsHTML(group) {
  return `<div class="table-scroll"><table class="standings-table"><thead><tr><th>#</th><th>球队</th><th>赛</th><th>胜</th><th>平</th><th>负</th><th>进/失</th><th>净胜</th><th>积分</th></tr></thead><tbody>${computeGroupStandings(group).map((s,i)=>`<tr class="${s.team.id===Game.selectedTeam?'user-team':''}"><td>${i+1}</td><td>${teamFlagHTML(s.team)} ${h(s.team.name)}</td><td>${s.played}</td><td>${s.w}</td><td>${s.d}</td><td>${s.l}</td><td>${s.gf}/${s.ga}</td><td>${s.gd}</td><td class="pts">${s.pts}</td></tr>`).join('')}</tbody></table></div>`;
}
function renderTournament() {
  if(!Game.tournamentStarted)return;
  checkGroupStageComplete();
  const team=teamById(Game.selectedTeam),bracket=Game.knockoutBracket;
  const ownMatches=Game.matchHistory.filter(m=>m.home===team.id||m.away===team.id);
  let html=`<div class="journey-header"><div><span class="eyebrow">${teamFlagHTML(team)} ${h(team.name)}</span><h2>${bracket?KNOCKOUT_NAMES[bracket.currentRound]:'小组赛'}</h2><p>已完成 ${ownMatches.length} 场自己的比赛 · ${Game.stats.wins}胜 ${Game.stats.draws}平 ${Game.stats.losses}负</p></div><span class="tactic-chip">默认战术：${TACTICS[Game.tactic].name}</span></div>`;
  if(bracket?.userEliminated||Game.knockoutComplete){
    html+=`<div class="journey-notice">${Game.isChampion?'🏆 恭喜夺冠！':bracket?.userEliminated?'你的征程已结束，可以继续查看其他比赛。':'本届赛事已结束。'} ${bracket?.champion?`冠军：${h(bracket.champion.name)}`:''}<button class="btn btn-gold" onclick="showFinalResult(Game.isChampion)">查看我的总结</button></div>`;
  }
  if(!bracket){
    html+=`<div class="round-tabs">${[1,2,3].map(r=>`<button class="pool-tab ${Game.viewedGroupRound===r?'active':''}" ${r>Game.groupRound?'disabled':''} onclick="setViewedRound(${r})">小组第${r}轮</button>`).join('')}</div>`;
  }
  const fixtures=currentRoundFixtures(),pending=fixtures.filter(d=>!playedFixture(d)&&fixtureIsAvailable(d));
  const others=pending.filter(d=>!isUserFixture(d));
  html+=`<div class="round-actions"><button class="btn btn-primary" id="queue-all" ${pending.length?'':'disabled'} onclick="startRoundQueue(false)">逐场模拟整轮 <small>${pending.length}场待赛</small></button><button class="btn btn-ghost" id="queue-others" ${others.length?'':'disabled'} onclick="startRoundQueue(true)">逐场模拟其余比赛 <small>${others.length}场待赛</small></button></div><p class="round-help">${bracket?'':'覆盖本轮全部小组，'}每次只进行一场，赛后点击“下一场”继续；你的比赛由你制定战术和换人。</p>`;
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
  area.innerHTML=`<h3>我的比赛回顾</h3><div class="recap-list">${matches.map(m=>`<button class="recap-row" onclick="openHistoryMatch('${m.id}')"><span>${m.stage==='group'?`小组第${m.round}轮`:KNOCKOUT_NAMES[m.roundIndex]}</span><strong>${h(teamById(m.home).name)} ${koFinalScore(m,'home')} : ${koFinalScore(m,'away')} ${h(teamById(m.away).name)}</strong><span>查看战报 →</span></button>`).join('')}</div>`;
}
