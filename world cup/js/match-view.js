let matchClock = null;
function stopMatchClock() { if(matchClock!==null){clearInterval(matchClock);matchClock=null;} }
function startMatchClock() {
  stopMatchClock();
  if(Game.liveMatch?.status==='playing')matchClock=setInterval(tickLiveMatch,Game.matchSpeed);
}
function tickLiveMatch() {
  const match=Game.liveMatch;if(!match||match.status!=='playing'){stopMatchClock();return;}
  stepMatchState(match);
  if(match.status!=='playing')stopMatchClock();
  if(match.status==='finished')commitFinishedMatch(match);
  renderMatchView();saveGame();
}
function captureMatchClockIntent(event) {
  const match=Game.liveMatch;
  if(!match||match.status==='finished')return;
  if(event.type==='pointerdown'&&event.button!==0)return;
  if(event.type==='keydown'){
    if(!['Enter',' '].includes(event.key))return;
    if(event.repeat){event.preventDefault();return;}
  }
  event.currentTarget.dataset.clockIntent=match.status==='playing'?'pause':'resume';
  event.currentTarget.dataset.clockMatchId=match.id;
}
function toggleMatchClock(event) {
  const match=Game.liveMatch;if(!match||match.status==='finished')return;
  const button=event?.currentTarget;
  const intent=button?.dataset.clockMatchId===match.id?button.dataset.clockIntent:null;
  if(button){delete button.dataset.clockIntent;delete button.dataset.clockMatchId;}
  // Honor what was pressed, even if a minute tick reached half-time before release.
  if(intent==='pause'||(!intent&&match.status==='playing')){pauseMatchState(match);stopMatchClock();}
  else if(match.status!=='playing'){
    if(match.status==='prematch'&&match.userSide){
      Game.lineup=cloneMatchValue(match.sides[match.userSide].lineup);
      Game.draftSlots=cloneMatchValue(Game.lineup);
      Game.bench=generateAIBench(teamById(Game.selectedTeam),Game.lineup);
    }
    resumeMatchState(match);startMatchClock();
  }
  Game.managerMessage='';renderMatchView();saveGame();
}
function setMatchSpeed(value) {
  const speed=Number(value);if(![1200,600,200].includes(speed))return;
  Game.matchSpeed=speed;startMatchClock();saveGame();
}
function chooseMatchTactic(tactic) {
  const match=Game.liveMatch;if(!match?.userSide)return;
  if(changeMatchTactic(match,match.userSide,tactic)){
    Game.tactic=tactic;Game.managerMessage=`已切换为${TACTICS[tactic].name}，从下一分钟生效`;
    renderMatchView();saveGame();
  }
}
function eventDescription(event) {
  switch(event.type){
    case 'kickoff':return '比赛开始';
    case 'goal':return `${event.player_name}${event.isOwnGoal?'（乌龙球）':''} 进球${event.score?` · ${event.score.home} : ${event.score.away}`:''}`;
    case 'yellow':return `${event.player_name} 领到黄牌`;
    case 'red':return `${event.player_name} ${event.secondYellow?'两黄变一红':'被直接红牌罚下'}`;
    case 'substitution':return `${event.outName} → ${event.player_name} · ${POSITION_LABELS[event.slotPosition]||event.slotPosition}${event.adaptation<1?` · 能力${positionPercent(event.adaptation)}`:''}${event.reason==='protect-booking'?' · 保护黄牌球员':event.reason==='goalkeeper-cover'?' · 门将补位':''}`;
    case 'tactic':return `战术调整：${TACTICS[event.tactic]?.name||'均衡'}`;
    case 'halftime':return event.minute===105?'加时中场休息':'中场休息';
    case 'restart':return event.half==='extra-halftime'?'加时下半场开始':'下半场开始';
    case 'extra-break':return '90分钟战平 · 准备加时，换人上限增加至6人';
    case 'extra-start':return '加时赛开始';
    case 'penalties-break':return '120分钟战平 · 准备点球大战';
    case 'penalties-start':return '点球大战开始';
    case 'penalty':return `第${event.round}轮 · ${event.player_name} ${event.scored?'罚进':'罚失'}`;
    case 'fulltime':return event.reason==='insufficient-players'?'一方不足7人，比赛终止': '比赛结束';
    default:return '';
  }
}
function timelineHTML(events,home,away) {
  const icons={goal:'⚽',yellow:'🟨',red:'🟥',substitution:'⇄',tactic:'↗',penalty:'◎'};
  return events.length?events.map(event=>{
    const side=event.team===home?'home':event.team===away?'away':'neutral';
    const team=event.team?teamById(event.team):null;
    return `<li class="timeline-event ${side} event-${event.type}"><time>${event.phase==='penalties'&&event.type==='penalty'?'点球':`${event.minute}′`}</time><span class="event-node">${icons[event.type]||'•'}</span><div class="event-content">${team?`<span class="event-team">${teamFlagHTML(team)} ${h(team.name)}</span>`:''}<p>${h(eventDescription(event))}</p></div></li>`;
  }).join(''):'<li class="empty-state">选择战术，准备开球。比赛事件将在这里实时更新。</li>';
}
function statsHTML(stats,home,away) {
  const rows=[['控球率','possession','%'],['射门','shots',''],['射正','shotsOnTarget','']];
  return `<aside class="live-stats"><h3>比赛数据</h3><div class="stats-team-labels"><span>${h(teamById(home).name)}</span><span>${h(teamById(away).name)}</span></div>${rows.map(([label,key,suffix])=>{
    const a=stats.home[key],b=stats.away[key],total=a+b;
    return `<div class="live-stat" data-stat="${key}"><div class="live-stat-values"><strong>${a}${suffix}</strong><span>${label}</span><strong>${b}${suffix}</strong></div><div class="stat-bar"><span style="width:${total?a/total*100:50}%"></span></div></div>`;
  }).join('')}</aside>`;
}
function managerHTML(match) {
  if(!match.userSide||match.status==='finished')return '';
  const side=match.sides[match.userSide],editable=canManageMatch(match);
  if(!editable)return `<div class="manager-collapsed"><span>${TACTICS[side.tactic].name} · 已换${side.usedSubs}/${substitutionLimit(match)}人</span><span>点击暂停，随时调整战术或换人</span></div>`;
  return `<section class="manager-panel"><div class="panel-heading"><h3>${match.status==='prematch'?'赛前部署':'经理决策'}</h3><span>${match.status==='prematch'?'赛前调整不占名额':`已换${side.usedSubs}/${substitutionLimit(match)}人`}</span></div>
    <div class="tactic-options">${Object.entries(TACTICS).map(([id,t])=>`<button class="tactic-option ${id===side.tactic?'selected':''}" data-tactic="${id}" aria-pressed="${id===side.tactic}" title="${h(t.description)}" onclick="chooseMatchTactic('${id}')">${t.name}</button>`).join('')}</div>
    <p class="tactic-description">${h(TACTICS[side.tactic].description)}</p>
    <div class="substitution-form"><label>换下<select id="sub-out" onchange="updateSubstitutionOptions()">${side.lineup.map((p,i)=>p?`<option value="${i}">${h(POSITION_LABELS[side.slotCodes[i]])} · ${h(p.name)} ${displayRating(p.rating)}${side.yellows[p.id]?' · 黄牌':''}</option>`:'').join('')}</select></label>
    <label>登场位置<select id="sub-target" onchange="updateSubstitutionIncoming()"></select></label>
    <label>换上<select id="sub-in" onchange="updateSubstitutionPreview()"></select></label>
    <button class="btn btn-primary" id="confirm-substitution" ${match.status!=='prematch'&&side.usedSubs>=substitutionLimit(match)?'disabled':''} onclick="confirmLiveSubstitution()">${match.status==='prematch'?'调整首发':'确认换人'}</button></div>
    <p id="substitution-preview" class="sub-preview"></p><p class="manager-message" role="status">${h(Game.managerMessage||'')}</p>
    ${side.sentOff.length?`<p class="fit-warning">已罚下${side.sentOff.length}人，无法直接补回；门将被罚下时可换下另一名场上球员，派替补门将登场。</p>`:''}</section>`;
}
function updateSubstitutionOptions() {
  const match=Game.liveMatch;if(!match?.userSide||!$('sub-out'))return;
  const side=match.sides[match.userSide],out=Number($('sub-out').value);
  const choices=[out,...side.slotCodes.map((code,i)=>code==='GK'&&side.lineup[i]===null?i:-1).filter(i=>i>=0&&i!==out)];
  $('sub-target').innerHTML=choices.map(i=>`<option value="${i}">${h(POSITION_LABELS[side.slotCodes[i]])}${i!==out?'（补位门将）':''}</option>`).join('');
  updateSubstitutionIncoming();
}
function updateSubstitutionIncoming() {
  const match=Game.liveMatch;if(!match?.userSide||!$('sub-target'))return;
  const side=match.sides[match.userSide],slot=side.slotCodes[Number($('sub-target').value)];
  $('sub-in').innerHTML=[...side.bench].sort((a,b)=>effectiveRating(b,slot)-effectiveRating(a,slot)).map(p=>`<option value="${p.id}">${h(p.name)} · ${displayRating(effectiveRating(p,slot))} ${positionFitText(positionFactor(p,slot))}</option>`).join('');
  updateSubstitutionPreview();
}
function updateSubstitutionPreview() {
  const match=Game.liveMatch;if(!match?.userSide||!$('sub-in'))return;
  const side=match.sides[match.userSide],p=side.bench.find(p=>p.id===$('sub-in').value),slot=side.slotCodes[Number($('sub-target').value)];
  $('substitution-preview').textContent=p?`${p.name} · 可踢：${positionsText(p)} · 登场能力${displayRating(effectiveRating(p,slot))}（${positionFitText(positionFactor(p,slot))}）`:'暂无可用替补';
  $('substitution-preview').className=`sub-preview ${p&&positionFactor(p,slot)<1?'fit-warning':'fit-good'}`;
}
function confirmLiveSubstitution() {
  const match=Game.liveMatch;if(!match?.userSide||!$('sub-in'))return;
  const result=substituteMatchPlayer(match,match.userSide,Number($('sub-out').value),$('sub-in').value,Number($('sub-target').value));
  Game.managerMessage=result.message;renderMatchView();saveGame();
}
function matchClockLabel(match) {
  if(match.status==='finished')return match.forfeitWinner?'比赛终止':'全场结束';
  if(match.phase==='penalties')return '点球大战';
  if(match.status==='prematch')return '赛前准备';
  if(match.status==='break')return {halftime:'中场休息',extra:'准备加时','extra-halftime':'加时中场',penalties:'准备点球大战'}[match.breakType];
  return `${match.phase==='extra'?'加时 · ':''}${match.minute}′${match.status==='paused'?' · 已暂停':''}`;
}
function matchActionLabel(match) {
  if(match.status==='playing')return 'Ⅱ 暂停比赛';
  if(match.status==='prematch')return '▶ 开球';
  if(match.breakType==='penalties')return '▶ 开始点球大战';
  if(match.breakType==='extra')return '▶ 开始加时';
  if(match.status==='break')return '▶ 下半场开始';
  return '▶ 继续比赛';
}
function renderMatchView() {
  const match=Game.liveMatch,result=Game.matchReport;
  if(!match&&!result)return;
  const oldTimeline=$('event-timeline');
  const oldScroll=oldTimeline?.scrollTop||0,atBottom=!oldTimeline||oldTimeline.scrollHeight-oldTimeline.clientHeight-oldScroll<60;
  const home=match?.home||result.home,away=match?.away||result.away;
  const score=match?.score||{home:koFinalScore(result,'home'),away:koFinalScore(result,'away')};
  const finished=!match||match.status==='finished',penalties=match?.penalties||result?.penalties;
  const events=match?.events||result.events||[];
  const stats=match?liveMatchStats(match):result.stats;
  const queue=Game.matchQueue,queueText=queue?`逐场赛程 · ${queue.index+1}/${queue.items.length}`:'比赛中心';
  const next=queue&&queue.index+1<queue.items.length;
  const container=$('match-container');
  if(!container.querySelector('[data-match-shell]')){
    container.innerHTML='<div data-match-shell><div class="match-heading" id="match-heading-content"></div><section class="live-scoreboard" id="match-scoreboard"></section><div class="match-control-bar" id="match-controls"></div><div class="live-layout" id="match-layout"></div></div>';
  }
  $('match-heading-content').innerHTML=`<span class="eyebrow">${queueText}</span><span>${match?.userSide?'由你执教':'赛后战报'}</span>`;
  $('match-scoreboard').innerHTML=`<div class="score-team ${home===Game.selectedTeam?'my-team':''}"><span>${teamFlagHTML(teamById(home))}</span><h2>${h(teamById(home).name)}</h2></div><div class="score-center"><span class="match-clock ${match?.status==='playing'?'running':''}" id="match-clock">${match?matchClockLabel(match):'全场结束'}</span><strong id="live-score">${score.home} : ${score.away}</strong>${penalties?`<span class="penalty-score">点球 ${penalties.home} : ${penalties.away}</span>`:''}</div><div class="score-team ${away===Game.selectedTeam?'my-team':''}"><span>${teamFlagHTML(teamById(away))}</span><h2>${h(teamById(away).name)}</h2></div>`;
  const controls=$('match-controls');
  if(finished){
    controls.dataset.mode='finished';
    controls.innerHTML=`<button class="btn btn-gold" id="next-match" onclick="continueMatchQueue()">${next?'下一场 →':'返回赛程'}</button>${next?'<button class="btn btn-ghost" onclick="returnToFixtures()">结束逐场查看</button>':''}`;
  }else{
    // These nodes stay connected for the whole live match. Replacing them on a
    // timer can swallow a click between pointer-down/up and lose keyboard focus.
    if(controls.dataset.mode!=='live'){
      controls.dataset.mode='live';
      controls.innerHTML='<button class="btn" id="toggle-match" onpointerdown="captureMatchClockIntent(event)" onkeydown="captureMatchClockIntent(event)" onpointercancel="delete this.dataset.clockIntent;delete this.dataset.clockMatchId" onclick="toggleMatchClock(event)"></button><label class="speed-control">时间速度<select id="match-speed" onchange="setMatchSpeed(this.value)"><option value="1200">舒缓</option><option value="600">标准</option><option value="200">快速</option></select></label><span class="match-control-note">离开页面或切到后台时自动暂停</span>';
    }
    const toggle=$('toggle-match');
    toggle.className=`btn ${match.status==='playing'?'btn-ghost':'btn-primary'}`;
    toggle.textContent=matchActionLabel(match);
    toggle.setAttribute('aria-pressed',String(match.status!=='playing'));
    $('match-speed').value=String(Game.matchSpeed);
  }
  $('match-layout').innerHTML=`<div class="live-main">${match?managerHTML(match):''}<section class="timeline-panel"><div class="panel-heading"><h3>比赛事件</h3><span>${match?.status==='playing'?'实时更新':finished?'完整回顾':'时钟已暂停'}</span></div><ol class="event-timeline" id="event-timeline">${timelineHTML(events,home,away)}</ol></section></div>${statsHTML(stats,home,away)}`;
  const timeline=$('event-timeline');timeline.scrollTop=atBottom?timeline.scrollHeight:oldScroll;
  if($('sub-out'))updateSubstitutionOptions();
}

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&Game.liveMatch?.status==='playing'){pauseMatchState(Game.liveMatch);stopMatchClock();renderMatchView();saveGame();}
});
window.addEventListener('beforeunload',()=>{
  if(Game.liveMatch?.status==='playing')pauseMatchState(Game.liveMatch);
  saveGame();
});
