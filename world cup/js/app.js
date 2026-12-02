// ============================================================
// 2026 世界杯足球小游戏 - 主应用逻辑
// ============================================================

// ---------- 全局状态 ----------
function createInitialGame() {
  return { state: 'home', hasStarted: false, resumeScreen: 'screen-teams', selectedTeam: null, selectedFormation: null,
    lineup: [], bench: [], draftSlots: [], draftUndo: null, currentGroup: 'A', tactic: 'balanced',
    tournamentStarted: false, groupRound: 1, viewedGroupRound: 1, scheduleScope: 'group',
    groupStageCompleted: false, knockoutBracket: null, knockoutComplete: false, isChampion: false,
    matchHistory: [], liveMatch: null, matchReport: null, matchQueue: null, matchSpeed: 600,
    stats: { goals: 0, wins: 0, draws: 0, losses: 0, topScorer: '暂无', topScorerGoals: 0 } };
}
const Game = createInitialGame();

// ---------- 工具函数 ----------
function $(id) { return document.getElementById(id); }
function qs(s) { return document.querySelector(s); }
function qsa(s) { return document.querySelectorAll(s); }
function h(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function teamFlagHTML(team) {
  // Local vector flags also work where subdivision flag emoji are unsupported.
  const shapes = team?.id === 'ENG'
    ? '<rect width="30" height="20" fill="#fff"/><path d="M13 0h4v20h-4zM0 8h30v4H0z" fill="#ce1124"/>'
    : team?.id === 'SCO'
      ? '<rect width="30" height="20" fill="#0065bd"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/>'
      : null;
  return shapes
    ? `<span class="team-flag-icon" role="img" aria-label="${h(team.name)}旗帜" data-team-flag="${h(team.id)}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" aria-hidden="true">${shapes}</svg></span>`
    : h(team?.flag);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function stars(rating) {
  const n = Math.round(rating / 10);
  return '⭐'.repeat(Math.max(1, Math.min(5, n - 5)));
}

// ---------- 屏幕切换 ----------
function showScreen(id) {
  qsa('.screen').forEach(s => s.classList.remove('active'));
  const el = $(id);
  if (el) el.classList.add('active');
  Game.state = id;
  if (id !== 'home') Game.resumeScreen = id;
  updateToolbar();
  if (id !== 'home') saveGame();
  window.scrollTo(0, 0);
}

// ---------- 页面初始化 ----------
function initApp() {
  loadStoredGame();
  renderTeams();
  renderFormations();
  showScreen('home');
  renderHomeResume();
}

// ============================================================
// 首页
// ============================================================
document.addEventListener('click', e => {
  const startBtn = e.target.closest('#start-game');
  if (startBtn) startNewJourney();
});

// ============================================================
// 球队选择
// ============================================================
function renderTeams() {
  const groups = 'ABCDEFGHIJKL'.split('');
  const tabsContainer = $('group-tabs');
  const groupsContainer = $('groups-container');

  tabsContainer.innerHTML = '';
  groupsContainer.innerHTML = '';

  groups.forEach(g => {
    // Tab
    const tab = document.createElement('button');
    tab.className = `group-tab${g === 'A' ? ' active' : ''}`;
    tab.textContent = `第${g}组`;
    tab.dataset.group = g;
    tab.onclick = () => switchGroup(g);
    tabsContainer.appendChild(tab);

    // Group container
    const container = document.createElement('div');
    container.className = `group-container${g === 'A' ? ' active' : ''}`;
    container.id = `group-${g}`;

    const grid = document.createElement('div');
    grid.className = 'group-grid';

    const teams = TEAMS_DATA.filter(t => t.group === g);
    teams.forEach(t => {
      const card = document.createElement('div');
      card.className = 'team-card';
      card.dataset.teamId = t.id;
      // Use the same three-letter team codes as match records.
      const abbreviation = t.id;
      card.innerHTML = `
        <span class="team-flag">${abbreviation}</span>
        <div class="team-name">${t.name}</div>
        <div class="team-strength">综合实力 ${t.strength}</div>
      `;
      card.onclick = () => selectTeam(t.id);
      grid.appendChild(card);
    });

    container.appendChild(grid);
    groupsContainer.appendChild(container);
  });

  // 确认选择按钮
  const bar = document.createElement('div');
  bar.className = 'confirm-bar';
  bar.innerHTML = `<button class="btn btn-primary" id="confirm-team" disabled>确认选择</button>`;
  groupsContainer.appendChild(bar);
}

function switchGroup(g) {
  Game.currentGroup = g;
  qsa('.group-tab').forEach(t => t.classList.toggle('active', t.dataset.group === g));
  qsa('.group-container').forEach(c => c.classList.toggle('active', c.id === `group-${g}`));
}

function selectTeam(id) {
  Game.selectedTeam = id;
  qsa('.team-card').forEach(c => {
    c.classList.toggle('selected', c.dataset.teamId === id);
  });
  const btn = $('confirm-team');
  btn.disabled = false;
  btn.textContent = `确认选择 ${TEAMS_DATA.find(t => t.id === id)?.flag} ${TEAMS_DATA.find(t => t.id === id)?.name}`;
  btn.onclick = () => {
    showScreen('screen-formation');
  };
}

// ============================================================
// 阵型选择
// ============================================================
function renderFormations() {
  const grid = $('formation-grid');
  grid.innerHTML = '';
  FORMATIONS.forEach(f => {
    const card = document.createElement('div');
    card.className = 'formation-card';
    card.dataset.formationId = f.id;
    card.onclick = () => selectFormation(f.id);

    // Count positions
    const cnt = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    f.positions.forEach(p => cnt[p.role]++);

    card.innerHTML = `
      <div class="formation-name">${f.name}</div>
      <div class="formation-desc">后卫${cnt.DEF} 中场${cnt.MID} 前锋${cnt.FWD}</div>
      <div class="pitch-mini" id="mini-${f.id}"></div>
    `;

    // 画小阵型图
    setTimeout(() => drawMiniPitch(f), 50);

    grid.appendChild(card);
  });
}

function drawMiniPitch(formation) {
  const el = $(`mini-${formation.id}`);
  if (!el) return;
  const roleColors = { GK: 'gk', DEF: 'def', MID: 'mid', FWD: 'fwd' };
  formation.positions.forEach(p => {
    const dot = document.createElement('div');
    dot.className = `dot ${roleColors[p.role]}`;
    dot.style.left = `${p.x}%`;
    dot.style.top = `${p.y}%`;
    el.appendChild(dot);
  });
}

function selectFormation(id) {
  Game.selectedFormation = id;
  qsa('.formation-card').forEach(c => c.classList.toggle('selected', c.dataset.formationId === id));
  const btn = $('confirm-formation');
  btn.disabled = false;
  btn.onclick = () => {
    showScreen('screen-draft');
    startDraft({ preserve: true });
  };
}



// ============================================================
// 阵容总览
// ============================================================
function showLineup() {
  showScreen('screen-lineup');
  const pitch = $('lineup-pitch');
  const summary = $('lineup-summary');
  const f = FORMATIONS.find(fm => fm.id === Game.selectedFormation);
  if (!pitch || !f) return;

  pitch.innerHTML = `<div class="pitch-center-circle"></div><div class="pitch-halfway"></div>
    <div class="pitch-pen-area top"></div><div class="pitch-pen-area bottom"></div>`;

  const avgRating = displayRating(Game.lineup.reduce((s, p) => s + p.rating, 0) / Game.lineup.length);
  const bestPlayer = Game.lineup.reduce((best, p) => p.rating > (best?.rating || 0) ? p : best, Game.lineup[0]);

  f.positions.forEach((pos, i) => {
    const pl = Game.lineup[i];
    if (!pl) return;
    const dot = document.createElement('div');
    dot.className = `lineup-dot ${pos.role}${pl.adaptation < 1 ? ' out-of-position' : ''}`;
    dot.title = `${pl.name} · 可踢：${positionsText(pl)} · 当前能力${displayRating(pl.rating)}（${pl.adaptation < 1 ? '60%' : '100%'}）`;
    dot.style.left = `${pos.x}%`;
    dot.style.top = `${pos.y}%`;
    const isStar = pl.id === bestPlayer.id && pl.rating >= 80;
    dot.innerHTML = `
      <div class="dot-ring">${displayRating(pl.rating)}</div>
      <div class="dot-name">${pl.name}${isStar ? '<span class="lineup-star">⭐</span>' : ''}</div>
      <div class="dot-rating">${pos.label}</div>
      ${pl.adaptation < 1 ? '<div class="fit-warning">非适配 · 60%</div>' : ''}
    `;
    pitch.appendChild(dot);
  });

  summary.innerHTML = `
    <div class="avg-rating">${avgRating}</div>
    <div class="avg-label">球队平均评分</div>
    <div style="margin-top:6px;font-size:0.9rem;color:var(--text-secondary)">
      ⭐ 核心球员：${bestPlayer.name} (${displayRating(bestPlayer.rating)})
    </div>
  `;

  // 替补席展示
  const benchEl = $('lineup-bench');
  if (benchEl) {
    if (Game.bench && Game.bench.length) {
      benchEl.innerHTML = `
        <div class="bench-title">🪑 替补席（${Game.bench.length}人 · 常规时间5次换人，加时6次）</div>
        <div class="bench-list">
          ${Game.bench.map(b => `
            <div class="bench-item">
              <span class="bench-pos ${b.position}">${b.position}</span>
              <span class="bench-name" title="${positionsText(b)}">${b.name} · ${preferredPositions(b).join("/")}</span>
              <span class="bench-rating">${b.rating}</span>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      benchEl.innerHTML = '';
    }
  }

  const btn = $('start-tournament');
  btn.textContent = Game.tournamentStarted ? '返回世界杯赛程' : '🏆 开始世界杯征程！';
  btn.onclick = () => {
    showScreen('screen-tournament');
    if (!Game.tournamentStarted) startTournament();
    else renderTournament();
  };
}

// 换人记录文本（谁换下谁）
function renderSubsText(subs) {
  if (!subs || subs.length === 0) return '';
  return subs.map(s => `🔄 ${s.minute}' ${h(s.out.name)}→${h(s.in.name)}`).join('、');
}

// 淘汰赛某队最终比分（常规时间 + 加时赛）
function koFinalScore(result, side) {
  if (!result) return '-';
  const base = side === 'home' ? result.homeScore : result.awayScore;
  const et = result.extraTime ? (side === 'home' ? result.extraTime.home : result.extraTime.away) : 0;
  return base + et;
}

// ============================================================
// 比赛模拟界面
// ============================================================
// One source for user totals; AI matches and shootout kicks are never goals.
function recomputeUserStats() {
  const stats = { goals: 0, wins: 0, draws: 0, losses: 0, topScorer: '暂无', topScorerGoals: 0 };
  Game.matchHistory.filter(m => m.simulated && (m.home === Game.selectedTeam || m.away === Game.selectedTeam)).forEach(m => {
    const home = m.home === Game.selectedTeam;
    const own = koFinalScore(m, home ? 'home' : 'away');
    const opp = koFinalScore(m, home ? 'away' : 'home');
    stats.goals += own;
    if (m.forfeitWinner) {
      if (m.forfeitWinner === (home ? 'home' : 'away')) stats.wins++; else stats.losses++;
    } else if (own > opp) stats.wins++;
    else if (own < opp) stats.losses++;
    else if (m.penalties) {
      if (m.penalties.winner === (home ? 'home' : 'away')) stats.wins++;
      else stats.losses++;
    } else stats.draws++;
  });
  Game.stats = stats;
  updateTopScorer();
  return stats;
}

// ---------- 最佳射手统一统计 ----------
function updateTopScorer() {
  const goalCount = {};
  Game.matchHistory.forEach(m => {
    (m.scorers || []).forEach(s => {
      if (s.team === Game.selectedTeam && !s.isOwnGoal) {
        const key = s.player_id;
        goalCount[key] = goalCount[key] || { name: s.player_name, count: 0 };
        goalCount[key].count++;
      }
    });
  });
  let maxName = '暂无', maxGoals = 0;
  Object.values(goalCount).forEach(({name, count}) => {
    if (count > maxGoals) { maxName = name; maxGoals = count; }
  });
  Game.stats.topScorer = maxName;
  Game.stats.topScorerGoals = maxGoals;
}

// ============================================================
// 最终结果
// ============================================================
function showFinalResult(won) {
  showScreen('screen-result');
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  const container = $('result-container');

  recomputeUserStats();
  const { wins, draws, losses } = Game.stats;

  let title, subtitle, trophy;
  if (won) {
    trophy = '🏆';
    title = '🎉 世界杯冠军！';
    subtitle = `${team?.flag} ${team?.name} 赢得了2026世界杯！`;
  } else {
    trophy = '😢';
    title = '旅程结束';
    subtitle = `${team?.flag} ${team?.name} 的世界杯之旅止步于此`;
  }

  container.innerHTML = `
    <div class="result-trophy">${trophy}</div>
    <div class="result-title">${title}</div>
    <div class="result-subtitle">${subtitle}</div>
    <div class="result-team${/^[A-Za-z]{2,4}$/.test(team?.flag || '') ? ' text-flag' : ''}">${team?.flag || ''}</div>
    <div class="result-team-name">${team?.name || ''}</div>
    <div class="result-stats">
      <div class="stat-card"><div class="stat-value">${wins}</div><div class="stat-label">胜场</div></div>
      <div class="stat-card"><div class="stat-value">${draws}</div><div class="stat-label">平局</div></div>
      <div class="stat-card"><div class="stat-value">${losses}</div><div class="stat-label">负场</div></div>
      <div class="stat-card"><div class="stat-value">${Game.stats.goals}</div><div class="stat-label">总进球</div></div>
    </div>
    <p style="color:var(--text-secondary);font-size:0.8rem">进球含加时，不含点球大战；点球胜负计入胜负场。</p>
    <div class="result-best-player">
      <div class="bp-label">⚽ 最佳射手</div>
      <div class="bp-name">${Game.stats.topScorer} (${Game.stats.topScorerGoals}球)</div>
    </div>
    <div id="journey-recap"></div>
    <button class="btn btn-ghost" onclick="showScreen('screen-tournament');renderTournament()">返回赛程</button>
    <button class="btn btn-gold" onclick="resetGame()" style="margin-top:24px">🔄 再来一局</button>
  `;
  renderJourneyRecap();
  saveGame();
}

// ============================================================
// 重新开始
// ============================================================
function resetGame() {
  stopMatchClock();
  Object.keys(Game).forEach(key => delete Game[key]);
  Object.assign(Game, createInitialGame());
  clearStoredGame(); renderTeams(); renderFormations();
  $('confirm-formation').disabled = true;
  $('confirm-formation').onclick = null;
  showScreen('home'); renderHomeResume();
}

// ============================================================
// AI 生成阵容
// ============================================================
function generateAILineup(team, formationId = null) {
  if (!team?.players || team.players.length < 11) throw new Error('球队名单不足11人');
  // Search all formations. Assign specialists first to avoid wasting a rare position.
  let bestLineup = [], bestTotal = -Infinity;
  FORMATIONS.filter(f => !formationId || f.id === formationId).forEach(formation => {
    const used = new Set(), lineup = new Array(11);
    const slots = formation.positions.map((slot, index) => ({ slot, index,
      choices: team.players.filter(p => positionFactor(p, slot) === 1).length }))
      .sort((a, b) => a.choices - b.choices || (a.slot.code === 'GK' ? -1 : 0));
    slots.forEach(({ slot, index }) => {
      const pick = team.players.filter(p => !used.has(p.id))
        .sort((a, b) => effectiveRating(b, slot) - effectiveRating(a, slot))[0];
      used.add(pick.id);
      lineup[index] = assignToPosition(pick, slot);
    });
    const total = lineup.reduce((sum, p) => sum + p.rating, 0);
    if (total > bestTotal) { bestTotal = total; bestLineup = lineup; }
  });
  return bestLineup;
}

// 全部剩余球员进入替补席，允许加时第六次换人
function generateAIBench(team, lineup) {
  if (!team || !team.players) return [];
  const lineupIds = new Set((lineup || []).map(p => p.id));
  const remaining = team.players.filter(p => !lineupIds.has(p.id));
  return remaining.sort((a, b) => b.rating - a.rating);
}

// 初始化
document.addEventListener('DOMContentLoaded', initApp);
