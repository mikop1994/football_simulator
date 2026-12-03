// Leaderboards are rebuilt from finished fixtures, never from the live scoreboard.
// Compact report: [player ID, minutes played, one-decimal rating x 10].
const PLAYER_LEADERBOARD_METRICS = {
  goals:'射手榜', assists:'助攻榜', reds:'红牌榜', yellows:'黄牌榜', rating:'评分榜'
};
function collectPlayerLeaderboards(matches, teamId = null) {
  const players = new Map();
  let played = 0, ratingTeams = 0, expectedTeams = 0, missingEvents = 0, missingScorers = 0, missingAssists = 0;
  function player(team, id, name) {
    if (!team || !id || (teamId && team !== teamId)) return null;
    const key = team + ':' + id;
    if (!players.has(key)) players.set(key, {id,team,name:name || teamById(team)?.players.find(p=>p.id===id)?.name || id,
      goals:0,assists:0,reds:0,yellows:0,appearances:0,minutes:0,ratingTotal:0});
    return players.get(key);
  }
  for (const game of matches) {
    if (teamId && ![game.home,game.away].includes(teamId)) continue;
    played++;
    const events = Array.isArray(game.events) ? game.events : [];
    if (!Array.isArray(game.events) || !events.length) missingEvents++;
    const eventGoals = events.filter(event => event.type === 'goal');
    const scorers = eventGoals.length ? eventGoals : (game.scorers || []);
    if (scorers.length < (game.homeScore||0)+(game.awayScore||0)+(game.extraTime?.home||0)+(game.extraTime?.away||0)) missingScorers++;
    const oldReport = game.playerReport;
    for (const e of scorers) {
      if (e.isOwnGoal) continue;
      const scorer = player(e.team,e.player_id,e.player_name), assist = player(e.team,e.assist_id,e.assist_name);
      if (scorer) scorer.goals++;
      if (assist) assist.assists++;
      if ((!teamId || e.team === teamId) && !Object.hasOwn(e,'assist_id')) { missingAssists++; }
    }
    for (const e of events) {
      const metric = e.type==='yellow' ? 'yellows' : e.type==='red' ? 'reds' : null;
      if (!metric) continue;
      const row = player(e.team,e.player_id,e.player_name);
      if (row) row[metric]++;
    }
    for (const side of ['home','away']) {
      const team = game[side];
      if (teamId && team !== teamId) continue;
      expectedTeams++;
      const compact = game.playerRatings?.[side];
      const legacy = oldReport?.teamId===team ? oldReport.players : null;
      if (Array.isArray(compact) || Array.isArray(legacy)) ratingTeams++;
      for (const [id,minutes,rating,name] of compact ?? legacy?.map(p=>[p.id,p.minutes,p.rating*10,p.name]) ?? []) {
        if (!(minutes>0) || !Number.isFinite(rating)) continue;
        const row = player(team,id,name);
        if (!row) continue;
        row.appearances++;
        row.minutes += minutes;
        row.ratingTotal += rating;
      }
    }
  }
  const rows = [...players.values()].map(row => ({...row,rating:row.appearances?row.ratingTotal/row.appearances/10:null}));
  const boards = Object.fromEntries(Object.keys(PLAYER_LEADERBOARD_METRICS).map(metric => [metric,rows
    .filter(row=>row[metric]>0)
    .sort((a,b)=>b[metric]-a[metric] || (metric==='rating'?b.minutes-a.minutes:b.goals-a.goals||b.assists-a.assists) ||
      a.name.localeCompare(b.name,'zh-CN') || a.team.localeCompare(b.team) || a.id.localeCompare(b.id))]));
  return {boards,played,ratingTeams,expectedTeams,missingEvents,missingScorers,missingAssists};
}
function playerLeaderboardOptions(options, active) {
  return options.map(([value,label])=>`<option value="${h(value)}" ${value===active?'selected':''}>${h(label)}</option>`).join('');
}
function playerLeaderboardData(mode, match=null) {
  return mode==='match' ? collectPlayerLeaderboards(match?[match]:[],Game.selectedTeam)
    : collectPlayerLeaderboards(Game.matchHistory,mode==='team'?Game.selectedTeam:null);
}
function playerLeaderboardTable(board, metric, scope) {
  const rows=board.boards[metric], isRating=metric==='rating', showTeam=scope==='world';
  const warnings=[];
  if(isRating && board.ratingTeams<board.expectedTeams)warnings.push(`旧存档缺少部分评分，覆盖 ${board.ratingTeams}/${board.expectedTeams} 个球队场次。`);
  if(['reds','yellows'].includes(metric)&&board.missingEvents)warnings.push(`${board.missingEvents} 场旧战报没有完整事件，牌数可能偏少。`);
  if(['goals','assists'].includes(metric)&&board.missingScorers)warnings.push(`${board.missingScorers} 场战报缺少部分进球明细。`);
  if(metric==='assists'&&board.missingAssists)warnings.push('部分旧进球记录没有助攻字段。');
  const note=isRating?'只统计有上场分钟的球员。平均分相同，累计出场时间多者在前。'
    : metric==='goals'||metric==='assists'?'计入常规时间和加时，不计乌龙或点球大战。'
    : '两黄罚下计两张黄牌、一张红牌；红牌榜也包含直接红牌。';
  const head=`<p class="player-board-note">已统计 ${board.played} 场 · ${note}</p>${warnings.map(w=>`<p class="player-board-note player-board-warning">${h(w)}</p>`).join('')}`;
  if (!rows.length) return head+`<p class="player-board-empty">${isRating?'暂无可用评分':'暂无此项记录'}</p>`;
  return head+`<div class="player-board-scroll" tabindex="0" aria-label="${h(PLAYER_LEADERBOARD_METRICS[metric])}"><table class="player-board-table"><thead><tr><th scope="col">#</th><th scope="col">球员</th>${showTeam?'<th scope="col">球队</th>':''}${isRating?'<th scope="col">场次</th><th scope="col">分钟</th>':''}<th scope="col">${isRating?'平均分':{goals:'进球',assists:'助攻',reds:'红牌',yellows:'黄牌'}[metric]}</th></tr></thead><tbody>${rows.map((row,i)=>`<tr><td>${i+1}</td><th scope="row">${h(row.name)}</th>${showTeam?`<td>${h(teamById(row.team)?.name||row.team)}</td>`:''}${isRating?`<td>${row.appearances}</td><td>${row.minutes}</td>`:''}<td><strong>${isRating?row[metric].toFixed(2):row[metric]}</strong></td></tr>`).join('')}</tbody></table></div>`;
}
function refreshPlayerLeaderboard(input) {
  const panel=input.closest('.player-board');
  const scope=panel.querySelector('[data-board-scope]').value;
  const metric=panel.querySelector('[data-board-metric]').value;
  const match=Game.matchHistory.find(game=>game.id===panel.dataset.boardMatch);
  panel.querySelector('[data-board-content]').innerHTML=playerLeaderboardTable(playerLeaderboardData(scope,match),metric,scope);
}
function playerLeaderboardHTML({ context='tournament', match=null, open=false }={}) {
  const matchScope=Boolean(match && [match.home,match.away].includes(Game.selectedTeam));
  const scopes=[...(matchScope?[['match','本场 · 我的球队']]:[]),['team','全赛事 · 我的球队'],['world','全赛事 · 所有球队']];
  const scope=context==='tournament'?'world':scopes[0][0];
  const title=context==='match'?'赛后球员榜单':context==='result'?'征程球员榜单':'赛事球员榜单';
  // Short closed panels are initially cheap, even while a round is batch-simulating.
  const body=open?playerLeaderboardTable(playerLeaderboardData(scope,match),'goals',scope):'';
  return `<details class="player-board" data-board-match="${h(match?.id||'')}" ${open?'open':''} ontoggle="if(this.open&&!this.querySelector('[data-board-content]').innerHTML)refreshPlayerLeaderboard(this)"><summary>${title}</summary><div class="player-board-controls"><label>范围<select data-board-scope onchange="refreshPlayerLeaderboard(this)">${playerLeaderboardOptions(scopes,scope)}</select></label><label>榜单<select data-board-metric onchange="refreshPlayerLeaderboard(this)">${playerLeaderboardOptions(Object.entries(PLAYER_LEADERBOARD_METRICS),'goals')}</select></label></div><div data-board-content>${body}</div></details>`;
}
