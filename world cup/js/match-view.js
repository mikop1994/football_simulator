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
    if(!commitMatchDraft())return;
    Game.formationDraft=null;
    if(match.status==='prematch'&&match.userSide){
      const availability=repairPrematchAvailability(match);
      if(!availability.ok){Game.managerMessage=availability.message;renderMatchView();return;}
      const side=match.sides[match.userSide];
      if(side.formationId===Game.selectedFormation&&side.lineup.every(Boolean)){
        Game.lineup=cloneMatchValue(side.lineup);
        Game.draftSlots=cloneMatchValue(Game.lineup);
        Game.bench=generateAIBench(teamById(Game.selectedTeam),Game.lineup);
      }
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
    Game.tactic=tactic;Game.managerMessage='';
    renderMatchView();saveGame();
  }
}
function chooseMatchFormation() {
  const match=Game.liveMatch;if(!match?.userSide)return;
  if(commitMatchDraft()){renderMatchView();saveGame();}
}
function commitMatchDraft() {
  const match=Game.liveMatch;if(!match?.userSide||!Game.formationDraft)return true;
  const draft=matchPositionDraft(match),side=match.sides[match.userSide];
  if(draft.formationId===side.formationId&&draft.playerIds.every((id,i)=>id===(side.lineup[i]?.id||null)))return true;
  const pairs=Object.entries(draft.replacements||{}).map(([inId,outId])=>({inId,outId}));
  const result=applyMatchPlan(match,match.userSide,draft.formationId,draft.playerIds,pairs);
  if(result.ok)Game.formationDraft=null;
  Game.managerMessage=result.message;
  if(!result.ok){renderMatchView();saveGame();}
  return result.ok;
}
function advanceMatchMinute() {
  const match=Game.liveMatch;
  if(!match||['playing','prematch','finished'].includes(match.status)||!commitMatchDraft())return;
  stopMatchClock();resumeMatchState(match);stepMatchState(match);
  if(match.status==='playing')pauseMatchState(match);
  if(match.status==='finished')commitFinishedMatch(match);
  renderMatchView();saveGame();
}
function matchPositionDraft(match) {
  const side=match.sides[match.userSide],signature=JSON.stringify([side.formationId,side.lineup.map(p=>p?.id||null)]);
  const draft=Game.formationDraft;
  if(!draft||draft.matchId!==match.id||draft.signature!==signature){
    Game.formationDraft={matchId:match.id,signature,formationId:side.formationId,playerIds:side.lineup.map(p=>p?.id||null),selection:null,replacements:{}};
  }
  return Game.formationDraft;
}
function previewMatchFormation(formationId) {
  const match=Game.liveMatch;if(!match?.userSide||!canManageMatch(match)||!FORMATIONS.some(f=>f.id===formationId))return;
  const draft=matchPositionDraft(match);draft.formationId=formationId;draft.open=true;
  renderMatchView();$('match-formation')?.focus();saveGame();
}
function setMatchPosition(index,playerId) {
  const match=Game.liveMatch;if(!match?.userSide||!canManageMatch(match)||!Number.isInteger(index)||index<0||index>10)return;
  const side=match.sides[match.userSide],draft=matchPositionDraft(match),id=playerId||null,from=draft.playerIds.indexOf(id);
  if(from===index)return;
  if(from>=0)[draft.playerIds[index],draft.playerIds[from]]=[draft.playerIds[from],draft.playerIds[index]];
  else{
    if(![...activePlayers(side),...side.bench].some(p=>p.id===id))return;
    if(!draft.playerIds[index]){Game.managerMessage='红牌空位不能补人';renderMatchView();return;}
    draft.replacements ||= {};
    const previous=draft.playerIds[index],outId=draft.replacements[previous]||previous;
    delete draft.replacements[previous];
    if(!activePlayers(side).some(p=>p.id===id))draft.replacements[id]=outId;
    draft.playerIds[index]=id;
  }
  draft.selection=null;Game.managerMessage='';renderMatchView();saveGame();
}
function resetMatchPositions() {
  Game.formationDraft=null;Game.managerMessage='';renderMatchView();saveGame();
}
let matchDrag=null,lastMatchDragAt=0;
function selectPitchSlot(index) {
  if(Date.now()-lastMatchDragAt<300)return;
  const match=Game.liveMatch;if(!match?.userSide||!canManageMatch(match))return;
  const draft=matchPositionDraft(match),selected=draft.selection;
  if(selected?.kind==='bench'){setMatchPosition(index,selected.id);return;}
  if(selected?.kind==='field'&&selected.index!==index){
    [draft.playerIds[index],draft.playerIds[selected.index]]=[draft.playerIds[selected.index],draft.playerIds[index]];
    draft.selection=null;
  }else draft.selection=selected?null:{kind:'field',index};
  Game.managerMessage='';renderMatchView();saveGame();
}
function selectBenchPlayer(id) {
  if(Date.now()-lastMatchDragAt<300)return;
  const match=Game.liveMatch;if(!match?.userSide||!canManageMatch(match))return;
  const draft=matchPositionDraft(match);
  if(draft.selection?.kind==='field'){setMatchPosition(draft.selection.index,id);return;}
  draft.selection=draft.selection?.id===id?null:{kind:'bench',id};renderMatchView();saveGame();
}
function scrollMatchBench(direction){const el=document.querySelector('.match-bench-tray');if(el)el.scrollBy({left:direction*el.clientWidth*.8,behavior:'smooth'});}
function beginMatchDrag(event,kind,value) {
  if(matchDrag||event.button!==0||!Game.liveMatch?.userSide||!canManageMatch(Game.liveMatch))return;
  matchDrag={pointerId:event.pointerId,kind,index:kind==='field'?Number(value):null,id:kind==='bench'?value:null,
    x:event.clientX,y:event.clientY,source:event.currentTarget,ghost:null,target:null};
}
function moveMatchDrag(event) {
  const drag=matchDrag;if(!drag||drag.pointerId!==event.pointerId)return;
  if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<7)return;
  event.preventDefault();
  if(!drag.ghost){
    drag.source.setPointerCapture?.(event.pointerId);
    drag.ghost=drag.source.cloneNode(true);drag.ghost.removeAttribute('id');drag.ghost.removeAttribute('onpointerdown');drag.ghost.removeAttribute('onclick');
    drag.ghost.removeAttribute('data-pitch-slot');drag.ghost.removeAttribute('data-bench-player');drag.ghost.setAttribute('aria-hidden','true');drag.ghost.tabIndex=-1;
    drag.ghost.className='match-drag-ghost';document.body.appendChild(drag.ghost);drag.source.classList.add('dragging');
    drag.frame=requestAnimationFrame(scrollMatchDrag);
  }
  drag.clientX=event.clientX;drag.clientY=event.clientY;
  drag.ghost.style.left=`${event.clientX}px`;drag.ghost.style.top=`${event.clientY-24}px`;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-pitch-slot],[data-bench-player]');
  drag.target?.classList.remove('drop-target');drag.target=target;target?.classList.add('drop-target');
}
function scrollMatchDrag() {
  const drag=matchDrag;if(!drag?.ghost)return;
  const y=drag.clientY,topEdge=Math.max(75,($('match-controls')?.getBoundingClientRect().bottom||0)+24);
  let delta=0;
  if(y<topEdge)delta=-Math.min(18,4+(topEdge-y)*.2);
  else if(y>window.innerHeight-65)delta=Math.min(18,4+(y-window.innerHeight+65)*.2);
  const direction=Math.sign(delta);
  if(direction!==drag.edgeDirection){drag.edgeDirection=direction;drag.edgeSince=Date.now();}
  if(Date.now()-(drag.edgeSince||0)<100)delta=0;
  if(delta){
    window.scrollBy({top:delta,behavior:'instant'});
    const target=document.elementFromPoint(drag.clientX,y)?.closest('[data-pitch-slot],[data-bench-player]');
    drag.target?.classList.remove('drop-target');drag.target=target;target?.classList.add('drop-target');
  }
  drag.frame=requestAnimationFrame(scrollMatchDrag);
}
function endMatchDrag(event,cancelled=false) {
  const drag=matchDrag;if(!drag||drag.pointerId!==event.pointerId)return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-pitch-slot],[data-bench-player]');
  const moved=Boolean(drag.ghost);
  if(drag.frame)cancelAnimationFrame(drag.frame);
  drag.ghost?.remove();drag.source.classList.remove('dragging');drag.target?.classList.remove('drop-target');
  if(drag.source.hasPointerCapture?.(event.pointerId))drag.source.releasePointerCapture(event.pointerId);
  matchDrag=null;
  if(!moved)return;
  lastMatchDragAt=Date.now();
  if(cancelled||!target)return;
  if(target.hasAttribute('data-pitch-slot')){
    const to=Number(target.dataset.pitchSlot);
    if(drag.kind==='bench')setMatchPosition(to,drag.id);
    else{
      const match=Game.liveMatch;if(!match?.userSide||!canManageMatch(match))return;
      const draft=matchPositionDraft(match);[draft.playerIds[to],draft.playerIds[drag.index]]=[draft.playerIds[drag.index],draft.playerIds[to]];
      draft.selection=null;renderMatchView();saveGame();
    }
  }else if(drag.kind==='field')setMatchPosition(drag.index,target.dataset.benchPlayer);
}
function matchPositionEditorHTML(match,draft) {
  const side=match.sides[match.userSide],formation=FORMATIONS.find(f=>f.id===draft.formationId);
  if(!formation)return '';
  const players=[...activePlayers(side),...side.bench],currentIds=new Set(activePlayers(side).map(p=>p.id));
  const incoming=draft.playerIds.filter(id=>id&&!currentIds.has(id)).length;
  const remaining=match.status==='prematch'?null:substitutionLimit(match)-side.usedSubs;
  const selected=draft.selection,selectedSlot=selected?.kind==='field'?formation.positions[selected.index].code:null;
  const selectedPlayer=players.find(p=>p.id===(selected?.kind==='bench'?selected.id:selected?.kind==='field'?draft.playerIds[selected.index]:null));
  const bench=players.filter(p=>!draft.playerIds.includes(p.id)).sort((a,b)=>selectedSlot?matchPlayerRating(side,b,selectedSlot)-matchPlayerRating(side,a,selectedSlot):b.rating-a.rating);
  const pending=draft.formationId!==side.formationId||draft.playerIds.some((id,i)=>id!==(side.lineup[i]?.id||null));
  return `<section class="live-position-editor" id="live-position-editor"><div class="position-editor-heading"><span>${incoming?`待换 ${incoming} 人`:'拖动或点选调位'}${remaining===null?'':` · 剩余 ${remaining} 次换人`}</span><button class="text-button" type="button" onclick="resetMatchPositions()">还原</button></div><div class="tactical-pitch" aria-label="${formation.name}场上阵型"><div class="pitch-markings" aria-hidden="true"></div>${formation.positions.map((slot,i)=>{
    const p=players.find(p=>p.id===draft.playerIds[i]),factor=p?positionFactor(p,slot):0,stamina=p?Math.round(side.fitness[p.id].stamina):0;
    return `<button type="button" class="pitch-player ${p?'':'vacant'} ${selected?.kind==='field'&&selected.index===i?'selected':''} ${p&&!currentIds.has(p.id)?'incoming':''}" data-pitch-slot="${i}" style="left:${slot.x}%;top:${slot.y}%" onpointerdown="beginMatchDrag(event,'field',${i})" onclick="selectPitchSlot(${i})" aria-label="${h(slot.label)}：${h(p?.name||'空位')}" aria-pressed="${selected?.kind==='field'&&selected.index===i}" title="${h(p?`${p.name} · ${positionsText(p)} · 适配${positionPercent(factor)} · 耐力${p.baseAttributes?.physical??p.physical}`:'红牌空位')}"><span class="pitch-role">${h(slot.code)}${p&&factor<1?` <em>${positionPercent(factor)}</em>`:''}</span><strong>${h(p?.name||'空位')}</strong><span class="pitch-stamina ${stamina<40?'low':stamina<65?'tired':''}"><i style="width:${stamina}%"></i></span><small>${p?`${stamina}%`:'少一人'}</small></button>`;
  }).join('')}</div>${selectedPlayer?`<p class="pitch-selection-text">${h(selectedPlayer.name)} · ${h(preferredPositions(selectedPlayer).join('/'))} · 耐力 ${Math.round(selectedPlayer.baseAttributes?.physical??selectedPlayer.physical)} · 剩余体力 ${Math.round(side.fitness[selectedPlayer.id].stamina)}% <button type="button" class="text-button" data-inspect-player="${h(selectedPlayer.id)}" onclick="openMatchPlayerInspector(this.dataset.inspectPlayer)">查看能力</button></p>`:''}<div class="bench-heading"><strong>替补</strong><span>拖到场上换人</span><div class="bench-scroll-actions"><button type="button" onclick="scrollMatchBench(-1)" aria-label="上一组替补">‹</button><button type="button" onclick="scrollMatchBench(1)" aria-label="下一组替补">›</button></div></div><div class="match-bench-tray">${bench.map(p=>{
    const stamina=Math.round(side.fitness[p.id].stamina),out=currentIds.has(p.id);
    return `<button type="button" class="bench-player ${out?'planned-out':''} ${selected?.kind==='bench'&&selected.id===p.id?'selected':''}" data-bench-player="${h(p.id)}" onpointerdown="beginMatchDrag(event,'bench','${p.id}')" onclick="selectBenchPlayer('${p.id}')" aria-pressed="${selected?.kind==='bench'&&selected.id===p.id}" title="${h(p.name)}"><strong>${h(p.name)}</strong><span>${h(preferredPositions(p).join('/'))}${out?' · 待下':''}</span><small>耐力 ${Math.round(p.baseAttributes?.physical??p.physical)} · 体力 ${stamina}%</small></button>`;
  }).join('')}</div><div class="match-plan-actions"><span class="${remaining!==null&&incoming>remaining?'fit-warning':''}">${pending?'调整待确认':'换阵与调位不占名额'}</span><button type="button" class="btn btn-primary" id="apply-match-formation" ${pending?'':'disabled'} onclick="chooseMatchFormation()">应用调整</button></div><details class="position-list"><summary>按名单调整</summary><div class="match-position-grid">${formation.positions.map((slot,i)=>{
    const p=players.find(p=>p.id===draft.playerIds[i]),factor=p?positionFactor(p,slot):0;
    return `<label class="match-position-slot ${p&&factor<1?'position-mismatch':''}"><span class="match-position-label">${h(slot.code)} <small>${h(slot.label)}</small>${p?`<b>${positionPercent(factor)}</b>`:''}</span><select data-match-position="${i}" aria-label="${h(slot.label)}球员" onchange="setMatchPosition(${i},this.value)">${players.map(player=>`<option value="${h(player.id)}" ${player.id===p?.id?'selected':''}>${h(player.name)}</option>`).join('')}${side.lineup.some(p=>!p)?`<option value="" ${!p?'selected':''}>空位</option>`:''}</select><span class="match-position-value">${p?`${displayRating(matchPlayerRating(side,p,slot.code))} · 体力 ${Math.round(side.fitness[p.id].stamina)}%`:'少一人'}</span></label>`;
  }).join('')}</div></details></section>`;
}
function eventDescription(event) {
  switch(event.type){
    case 'kickoff':return '比赛开始';
    case 'goal':return `${event.player_name}${event.isOwnGoal?'（乌龙球）':''} 进球${event.assist_name?` · ${event.assist_name}助攻`:''}${event.score?` · ${event.score.home} : ${event.score.away}`:''}`;
    case 'yellow':return `${event.player_name} 领到黄牌`;
    case 'red':return `${event.player_name} ${event.secondYellow?'两黄变一红':'被直接红牌罚下'}`;
    case 'substitution':return `${event.outName} → ${event.player_name} · ${POSITION_LABELS[event.slotPosition]||event.slotPosition}${event.adaptation<1?` · 能力${positionPercent(event.adaptation)}`:''}${event.reason==='protect-booking'?' · 保护黄牌球员':event.reason==='goalkeeper-cover'?' · 门将补位':event.reason==='fresh-legs'?' · 补充体力':''}`;
    case 'formation':return event.reposition?'调整场上站位':`阵型改为 ${event.formation}`;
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
  }).join(''):'<li class="empty-state">等待开球</li>';
}
function statsHTML(stats,home,away) {
  const rows=[['控球率','possession','%'],['射门','shots',''],['射正','shotsOnTarget','']];
  return `<aside class="live-stats"><h3>比赛数据</h3><div class="stats-team-labels"><span>${h(teamById(home).name)}</span><span>${h(teamById(away).name)}</span></div>${rows.map(([label,key,suffix])=>{
    const a=stats.home[key],b=stats.away[key],total=a+b;
    return `<div class="live-stat" data-stat="${key}"><div class="live-stat-values"><strong>${a}${suffix}</strong><span>${label}</span><strong>${b}${suffix}</strong></div><div class="stat-bar"><span style="width:${total?a/total*100:50}%"></span></div></div>`;
  }).join('')}</aside>`;
}
function playerMonitorHTML(match, result) {
  let slots, players, slotCodes, dismissed;
  if(match?.userSide){
    ensureMatchFitness(match);
    const side=match.sides[match.userSide];
    slots=side.lineup.map(p=>p?.id||null);slotCodes=side.slotCodes;
    players=side.squad.map(p=>({id:p.id,name:p.name,...matchPlayerStats(match,match.userSide,p)}));
    dismissed=side.sentOff;
  }else if(result?.playerReport?.teamId===Game.selectedTeam){
    ({slots,players,slotCodes}=result.playerReport);dismissed=players.filter(p=>p.red).map(p=>p.id);
  }else return '';
  function row(id,i){
    const p=players.find(p=>p.id===id);
    if(!p)return `<tr class="player-vacancy"><td colspan="6">${h(POSITION_LABELS[slotCodes[i]])} · 空位（少一人）</td></tr>`;
    const stamina=Math.round(p.stamina),color=stamina<40?'low':stamina<65?'tired':'';
    return `<tr data-monitor-player="${h(p.id)}"><td><span class="monitor-name" title="${h(p.name)}">${h(p.name)}</span><small>${h(slotCodes[i])} · ${p.minutes}′</small></td><td class="performance-rating">${p.rating.toFixed(1)}</td><td>${p.goals}</td><td>${p.assists}</td><td class="monitor-cards" aria-label="${p.yellows}张黄牌${p.red?'，红牌':''}">${p.yellows?'🟨'.repeat(p.yellows):'—'}${p.red?'🟥':''}</td><td><div class="stamina-track ${color}" role="progressbar" aria-label="${h(p.name)}体力" aria-valuenow="${stamina}" aria-valuemin="0" aria-valuemax="100"><span style="width:${stamina}%"></span></div><small>${stamina}%</small></td></tr>`;
  }
  return `<section class="player-monitor"><div class="panel-heading"><h3>球员表现</h3></div><div class="monitor-scroll"><table><thead><tr><th>球员</th><th title="比赛表现，满分10分">评分</th><th>进</th><th>助</th><th>牌</th><th>体力</th></tr></thead><tbody>${slots.map(row).join('')}</tbody></table></div>${dismissed.length?`<div class="dismissed-players">${dismissed.map(id=>{const p=players.find(p=>p.id===id);return p?`<p>${h(p.name)} · ${p.rating.toFixed(1)}分 · ${p.goals}进${p.assists}助 · ${'🟨'.repeat(p.yellows)}🟥 已罚下</p>`:'';}).join('')}</div>`:''}</section>`;
}
function managerHTML(match) {
  if(!match.userSide||match.status==='finished')return '';
  const side=match.sides[match.userSide],editable=canManageMatch(match);
  if(!editable)return `<div class="manager-collapsed"><span>${side.formationId||'自定义阵型'} · ${TACTICS[side.tactic].name}</span><span>换人 ${side.usedSubs}/${substitutionLimit(match)}</span></div>`;
  const draft=matchPositionDraft(match);
  return `<section class="manager-panel"><div class="panel-heading"><h3>${match.status==='prematch'?'赛前安排':'临场调整'}</h3><span>${match.status==='prematch'?'':`换人 ${side.usedSubs}/${substitutionLimit(match)}`}</span></div>
    <div class="tactic-options">${Object.entries(TACTICS).map(([id,t])=>`<button class="tactic-option ${id===side.tactic?'selected':''}" data-tactic="${id}" aria-pressed="${id===side.tactic}" title="${h(t.description)}" onclick="chooseMatchTactic('${id}')">${t.name}</button>`).join('')}</div>
    <div class="formation-control"><label for="match-formation">阵型<select id="match-formation" onchange="previewMatchFormation(this.value)">${FORMATIONS.map(f=>`<option value="${f.id}" ${f.id===draft.formationId?'selected':''}>${f.name}</option>`).join('')}</select></label></div>
    ${matchPositionEditorHTML(match,draft)}
    ${match.status==='prematch'?disciplineNotice(side.teamId):''}
    <p class="manager-message" role="status">${h(Game.managerMessage||'')}</p>
    ${side.sentOff.length?`<p class="fit-warning">${side.sentOff.length}人被罚下</p>`:''}</section>`;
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
  if(match.userSide&&canManageMatch(match)&&Game.formationDraft){
    const draft=matchPositionDraft(match),side=match.sides[match.userSide];
    if(draft.formationId!==side.formationId||draft.playerIds.some((id,i)=>id!==(side.lineup[i]?.id||null)))return match.status==='prematch'?'▶ 确认并开球':'▶ 确认并继续';
  }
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
  const monitorScroll=$('match-layout')?.querySelector('.monitor-scroll')?.scrollTop||0;
  const home=match?.home||result.home,away=match?.away||result.away;
  const score=match?.score||{home:koFinalScore(result,'home'),away:koFinalScore(result,'away')};
  const finished=!match||match.status==='finished',penalties=match?.penalties||result?.penalties;
  const final=isFinalFixture(match?.descriptor)||result?.stage==='final';
  const events=match?.events||result.events||[];
  const stats=match?liveMatchStats(match):result.stats;
  const queue=Game.matchQueue,queueText=queue?`逐场赛程 · ${queue.index+1}/${queue.items.length}`:'比赛中心';
  const next=queue&&queue.index+1<queue.items.length;
  const container=$('match-container');
  container.classList.toggle('planning',Boolean(match?.userSide&&canManageMatch(match)));
  container.classList.toggle('final-match',final);
  if(!container.querySelector('[data-match-shell]')){
    container.innerHTML='<div data-match-shell><div class="match-heading" id="match-heading-content"></div><section class="live-scoreboard" id="match-scoreboard"></section><div id="match-champion"></div><div class="match-control-bar" id="match-controls"></div><div id="match-leaderboards"></div><div class="live-layout" id="match-layout"></div></div>';
  }
  $('match-heading-content').innerHTML=`<span class="eyebrow">${final?'2026 世界杯决赛':queueText}</span>`;
  $('match-champion').innerHTML=final&&finished?championBannerHTML(result||matchStateResult(match)):'';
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
      controls.innerHTML='<button class="btn" id="toggle-match" onpointerdown="captureMatchClockIntent(event)" onkeydown="captureMatchClockIntent(event)" onpointercancel="delete this.dataset.clockIntent;delete this.dataset.clockMatchId" onclick="toggleMatchClock(event)"></button><button class="btn btn-ghost" id="step-match" onclick="advanceMatchMinute()" title="暂停时推进一分钟">+1′</button><label class="speed-control">速度<select id="match-speed" onchange="setMatchSpeed(this.value)"><option value="1200">慢</option><option value="600">标准</option><option value="200">快</option></select></label><button type="button" class="btn btn-ghost" id="inspect-match-players" onclick="openMatchPlayerInspector()">球员能力</button><span class="clock-shortcut">空格 暂停 / 继续</span>';
    }
    $('inspect-match-players').hidden=!match.userSide;
    const toggle=$('toggle-match');
    toggle.className=`btn ${match.status==='playing'?'btn-ghost':'btn-primary'}`;
    toggle.textContent=matchActionLabel(match);
    toggle.setAttribute('aria-pressed',String(match.status!=='playing'));
    $('match-speed').value=String(Game.matchSpeed);
    $('step-match').disabled=['playing','prematch'].includes(match.status);
    $('step-match').textContent=match.phase==='penalties'||match.breakType==='penalties'?'+1罚':'+1′';
  }
  const leaderboardHost=$('match-leaderboards');
  const recorded=result||Game.matchHistory.find(m=>m.id===match?.id);
  if(finished&&recorded&&typeof playerLeaderboardHTML==='function'){
    if(leaderboardHost.dataset.fixture!==recorded.id){
      leaderboardHost.innerHTML=playerLeaderboardHTML({context:'match',match:recorded,open:true});
      leaderboardHost.dataset.fixture=recorded.id;
    }
  }else if(leaderboardHost.dataset.fixture){
    leaderboardHost.innerHTML='';delete leaderboardHost.dataset.fixture;
  }
  $('match-layout').classList.toggle('is-managing',Boolean(match?.userSide&&canManageMatch(match)));
  $('match-layout').innerHTML=`<div class="live-main">${match?managerHTML(match):''}<section class="timeline-panel"><div class="panel-heading"><h3>比赛记录</h3></div><ol class="event-timeline" id="event-timeline">${timelineHTML(events,home,away)}</ol></section></div><div class="live-sidebar">${statsHTML(stats,home,away)}${playerMonitorHTML(match,result)}</div>`;
  if ($('player-inspector')?.open) renderPlayerInspector();
  const timeline=$('event-timeline');timeline.scrollTop=atBottom?timeline.scrollHeight:oldScroll;
  const monitor=$('match-layout').querySelector('.monitor-scroll');if(monitor)monitor.scrollTop=monitorScroll;
}

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&Game.liveMatch?.status==='playing'){pauseMatchState(Game.liveMatch);stopMatchClock();renderMatchView();saveGame();}
});
window.addEventListener('beforeunload',()=>{
  if(Game.liveMatch?.status==='playing')pauseMatchState(Game.liveMatch);
  saveGame();
});
document.addEventListener('pointermove',moveMatchDrag,{passive:false});
document.addEventListener('pointerup',event=>endMatchDrag(event));
document.addEventListener('pointercancel',event=>endMatchDrag(event,true));
document.addEventListener('keydown',event=>{
  if(event.code!=='Space'||event.repeat||Game.state!=='screen-match'||!Game.liveMatch||Game.liveMatch.status==='finished')return;
  if(event.target.closest('input,select,textarea,button,summary,[contenteditable]')||document.querySelector('dialog[open]'))return;
  event.preventDefault();toggleMatchClock();
});
