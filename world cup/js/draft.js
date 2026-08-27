// ============================================================
// 2026 世界杯足球小游戏 - 球员选秀逻辑（首发 + 替补）
// ============================================================

let selectedSlotIndex = -1;
let slotAssignments = [];
let assignedPlayerIds = new Set();
let currentFilter = 'ALL';
let currentFormation = null;
let allTeamPlayers = [];
let playersByPos = { GK: [], DEF: [], MID: [], FWD: [] };

// 替补相关状态
let draftPhase = 'starters';        // 'starters' | 'bench'
let benchAssignments = [];          // 5个替补槽位
let selectedBenchIndex = -1;        // 选中的替补槽位
const BENCH_SIZE = 5;

function startDraft() {
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  const formation = FORMATIONS.find(f => f.id === Game.selectedFormation);
  if (!team || !formation) return;

  Game.lineup = [];
  Game.bench = [];
  selectedSlotIndex = -1;
  selectedBenchIndex = -1;
  currentFormation = formation;
  currentFilter = 'ALL';
  draftPhase = 'starters';

  // 获取所选球队的全部球员
  allTeamPlayers = [...team.players];

  // 按位置分组，每组按评分降序排列
  playersByPos = { GK: [], DEF: [], MID: [], FWD: [] };
  allTeamPlayers.forEach(p => {
    if (playersByPos[p.position]) {
      playersByPos[p.position].push(p);
    }
  });
  Object.keys(playersByPos).forEach(pos => {
    playersByPos[pos].sort((a, b) => b.rating - a.rating);
  });

  // 初始化槽位
  slotAssignments = new Array(formation.positions.length).fill(null);
  benchAssignments = new Array(BENCH_SIZE).fill(null);
  assignedPlayerIds = new Set();

  // 显示球队信息
  const draftTeam = $('draft-team');
  const isTextFlag = /^[A-Za-z]{2,4}$/.test(team.flag);
  draftTeam.innerHTML = `
    <div class="draft-team-flag${isTextFlag ? ' text-flag' : ''}">${team.flag}</div>
    <div class="draft-team-name">${team.name} · 选择阵容</div>
  `;

  // 界面阶段切换：显示首发槽位，隐藏替补槽位
  $('slot-grid-section').style.display = '';
  $('bench-grid-section').style.display = 'none';
  const hint = $('draft-phase-hint');
  hint.textContent = '先选出11名首发球员';
  hint.className = 'draft-phase-hint';

  // 渲染选择界面
  renderPoolTabs();
  renderPlayerPool();
  renderSlotGrid();
  updateProgress();
  $('draft-complete').classList.add('hidden');
}

// ========== 球员池 ==========

function renderPoolTabs() {
  const container = $('pool-tabs');
  const total = Object.values(playersByPos).reduce((sum, arr) => sum + arr.length, 0);
  const tabs = [
    { key: 'ALL', label: '全部', count: total },
    { key: 'GK', label: '🧤 门将', count: playersByPos.GK.length },
    { key: 'DEF', label: '🛡️ 后卫', count: playersByPos.DEF.length },
    { key: 'MID', label: '⚡ 中场', count: playersByPos.MID.length },
    { key: 'FWD', label: '⚽ 前锋', count: playersByPos.FWD.length },
  ];

  container.innerHTML = tabs.map(t => `
    <div class="pool-tab ${currentFilter === t.key ? 'active' : ''}" data-filter="${t.key}" onclick="onFilterClick('${t.key}')">
      ${t.label} <span class="tab-count">${t.count}</span>
    </div>
  `).join('');
}

function onFilterClick(filter) {
  currentFilter = filter;
  renderPoolTabs();
  renderPlayerPool();
}

function renderPlayerPool() {
  const grid = $('player-grid');

  let players;
  if (currentFilter === 'ALL') {
    players = [...playersByPos.GK, ...playersByPos.DEF, ...playersByPos.MID, ...playersByPos.FWD];
  } else {
    players = playersByPos[currentFilter] || [];
  }

  if (players.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--text-muted);font-size:0.85rem">该位置暂无球员</div>`;
    return;
  }

  grid.innerHTML = players.map(p => {
    const isAssigned = assignedPlayerIds.has(p.id);
    return `
      <div class="player-card ${isAssigned ? 'assigned' : ''}" onclick="${isAssigned ? '' : `onPlayerClick('${p.id}')`}" title="${p.name}">
        <div class="pc-name">${p.name}</div>
        <div class="pc-pos ${p.position}">${p.position}</div>
        <div class="pc-rating">${p.rating}</div>
        <div class="pc-stars">${stars(p.rating)}</div>
      </div>
    `;
  }).join('');
}

// ========== 首发槽位 ==========

function renderSlotGrid() {
  const grid = $('slot-grid');
  const formation = currentFormation;
  if (!formation) return;

  grid.innerHTML = formation.positions.map((pos, i) => {
    const player = slotAssignments[i];
    const isSelected = selectedSlotIndex === i;
    const isFilled = player !== null;
    const icon = pos.role === 'GK' ? '🧤' : pos.role === 'DEF' ? '🛡️' : pos.role === 'MID' ? '⚡' : '⚽';

    let content;
    if (isFilled) {
      content = `
        <div class="slot-icon">${icon}</div>
        <div class="slot-label">${pos.label}</div>
        <div class="slot-player-name">${player.name}</div>
        <div class="slot-player-rating">${player.rating}</div>
        <div class="slot-pos-tag ${player.position}">${player.position}</div>
      `;
    } else {
      content = `
        <div class="slot-icon">${icon}</div>
        <div class="slot-label">${pos.label}</div>
        <div class="slot-empty-text">点击选择</div>
        <div class="slot-pos-tag ${pos.role}">${pos.role}</div>
      `;
    }

    return `
      <div class="slot-card ${isSelected ? 'selected' : ''} ${isFilled ? 'filled' : ''}" onclick="onSlotClick(${i})">
        ${content}
      </div>
    `;
  }).join('');
}

