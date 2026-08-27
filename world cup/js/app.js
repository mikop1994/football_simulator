// ============================================================
// 2026 世界杯足球小游戏 - 主应用逻辑
// ============================================================

// ---------- 全局状态 ----------
const Game = {
  state: 'home',
  selectedTeam: null,
  selectedFormation: null,
  lineup: [],       // 选中的11人首发
  bench: [],        // 选中的5名替补
  groupResults: null, // 小组赛结果
  knockoutResults: null,
  currentGroup: 'A',
  drafted: false,
  groupStageCompleted: false,
  knockoutBracket: null,
  knockoutComplete: false,
  isChampion: false,
  matchHistory: [],
  stats: { goals: 0, wins: 0, draws: 0, losses: 0, topScorer: null, topScorerGoals: 0 }
};

// ---------- 工具函数 ----------
function $(id) { return document.getElementById(id); }
function qs(s) { return document.querySelector(s); }
function qsa(s) { return document.querySelectorAll(s); }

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
  window.scrollTo(0, 0);
}

// ---------- 页面初始化 ----------
function initApp() {
  renderTeams();
  renderFormations();
  showScreen('home');
}

// ============================================================
// 首页
// ============================================================
document.addEventListener('click', e => {
  const startBtn = e.target.closest('#start-game');
  if (startBtn) showScreen('screen-teams');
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
      const isTextFlag = /^[A-Za-z]{2,4}$/.test(t.flag);
      card.innerHTML = `
        <span class="team-flag${isTextFlag ? ' text-flag' : ''}">${t.flag}</span>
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
    startDraft();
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

  const avgRating = Math.round(Game.lineup.reduce((s, p) => s + p.rating, 0) / Game.lineup.length);
  const bestPlayer = Game.lineup.reduce((best, p) => p.rating > (best?.rating || 0) ? p : best, Game.lineup[0]);

  f.positions.forEach((pos, i) => {
    const pl = Game.lineup[i];
    if (!pl) return;
    const dot = document.createElement('div');
    dot.className = `lineup-dot ${pos.role}`;
    dot.style.left = `${pos.x}%`;
    dot.style.top = `${pos.y}%`;
    const isStar = pl.id === bestPlayer.id && pl.rating >= 80;
    dot.innerHTML = `
      <div class="dot-ring">${pl.rating}</div>
      <div class="dot-name">${pl.name}${isStar ? '<span class="lineup-star">⭐</span>' : ''}</div>
      <div class="dot-rating">${pos.label}</div>
    `;
    pitch.appendChild(dot);
  });

  summary.innerHTML = `
    <div class="avg-rating">${avgRating}</div>
    <div class="avg-label">球队平均评分</div>
    <div style="margin-top:6px;font-size:0.9rem;color:var(--text-secondary)">
      ⭐ 核心球员：${bestPlayer.name} (${bestPlayer.rating})
    </div>
  `;

  // 替补席展示
  const benchEl = $('lineup-bench');
  if (benchEl) {
    if (Game.bench && Game.bench.length) {
      benchEl.innerHTML = `
        <div class="bench-title">🪑 替补席（${Game.bench.length}人 · 第65分钟对位换上）</div>
        <div class="bench-list">
          ${Game.bench.map(b => `
            <div class="bench-item">
              <span class="bench-pos ${b.position}">${b.position}</span>
              <span class="bench-name">${b.name}</span>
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
  btn.onclick = () => {
    showScreen('screen-tournament');
    startTournament();
  };
}

// 换人记录文本（谁换下谁）
function renderSubsText(subs) {
  if (!subs || subs.length === 0) return '';
  const items = subs.map(s => `${s.out.name}→${s.in.name}`).join('、');
  return `🔄 65' 换人：${items}`;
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
function startTournament() {
  const container = $('tournament-container');
  container.innerHTML = '';

  // 构建小组赛程
  const group = Game.selectedTeam ? TEAMS_DATA.find(t => t.id === Game.selectedTeam).group : 'A';
  const myMatches = GROUP_MATCHES.filter(m => m.group === group);

  let html = `<div style="text-align:center;margin-bottom:16px">
    <h2>📋 第${group}组 - 小组赛</h2>
    <p style="color:var(--text-secondary);font-size:0.9rem">共3轮，前2名 + 最佳第三名晋级32强</p>
  </div>`;

  // 比赛区
  html += `<div id="group-matches"></div>`;
  // 积分榜
  html += `<div id="standings-area" style="margin-top:20px">
    <h3 style="margin-bottom:8px">📊 小组积分榜</h3>
    <div id="standings-table"></div>
  </div>`;
  // 淘汰赛区
  html += `<div id="knockout-area" style="margin-top:24px"></div>`;

  container.innerHTML = html;

  // 初始化小组赛状态
  Game.matchHistory = [];
  Game.stats = { goals: 0, wins: 0, draws: 0, losses: 0, topScorer: null, topScorerGoals: 0 };
  Game.knockoutComplete = false;
  Game.isChampion = false;

  // 显示未进行的比赛
  renderGroupMatches(myMatches);
  updateStandings();
}

function renderGroupMatches(matches) {
  const div = $('group-matches');
  if (!div) return;
  div.innerHTML = '';
  const rounds = [1, 2, 3];

  const container = document.createElement('div');
  container.className = 'rounds-horizontal';

  rounds.forEach(r => {
    const roundMatches = matches.filter(m => m.round === r);
    const col = document.createElement('div');

    col.innerHTML = `<div class="match-round-label">第${r}轮</div>`;

    roundMatches.forEach(m => {
      const homeTeam = TEAMS_DATA.find(t => t.id === m.home);
      const awayTeam = TEAMS_DATA.find(t => t.id === m.away);
      const isUserMatch = m.home === Game.selectedTeam || m.away === Game.selectedTeam;
      const existingResult = Game.matchHistory.find(mh =>
        (mh.home === m.home && mh.away === m.away) || (mh.home === m.away && mh.away === m.home)
      );

      const card = document.createElement('div');
      card.className = 'match-card';
      card.id = `match-${m.home}-${m.away}`;

      if (existingResult && existingResult.simulated) {
        const homeScore = existingResult.homeScore;
        const awayScore = existingResult.awayScore;
        const isUserHome = existingResult.home === Game.selectedTeam;
        const userScore = isUserHome ? homeScore : awayScore;
        const oppScore = isUserHome ? awayScore : homeScore;
        let resultClass = 'match-draw';
        if (userScore > oppScore) resultClass = 'match-done';
        else if (userScore < oppScore) resultClass = 'match-lost';

        const userSubs = existingResult.substitutions
          ? (isUserHome ? existingResult.substitutions.home : existingResult.substitutions.away)
          : [];

        card.innerHTML = `
          <div class="match-teams">
            <div class="match-team">${homeTeam?.flag || ''} ${homeTeam?.name || m.home}</div>
            <div class="match-score">${homeScore} - ${awayScore}</div>
            <div class="match-team away">${awayTeam?.name || m.away} ${awayTeam?.flag || ''}</div>
          </div>
          <div class="match-scorers ${resultClass}">
            ${existingResult.scorers?.length ? existingResult.scorers.map(s =>
              `${s.player_name} ${s.minute}'`).join('、') : ''}
          </div>
          ${isUserMatch && userSubs.length ? `<div class="match-subs">${renderSubsText(userSubs)}</div>` : ''}
        `;
      } else {
        card.innerHTML = `
          <div class="match-teams">
            <div class="match-team">${homeTeam?.flag || ''} ${homeTeam?.name || m.home}</div>
            <div class="match-score unplayed">? - ?</div>
            <div class="match-team away">${awayTeam?.name || m.away} ${awayTeam?.flag || ''}</div>
          </div>
          ${isUserMatch ? `<button class="btn btn-primary match-sim-btn" onclick="simulateGroupMatch('${m.home}','${m.away}')">⚽ 模拟比赛</button>`
                        : `<button class="btn btn-ghost match-sim-btn" onclick="simulateGroupMatch('${m.home}','${m.away}')">模拟</button>`}
        `;
      }
      col.appendChild(card);
    });
    container.appendChild(col);
  });
  div.appendChild(container);
}

// ---------- 模拟小组赛 ----------
function simulateGroupMatch(homeId, awayId) {
  const isUserHome = homeId === Game.selectedTeam;
  const isUserAway = awayId === Game.selectedTeam;

  let homeLineup, awayLineup, homeBench, awayBench;
  if (isUserHome) {
    homeLineup = Game.lineup;
    homeBench = Game.bench || [];
  } else {
    const team = TEAMS_DATA.find(t => t.id === homeId);
    homeLineup = generateAILineup(team);
    homeBench = generateAIBench(team, homeLineup);
  }
  if (isUserAway) {
    awayLineup = Game.lineup;
    awayBench = Game.bench || [];
  } else {
    const team = TEAMS_DATA.find(t => t.id === awayId);
    awayLineup = generateAILineup(team);
    awayBench = generateAIBench(team, awayLineup);
  }

  const result = simulateMatch(homeLineup, awayLineup, homeBench, awayBench);
  result.home = homeId;
  result.away = awayId;
  // 修正进球者 team 字段: 'home'/'away' → 真实球队ID
  result.scorers?.forEach(s => {
    if (s.team === 'home') s.team = homeId;
    else if (s.team === 'away') s.team = awayId;
  });
  result.simulated = true;
  result.stage = 'group';

  Game.matchHistory.push(result);

  // 更新统计
  const userTeam = Game.selectedTeam;
  const userScore = isUserHome ? result.homeScore : result.awayScore;
  const oppScore = isUserHome ? result.awayScore : result.homeScore;
  Game.stats.goals += userScore;
  if (userScore > oppScore) Game.stats.wins++;
  else if (userScore === oppScore) Game.stats.draws++;
  else Game.stats.losses++;

  // 更新最佳射手
  updateTopScorer();

  // 重新渲染
  const group = TEAMS_DATA.find(t => t.id === Game.selectedTeam).group;
  const myMatches = GROUP_MATCHES.filter(m => m.group === group);
  renderGroupMatches(myMatches);
  updateStandings();
  checkGroupStageComplete();

  // 赛后自动滚动到积分榜
  setTimeout(() => {
    const standingsEl = $('standings-area');
    if (standingsEl) standingsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 200);
}

// ---------- 最佳射手统一统计 ----------
function updateTopScorer() {
  const goalCount = {};
  Game.matchHistory.forEach(m => {
    (m.scorers || []).forEach(s => {
      if (s.team === Game.selectedTeam && !s.isOwnGoal) {
        const name = s.player_name;
        goalCount[name] = (goalCount[name] || 0) + 1;
      }
    });
  });
  let maxName = '暂无', maxGoals = 0;
  Object.entries(goalCount).forEach(([name, count]) => {
    if (count > maxGoals) { maxName = name; maxGoals = count; }
  });
  Game.stats.topScorer = maxName;
  Game.stats.topScorerGoals = maxGoals;
}

// ---------- 小组积分榜 ----------
function updateStandings() {
  const tableDiv = $('standings-table');
  if (!tableDiv) return;
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  if (!team) return;
  const groupTeams = TEAMS_DATA.filter(t => t.group === team.group);

  // 计算每队积分
  const standings = groupTeams.map(t => {
    const matches = Game.matchHistory.filter(m =>
      (m.home === t.id || m.away === t.id) && m.simulated
    );
    let pts = 0, w = 0, d = 0, l = 0, gf = 0, ga = 0;
    matches.forEach(m => {
      const isHome = m.home === t.id;
      const scored = isHome ? m.homeScore : m.awayScore;
      const conceded = isHome ? m.awayScore : m.homeScore;
      gf += scored; ga += conceded;
      if (scored > conceded) { pts += 3; w++; }
      else if (scored === conceded) { pts += 1; d++; }
      else { l++; }
    });
    return { team: t, pts, w, d, l, gf, ga, gd: gf - ga, played: matches.length };
  });

  // 排序
  standings.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });

  let html = `<table class="standings-table">
    <thead><tr><th>#</th><th>球队</th><th>赛</th><th>胜</th><th>平</th><th>负</th><th>进球</th><th>失球</th><th>净胜</th><th>积分</th></tr></thead><tbody>`;
  standings.forEach((s, i) => {
    const isUser = s.team.id === Game.selectedTeam;
    const qualColor = i < 2 ? 'color:var(--accent-green)' : (i === 2 ? 'color:var(--accent-gold)' : '');
    html += `<tr class="${isUser ? 'user-team' : ''}" style="${qualColor}">
      <td class="pos">${i + 1}</td>
      <td>${s.team.flag} ${s.team.name}</td>
      <td>${s.played}</td>
      <td>${s.w}</td>
      <td>${s.d}</td>
      <td>${s.l}</td>
      <td>${s.gf}</td>
      <td>${s.ga}</td>
      <td>${s.gd > 0 ? '+' : ''}${s.gd}</td>
      <td class="pts">${s.pts}</td>
    </tr>`;
  });
  html += '</tbody></table>';
  tableDiv.innerHTML = html;
}

// ---------- 检查小组赛完成 ----------
function checkGroupStageComplete() {
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  if (!team || Game.groupStageCompleted) return;

  // 检查用户是否已完成全部3场比赛
  const userMatchesPlayed = Game.matchHistory.filter(m =>
    m.home === Game.selectedTeam || m.away === Game.selectedTeam
  ).length;

  if (userMatchesPlayed >= 3) {
    Game.groupStageCompleted = true;

    // 自动模拟剩余小组赛 (AI vs AI)
    const groupMatches = GROUP_MATCHES.filter(m => m.group === team.group);
    groupMatches.forEach(m => {
      const played = Game.matchHistory.some(mh =>
        (mh.home === m.home && mh.away === m.away) ||
        (mh.home === m.away && mh.away === m.home)
      );
      if (!played) {
        const result = simulateAIMatch(m.home, m.away);
        result.scorers?.forEach(s => {
          if (s.team === 'home') s.team = m.home;
          else if (s.team === 'away') s.team = m.away;
        });
        Game.matchHistory.push(result);
      }
    });

    // 刷新小组赛显示
    renderGroupMatches(groupMatches);
    updateStandings();

    // 显示"进入淘汰赛"按钮
    const container = $('group-matches');
    if (container && !$('btn-proceed-knockout')) {
      const div = document.createElement('div');
      div.id = 'btn-proceed-knockout';
      div.style.cssText = 'text-align:center;margin-top:20px;padding:12px;background:linear-gradient(135deg,rgba(255,214,0,0.1),rgba(255,171,0,0.05));border-radius:var(--radius);border:1px solid rgba(255,214,0,0.3)';
      div.innerHTML = `
        <div style="margin-bottom:8px;color:var(--text-secondary);font-size:0.9rem">✅ 小组赛全部完成</div>
        <button class="btn btn-gold" onclick="proceedToKnockout()">🏆 进入淘汰赛阶段</button>
      `;
      container.appendChild(div);

      // 滚动到按钮
      setTimeout(() => div.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    }
  }
}

// ============================================================
// 进入淘汰赛 - 模拟所有小组比赛并构建32强
// ============================================================
function proceedToKnockout() {
  // 1. 确保所有12个小组的比赛都已模拟
  GROUP_MATCHES.forEach(m => {
    const played = Game.matchHistory.some(mh =>
      (mh.home === m.home && mh.away === m.away) ||
      (mh.home === m.away && mh.away === m.home)
    );
    if (!played) {
      const result = simulateAIMatch(m.home, m.away);
      // 修正 AI 比赛进球者 team 字段
      result.scorers?.forEach(s => {
        if (s.team === 'home') s.team = m.home;
        else if (s.team === 'away') s.team = m.away;
      });
      Game.matchHistory.push(result);
    }
  });

  // 2. 更新积分榜
  updateStandings();

  // 3. 计算所有小组排名并确定32强
  const qualifiers = getKnockoutQualifiers();

  // 4. 检查用户是否晋级
  const userQualified = qualifiers.some(q => q.team.id === Game.selectedTeam);
  if (!userQualified) {
    const area = $('knockout-area');
    area.innerHTML = `
      <div style="text-align:center;padding:30px;background:var(--bg-card);border-radius:var(--radius);border:1px solid var(--border-color)">
        <div style="font-size:3rem;margin-bottom:10px">😢</div>
        <h3 style="color:var(--text-primary)">未能晋级淘汰赛</h3>
        <p style="color:var(--text-secondary);margin:8px 0 16px">你的球队在小组赛中排名不够，未能进入32强</p>
        <button class="btn btn-gold" onclick="showFinalResult(false)">📊 查看总结报告</button>
      </div>
    `;
    updateTopScorer();
    return;
  }

  // 5. 进入淘汰赛
  showKnockoutBracket(qualifiers);
}

// ============================================================
// 计算小组排名
// ============================================================
function computeGroupStandings(groupId) {
  const groupTeams = TEAMS_DATA.filter(t => t.group === groupId);
  return groupTeams.map(t => {
    const matches = Game.matchHistory.filter(m =>
      (m.home === t.id || m.away === t.id) && m.simulated
    );
    let pts = 0, w = 0, d = 0, l = 0, gf = 0, ga = 0;
    matches.forEach(m => {
      const isHome = m.home === t.id;
      const scored = isHome ? m.homeScore : m.awayScore;
      const conceded = isHome ? m.awayScore : m.homeScore;
      gf += scored; ga += conceded;
      if (scored > conceded) { pts += 3; w++; }
      else if (scored === conceded) { pts += 1; d++; }
      else { l++; }
    });
    return { team: t, pts, w, d, l, gf, ga, gd: gf - ga, played: matches.length };
  }).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });
}

// ============================================================
// 确定淘汰赛32强 (小组前2 + 成绩最好的8个小组第三)
// ============================================================
function getKnockoutQualifiers() {
  const groups = 'ABCDEFGHIJKL'.split('');
  const qualified = [];
  const thirdPlaced = [];

  groups.forEach(g => {
    const s = computeGroupStandings(g);
    if (s.length >= 2) {
      qualified.push({ rank: '小组第一', group: g, ...s[0] });
      qualified.push({ rank: '小组第二', group: g, ...s[1] });
    }
    if (s.length >= 3) {
      thirdPlaced.push({ group: g, ...s[2] });
    }
  });

  // 成绩最好的8个小组第三
  thirdPlaced.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });

  const bestThird = thirdPlaced.slice(0, 8);
  bestThird.forEach(t => {
    qualified.push({ rank: '小组第三(最佳)', group: t.group, ...t });
  });

  return qualified;
}

// ============================================================
// 淘汰赛 - 32强淘汰赛 (完整对阵)
// ============================================================
function showKnockoutBracket(qualifiers) {
  const area = $('knockout-area');
  if (!area) return;

  // 按表现排序 (积分→净胜球→进球数) 确定种子排名
  const seeded = [...qualifiers].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });

  // 构建32强对阵 (1v32, 16v17, 8v24, 9v25, 5v28, ...)
  const roundOf32 = [];
  for (let i = 0; i < 16; i++) {
    roundOf32.push({
      home: seeded[i],
      away: seeded[31 - i],
      result: null
    });
  }

  // 淘汰赛轮次
  Game.knockoutBracket = {
    rounds: [
      { name: '⚡ 1/16决赛 (32强)', matches: roundOf32, count: 16 },
      { name: '🔹 1/8决赛 (16强)', matches: [], count: 8 },
      { name: '🔸 1/4决赛 (8强)', matches: [], count: 4 },
      { name: '🏅 半决赛 (4强)', matches: [], count: 2 },
      { name: '🏆 决赛', matches: [], count: 1 }
    ],
    currentRound: 0,
    userEliminated: false,
    userAdvanced: false,
    isChampion: false
  };

  // 显示淘汰赛标题
  area.innerHTML = `
    <div style="text-align:center;margin:20px 0 16px">
      <h3 style="color:var(--accent-gold);font-size:1.3rem">🏆 淘汰赛阶段</h3>
      <p style="color:var(--text-secondary);font-size:0.85rem">
        32支晋级球队 · 单场淘汰制 · 共5轮
      </p>
    </div>
    <div id="bracket-container"></div>
  `;

  // 用户排名信息
  const userEntry = seeded.find(s => s.team.id === Game.selectedTeam);
  if (userEntry) {
    const rank = seeded.indexOf(userEntry) + 1;
    const info = document.createElement('div');
    info.style.cssText = 'text-align:center;margin-bottom:16px;font-size:0.9rem;color:var(--accent-gold)';
    info.innerHTML = `${TEAMS_DATA.find(t=>t.id===Game.selectedTeam)?.flag} 你的球队种子排名第 ${rank}/32`;
    area.querySelector('div').after(info);
  }

  // 渲染淘汰赛对阵，等待用户逐场模拟
  renderBracket();
}

function renderBracket() {
  const container = $('bracket-container');
  if (!container) return;
  const { rounds, currentRound } = Game.knockoutBracket;
  const userTeamId = Game.selectedTeam;

  let html = '';
  rounds.forEach((round, ri) => {
    if (round.matches.length === 0) return;

    html += `<div class="ko-round" id="kround-${ri}">
      <div class="ko-round-title">${round.name} <span class="ko-round-count">(${round.matches.length}场)</span></div>
      <div class="ko-matches">`;

    round.matches.forEach((match, mi) => {
      if (!match.home || !match.away) return;

      const isUserMatch = match.home.team.id === userTeamId || match.away.team.id === userTeamId;
      const isPlayed = match.result !== null;
      const isCurrent = !isPlayed && ri === currentRound;
      const isFuture = ri > currentRound && !isPlayed;

      let cardClass = 'ko-match';
      if (isPlayed) {
        if (match.winner) {
          cardClass += match.winner.team.id === userTeamId ? ' ko-won' : ' ko-lost';
        } else {
          cardClass += ' ko-draw';
        }
      } else if (isCurrent) {
        cardClass += ' ko-current';
      }

      html += `<div class="${cardClass}">
        <div class="ko-row${match.home.team.id === userTeamId ? ' ko-user' : ''}">
          <span class="ko-team">${match.home.team.flag} ${match.home.team.name}</span>
          <span class="ko-pts">(${match.home.pts}分)</span>
          <span class="ko-score">${isPlayed ? koFinalScore(match.result, 'home') : '-'}</span>
        </div>
        <div class="ko-row${match.away.team.id === userTeamId ? ' ko-user' : ''}">
          <span class="ko-team">${match.away.team.flag} ${match.away.team.name}</span>
          <span class="ko-pts">(${match.away.pts}分)</span>
          <span class="ko-score">${isPlayed ? koFinalScore(match.result, 'away') : '-'}</span>
        </div>`;

      if (isPlayed && match.result.scorers?.length) {
        html += `<div class="ko-scorers">${match.result.scorers.slice(0, 3).map(s => `${s.player_name} ${s.minute}'`).join('、')}</div>`;
      }

      if (isPlayed && match.result.extraTime) {
        html += `<div class="ko-extra">⚡ 加时赛 ${match.result.extraTime.home} - ${match.result.extraTime.away}</div>`;
      }
      if (isPlayed && match.result.penalties) {
        html += `<div class="ko-extra">🥅 点球大战 ${match.result.penalties.home} - ${match.result.penalties.away}</div>`;
      }

      if (isPlayed && isUserMatch && match.result.substitutions) {
        const userIsHome = match.home.team.id === userTeamId;
        const subs = userIsHome ? match.result.substitutions.home : match.result.substitutions.away;
        if (subs.length) {
          html += `<div class="ko-subs">${renderSubsText(subs)}</div>`;
        }
      }

      if (isCurrent && !isPlayed && !Game.knockoutBracket.userEliminated) {
        html += `<button class="btn btn-primary match-sim-btn" onclick="simulateOneKoMatch(${ri},${mi})" style="margin-top:6px;width:100%">⚽ 模拟比赛</button>`;
      }

      if (isFuture) {
        html += `<div style="text-align:center;color:var(--text-muted);font-size:0.75rem;margin-top:4px">等待晋级球队...</div>`;
      }

      html += `</div>`;
    });

    html += `</div></div>`;
  });

  container.innerHTML = html;

  // 自动滚动到当前轮次
  const el = $(`kround-${currentRound}`);
  if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
}

function simulateOneKoMatch(roundIndex, matchIndex) {
  const bracket = Game.knockoutBracket;
  // 已被淘汰 → 禁止继续模拟
  if (bracket.userEliminated) return;
  const round = bracket.rounds[roundIndex];
  const match = round.matches[matchIndex];
  const userTeamId = Game.selectedTeam;

  const homeTeam = TEAMS_DATA.find(t => t.id === match.home.team.id);
  const awayTeam = TEAMS_DATA.find(t => t.id === match.away.team.id);
  const isUserHome = match.home.team.id === userTeamId;
  const isUserAway = match.away.team.id === userTeamId;

  const homeLineup = isUserHome ? Game.lineup : generateAILineup(homeTeam);
  const awayLineup = isUserAway ? Game.lineup : generateAILineup(awayTeam);
  const homeBench = isUserHome ? (Game.bench || []) : generateAIBench(homeTeam, homeLineup);
  const awayBench = isUserAway ? (Game.bench || []) : generateAIBench(awayTeam, awayLineup);

  const result = simulateMatch(homeLineup, awayLineup, homeBench, awayBench);
  result.home = match.home.team.id;
  result.away = match.away.team.id;
  result.simulated = true;
  result.stage = roundIndex >= 4 ? 'final' : 'knockout';

  // 90分钟平局 → 30分钟加时赛 → 仍平则点球大战
  if (result.homeScore === result.awayScore) {
    const et = simulateExtraTime(result.homeLineupAfter, result.awayLineupAfter);
    result.extraTime = et;
    result.scorers.push(...et.scorers);

    if (result.homeScore + et.home === result.awayScore + et.away) {
      result.penalties = simulatePenaltyShootout(result.homeLineupAfter, result.awayLineupAfter);
    }
  }

  // 修正进球者 team 字段（含加时进球者）
  result.scorers?.forEach(s => {
    if (s.team === 'home') s.team = match.home.team.id;
    else if (s.team === 'away') s.team = match.away.team.id;
  });

  Game.matchHistory.push(result);
  match.result = result;

  // 确定胜者（含加时/点球）
  let winner, loser;
  const totalHome = result.homeScore + (result.extraTime?.home || 0);
  const totalAway = result.awayScore + (result.extraTime?.away || 0);
  if (result.penalties) {
    if (result.penalties.winner === 'home') {
      winner = match.home; loser = match.away;
    } else {
      winner = match.away; loser = match.home;
    }
  } else if (totalHome > totalAway) {
    winner = match.home; loser = match.away;
  } else if (totalAway > totalHome) {
    winner = match.away; loser = match.home;
  } else {
    // 理论上不会到达（加时后仍平必然进入点球）
    winner = match.home; loser = match.away;
  }
  match.winner = winner;
  match.loser = loser;

  // 跟踪用户晋级/淘汰
  const userLost = loser.team.id === userTeamId;
  const userWon = winner.team.id === userTeamId;
  if (userLost) bracket.userEliminated = true;
  if (userWon) bracket.userAdvanced = true;

  // 更新用户进球统计
  if (isUserHome || isUserAway) {
    Game.stats.goals += isUserHome ? result.homeScore : result.awayScore;
  }

  // 更新最佳射手
  updateTopScorer();

  // 重新渲染
  bracket.currentRound = roundIndex;
  renderBracket();

  // 用户被淘汰 → 立即停止，不再模拟剩余比赛
  if (userLost) {
    showKoCompleteButton();
    return;
  }

  // 检查本轮是否全部完成
  const allDone = round.matches.every(m => m.result !== null);
  if (allDone) {
    // 决赛结束 → 夺冠！
    if (roundIndex >= 4) {
      bracket.isChampion = true;
      showKoCompleteButton();
      return;
    }
    // 进入下一轮
    advanceKnockoutRound(roundIndex);
  }
}

function advanceKnockoutRound(roundIndex) {
  const bracket = Game.knockoutBracket;
  const round = bracket.rounds[roundIndex];
  const nextRoundIndex = roundIndex + 1;
  const nextRound = bracket.rounds[nextRoundIndex];

  // 构建下一轮对阵 (相邻胜者配对)
  for (let i = 0; i < round.matches.length; i += 2) {
    if (i + 1 < round.matches.length && round.matches[i].winner && round.matches[i + 1].winner) {
      nextRound.matches.push({
        home: round.matches[i].winner,
        away: round.matches[i + 1].winner,
        result: null
      });
    }
  }

  bracket.currentRound = nextRoundIndex;
  renderBracket();

  // 滚动到新轮次
  setTimeout(() => {
    const el = $(`kround-${nextRoundIndex}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 200);
}

function showKoCompleteButton() {
  if ($('btn-ko-complete')) return;
  const area = $('knockout-area');
  const div = document.createElement('div');
  div.id = 'btn-ko-complete';
  div.style.cssText = 'text-align:center;margin-top:20px;padding:16px;background:linear-gradient(135deg,rgba(255,214,0,0.1),rgba(255,171,0,0.05));border-radius:var(--radius);border:1px solid rgba(255,214,0,0.3)';
  div.innerHTML = `
    <div style="margin-bottom:10px;color:var(--text-secondary);font-size:0.95rem">
      ${Game.knockoutBracket.isChampion ? '🏆 恭喜夺冠！' : Game.knockoutBracket.userEliminated ? '😢 你的球队被淘汰了' : '😢 淘汰赛结束'}
    </div>
    <button class="btn btn-gold" onclick="showFinalResult(Game.knockoutBracket.isChampion)">📊 查看总结报告</button>
  `;
  area.appendChild(div);
  setTimeout(() => div.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
}

// ============================================================
// 最终结果
// ============================================================
function showFinalResult(won) {
  showScreen('screen-result');
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  const container = $('result-container');

  // 更新最佳射手统计
  updateTopScorer();

  // 从比赛记录重新计算胜平负 (包含小组赛+淘汰赛)
  let wins = 0, draws = 0, losses = 0;
  Game.matchHistory.forEach(m => {
    if (m.home === Game.selectedTeam) {
      if (m.homeScore > m.awayScore) wins++;
      else if (m.homeScore === m.awayScore) draws++;
      else losses++;
    } else if (m.away === Game.selectedTeam) {
      if (m.awayScore > m.homeScore) wins++;
      else if (m.awayScore === m.homeScore) draws++;
      else losses++;
    }
  });
  Game.stats.wins = wins;
  Game.stats.draws = draws;
  Game.stats.losses = losses;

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
    <div class="result-best-player">
      <div class="bp-label">⚽ 最佳射手</div>
      <div class="bp-name">${Game.stats.topScorer} (${Game.stats.topScorerGoals}球)</div>
    </div>
    <button class="btn btn-gold" onclick="resetGame()" style="margin-top:24px">🔄 再来一局</button>
  `;
}

// ============================================================
// 重新开始
// ============================================================
function resetGame() {
  Game.selectedTeam = null;
  Game.selectedFormation = null;
  Game.lineup = [];
  Game.bench = [];
  Game.groupResults = null;
  Game.matchHistory = [];
  Game.stats = { goals: 0, wins: 0, draws: 0, losses: 0, topScorer: null, topScorerGoals: 0 };
  Game.drafted = false;
  Game.groupStageCompleted = false;
  Game.knockoutBracket = null;
  Game.knockoutComplete = false;
  Game.isChampion = false;
  qsa('.team-card').forEach(c => c.classList.remove('selected'));
  $('confirm-team').disabled = true;
  $('confirm-team').textContent = '确认选择';
  showScreen('home');
}

// ============================================================
// AI 生成阵容
// ============================================================
function generateAILineup(team) {
  if (!team || !team.players || team.players.length < 11) {
    // 生成虚拟球员
    const virtual = [];
    for (let i = 0; i < 11; i++) {
      const pos = ['GK','DEF','DEF','DEF','DEF','MID','MID','MID','FWD','FWD','FWD'][i];
      virtual.push({
        id: `${team?.id || 'AI'}_${i}`,
        name: `${team?.name || 'AI'}球员${i + 1}`,
        position: pos,
        rating: (team?.strength || 75) + randInt(-5, 5)
      });
    }
    return virtual;
  }

  const positions = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
  const used = new Set();
  const lineup = [];
  positions.forEach(pos => {
    const candidates = team.players.filter(p => p.position === pos && !used.has(p.id));
    if (candidates.length === 0) {
      // 邻近位置补位
      const fallback = team.players.filter(p => !used.has(p.id));
      if (fallback.length > 0) {
        const pick = fallback[Math.floor(Math.random() * fallback.length)];
        used.add(pick.id);
        lineup.push(pick);
      }
    } else {
      const pick = candidates.sort((a, b) => b.rating - a.rating)[0];
      used.add(pick.id);
      lineup.push(pick);
    }
  });
  return lineup;
}

// AI 生成替补：从剩余球员中按评分取前5名
function generateAIBench(team, lineup) {
  if (!team || !team.players) return [];
  const lineupIds = new Set((lineup || []).map(p => p.id));
  const remaining = team.players.filter(p => !lineupIds.has(p.id));
  return remaining.sort((a, b) => b.rating - a.rating).slice(0, 5);
}

// 初始化
document.addEventListener('DOMContentLoaded', initApp);
