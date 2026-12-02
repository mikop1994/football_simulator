const SAVE_KEY='world-cup-manager-2026-v3';
const SAVE_VERSION=3;
let lastSavedAt=null;
let storageMessage='';
function migratePositionRules(game) {
  if (game.positionRulesVersion === POSITION_RULES_VERSION) return;
  const players = new Map(TEAMS_DATA.flatMap(t => t.players.map(p => [p.id, p])));
  const source = p => cloneMatchValue(players.get(p.id));
  const formation = FORMATIONS.find(f => f.id === (game.draftFormation || game.selectedFormation));
  function refreshLineup(lineup) {
    return (lineup || []).map((p,i) => p ? assignToPosition(source(p), formation?.positions[i]?.code || p.slotPosition) : null);
  }
  game.lineup = refreshLineup(game.lineup);
  game.draftSlots = refreshLineup(game.draftSlots);
  if (game.draftUndo) game.draftUndo = refreshLineup(game.draftUndo);
  game.bench = (game.bench || []).map(source);
  const match = game.liveMatch;
  if (match && match.status !== 'finished') {
    for (const side of Object.values(match.sides)) {
      // Old wide 4-2-3-1 saves incorrectly labelled both wide slots CAM.
      if (side.slotCodes.join(',') === 'GK,RB,CB,CB,LB,CDM,CDM,CAM,CAM,CAM,ST') {
        side.slotCodes[7] = 'RM'; side.slotCodes[9] = 'LM';
      }
      side.lineup = side.lineup.map((p,i) => p ? assignToPosition(source(p), side.slotCodes[i]) : null);
      side.bench = side.bench.map(source);
    }
  }
  game.positionRulesVersion = POSITION_RULES_VERSION;
}
function saveGame() {
  if(!Game.hasStarted)return;
  try{
    const savedAt=Date.now();
    localStorage.setItem(SAVE_KEY,JSON.stringify({version:SAVE_VERSION,savedAt,game:Game}));
    lastSavedAt=savedAt;storageMessage='';
  }catch(error){storageMessage='本机存档写入失败，请检查浏览器的本地存储权限';}
  renderSaveStatus();
}
function migratePlayerData(game) {
  if(game.playerDataVersion===PLAYER_DATA_VERSION)return;
  const players=new Map(TEAMS_DATA.flatMap(t=>t.players.map(p=>[p.id,p])));
  const refresh=p=>p?assignToPosition(players.get(p.id)||p,p.slotPosition||preferredPositions(p)[0]):null;
  for(const key of ['lineup','draftSlots','draftUndo'])if(game[key])game[key]=game[key].map(refresh);
  game.bench=(game.bench||[]).map(p=>cloneMatchValue(players.get(p.id)||p));
  if(game.liveMatch){
    for(const side of Object.values(game.liveMatch.sides)){
      side.lineup=side.lineup.map(refresh);
      side.bench=side.bench.map(p=>cloneMatchValue(players.get(p.id)||p));
      if(side.squad)side.squad=side.squad.map(p=>cloneMatchValue(players.get(p.id)||p));
    }
  }
  game.playerDataVersion=PLAYER_DATA_VERSION;
}
function migrateTournament(game) {
  game.fixtureSeeds ||= {};
  if(game.quickSimulation&&!Array.isArray(game.quickSimulation.completed))game.quickSimulation.completed=[];
  const bracket=game.knockoutBracket;if(!bracket)return;
  const semis=bracket.rounds[3]?.matches;
  if(semis?.length===2&&semis.every(m=>m.result)){
    if(!bracket.thirdPlace)bracket.thirdPlace={home:semis[0].loser,away:semis[1].loser,result:null,matchNumber:103};
    const existing=game.matchHistory.find(m=>m.stage==='third-place');
    if(existing&&!bracket.thirdPlace.result){
      const entry=bracket.thirdPlace,side=resultWinnerSide(existing);entry.result=existing;entry.winner=entry[side];entry.loser=entry[side==='home'?'away':'home'];
    }
    if(!bracket.thirdPlace.result){
      game.knockoutComplete=false;
      if([bracket.thirdPlace.home.team.id,bracket.thirdPlace.away.team.id].includes(game.selectedTeam))bracket.userEliminated=false;
    }
  }
}
function loadStoredGame() {
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const saved=JSON.parse(raw),g=saved.game;
    if(saved.version!==SAVE_VERSION||!g||!Array.isArray(g.matchHistory)||!Array.isArray(g.lineup)||!Array.isArray(g.draftSlots))throw new Error('invalid-save');
    if(g.selectedTeam&&!teamById(g.selectedTeam))throw new Error('unknown-team');
    if(g.selectedFormation&&!FORMATIONS.some(f=>f.id===g.selectedFormation))throw new Error('unknown-formation');
    const known=new Set(TEAMS_DATA.flatMap(t=>t.players.map(p=>p.id)));
    [...g.lineup,...g.draftSlots.filter(Boolean),...(g.bench||[])].forEach(p=>{if(!known.has(p.id))throw new Error('unknown-player');});
    if(g.liveMatch){
      const m=g.liveMatch;
      if(!['prematch','playing','paused','break','finished'].includes(m.status)||!Number.isInteger(m.minute)||m.minute<0||m.minute>120||!Array.isArray(m.events)||!Number.isFinite(m.rngState))throw new Error('invalid-match');
      ['home','away'].forEach(key=>{
        const side=m.sides[key];
        if(side.lineup.length!==11||side.slotCodes.some(code=>!POSITION_LABELS[code]))throw new Error('invalid-lineup');
        const ids=[...side.lineup.filter(Boolean),...side.bench].map(p=>p.id);
        if(ids.some(id=>!known.has(id))||new Set(ids).size!==ids.length)throw new Error('invalid-player');
      });
      if(m.status==='playing')m.status='paused';
    }
    const screens=['screen-teams','screen-formation','screen-draft','screen-lineup','screen-tournament','screen-match','screen-result'];
    if(!screens.includes(g.resumeScreen))throw new Error('invalid-screen');
    migratePositionRules(g);
    migratePlayerData(g);
    migrateTournament(g);
    rebuildDiscipline(g);
    if(g.liveMatch)ensureMatchFitness(g.liveMatch);
    Object.assign(Game,createInitialGame(),g);
    const availability=repairPrematchAvailability(Game.liveMatch);
    if(!availability.ok)Game.managerMessage=availability.message;
    Game.state='home';Game.hasStarted=true;
    lastSavedAt=saved.savedAt;storageMessage='';
    return true;
  }catch(error){storageMessage='存档暂时无法读取，可开始一段新征程';return false;}
}
function clearStoredGame() {
  try{localStorage.removeItem(SAVE_KEY);}catch(error){}
  lastSavedAt=null;storageMessage='';
}
function renderSaveStatus() {
  const el=$('save-status');if(!el)return;
  el.textContent=storageMessage||(lastSavedAt?`已保存于本机 · ${new Date(lastSavedAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}`:'进度自动保存在本机');
  el.classList.toggle('save-warning',Boolean(storageMessage));
}
function updateToolbar() {
  const toolbar=$('app-toolbar');if(!toolbar)return;
  toolbar.classList.toggle('hidden',Game.state==='home');
  $('toolbar-team').textContent=Game.selectedTeam?teamById(Game.selectedTeam).name:'世界杯足球经理';
  renderSaveStatus();
}
function renderHomeResume() {
  const card=$('continue-card');if(!card)return;
  card.classList.toggle('hidden',!Game.hasStarted);
  if(Game.hasStarted){
    const team=Game.selectedTeam?teamById(Game.selectedTeam):null;
    $('continue-title').innerHTML=team?`${teamFlagHTML(team)} ${h(team.name)}的世界杯征程`:'继续挑选球队';
    const match=Game.liveMatch;
    $('continue-detail').textContent=match&&match.status!=='finished'?`${matchClockLabel(match)} · ${match.score.home} : ${match.score.away} · 恢复后保持暂停`:Game.tournamentStarted?`已完成${Game.matchHistory.filter(m=>m.home===Game.selectedTeam||m.away===Game.selectedTeam).length}场比赛`:Game.lineup.length===11?'阵容已就位':'继续组建阵容';
  }
  $('home-storage-message').textContent=storageMessage;
}
function startNewJourney() {
  if(Game.hasStarted){$('new-game-dialog').showModal();return;}
  beginNewJourney();
}
function beginNewJourney() {
  if($('new-game-dialog').open)$('new-game-dialog').close();
  resetGame();Game.hasStarted=true;showScreen('screen-teams');
}
function saveAndGoHome() {
  if(Game.liveMatch?.status==='playing')pauseMatchState(Game.liveMatch);
  stopMatchClock();saveGame();showScreen('home');renderHomeResume();
}
function continueGame() {
  if(!Game.hasStarted)return;
  const screen=Game.liveMatch||Game.matchReport?'screen-match':Game.resumeScreen;
  if(screen==='screen-draft'){showScreen(screen);startDraft({preserve:true});}
  else if(screen==='screen-lineup')showLineup();
  else if(screen==='screen-tournament'){showScreen(screen);renderTournament();}
  else if(screen==='screen-match'){
    if(Game.liveMatch?.status==='finished')commitFinishedMatch(Game.liveMatch);
    showScreen(screen);renderMatchView();
  }else if(screen==='screen-result')showFinalResult(Game.isChampion);
  else{
    renderTeams();renderFormations();
    if(Game.selectedTeam)selectTeam(Game.selectedTeam);
    switchGroup(Game.currentGroup||'A');
    if(Game.selectedFormation)selectFormation(Game.selectedFormation);
    showScreen(screen);
  }
}