// ========== 替补槽位 ==========

function renderBenchGrid() {
  const grid = $('bench-grid');
  if (!grid) return;

  grid.innerHTML = benchAssignments.map((player, i) => {
    const isSelected = selectedBenchIndex === i;
    const isFilled = player !== null;

    let content;
    if (isFilled) {
      content = `
        <div class="slot-icon">🪑</div>
        <div class="slot-label">替补 ${i + 1}</div>
        <div class="slot-player-name">${player.name}</div>
        <div class="slot-player-rating">${player.rating}</div>
        <div class="slot-pos-tag ${player.position}">${player.position}</div>
      `;
    } else {
      content = `
        <div class="slot-icon">🪑</div>
        <div class="slot-label">替补 ${i + 1}</div>
        <div class="slot-empty-text">点击选择</div>
      `;
    }

    return `
      <div class="slot-card bench-card ${isSelected ? 'selected' : ''} ${isFilled ? 'filled' : ''}" onclick="onBenchSlotClick(${i})">
        ${content}
      </div>
    `;
  }).join('');
}

// ========== 交互事件 ==========

function onSlotClick(index) {
  if (draftPhase !== 'starters') return;

  const player = slotAssignments[index];

  if (player !== null) {
    // 槽位已有球员 → 取消分配
    assignedPlayerIds.delete(player.id);
    slotAssignments[index] = null;
    selectedSlotIndex = -1;
    renderSlotGrid();
    renderPlayerPool();
    updateProgress();
    return;
  }

  // 切换选中状态
  selectedSlotIndex = (selectedSlotIndex === index) ? -1 : index;
  renderSlotGrid();
}

function onBenchSlotClick(index) {
  if (draftPhase !== 'bench') return;

  const player = benchAssignments[index];

  if (player !== null) {
    // 槽位已有球员 → 取消分配
    assignedPlayerIds.delete(player.id);
    benchAssignments[index] = null;
    selectedBenchIndex = -1;
    renderBenchGrid();
    renderPlayerPool();
    updateProgress();
    return;
  }

  // 切换选中状态
  selectedBenchIndex = (selectedBenchIndex === index) ? -1 : index;
  renderBenchGrid();
}

function onPlayerClick(playerId) {
  const player = allTeamPlayers.find(p => p.id === playerId);
  if (!player) return;

  // 球员已被分配（首发或替补）
  if (assignedPlayerIds.has(player.id)) return;

  if (draftPhase === 'starters') {
    if (selectedSlotIndex === -1) return; // 没有选中任何槽位
    slotAssignments[selectedSlotIndex] = player;
    assignedPlayerIds.add(player.id);
    selectedSlotIndex = -1;
    renderSlotGrid();
  } else if (draftPhase === 'bench') {
    // 未选中槽位 → 自动填入第一个空位；已选中 → 填入该槽位
    let targetIndex = selectedBenchIndex;
    if (targetIndex === -1) {
      targetIndex = benchAssignments.findIndex(s => s === null);
      if (targetIndex === -1) return; // 替补已满
    }
    benchAssignments[targetIndex] = player;
    assignedPlayerIds.add(player.id);
    selectedBenchIndex = -1;
    renderBenchGrid();
  } else {
    return;
  }

  renderPlayerPool();
  updateProgress();
}

// ========== 阶段切换 ==========

function enterBenchPhase() {
  draftPhase = 'bench';
  selectedSlotIndex = -1;
  selectedBenchIndex = -1;

  // 切换界面：隐藏首发槽位，显示替补槽位
  $('slot-grid-section').style.display = 'none';
  $('bench-grid-section').style.display = '';

  const hint = $('draft-phase-hint');
  hint.textContent = '首发已就位！再从剩余球员中选出5名替补';
  hint.className = 'draft-phase-hint bench';

  // 重置筛选并重新渲染
  currentFilter = 'ALL';
  renderPoolTabs();
  renderBenchGrid();
  renderPlayerPool();
}

// ========== 进度与完成 ==========

function updateProgress() {
  if (draftPhase === 'starters') {
    const filled = slotAssignments.filter(s => s !== null).length;
    const total = slotAssignments.length;
    $('selection-count').textContent = `${filled}/${total}`;

    if (filled === total) {
      // 全部填满，保存阵容到 Game.lineup，进入替补阶段
      Game.lineup = slotAssignments.map(s => ({ ...s }));
      enterBenchPhase();
      return;
    }
    $('draft-complete').classList.add('hidden');
  } else {
    const filled = benchAssignments.filter(s => s !== null).length;
    $('bench-selection-count').textContent = `${filled}/${BENCH_SIZE}`;

    if (filled === BENCH_SIZE) {
      // 替补选满，保存到 Game.bench
      Game.bench = benchAssignments.map(s => ({ ...s }));
      $('draft-complete').classList.remove('hidden');
    } else {
      $('draft-complete').classList.add('hidden');
    }
  }
}

// 查看阵容
function viewLineup() {
  showLineup();
}
