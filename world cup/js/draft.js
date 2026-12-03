let selectedSlotIndex = -1;
let slotAssignments = [];
let assignedPlayerIds = new Set();
let currentFilter = 'FIT';
let currentFormation = null;
let allTeamPlayers = [];
let playersByPos = { GK: [], DEF: [], MID: [], FWD: [] };

function startDraft(options = {}) {
  const team = TEAMS_DATA.find(t => t.id === Game.selectedTeam);
  currentFormation = FORMATIONS.find(f => f.id === Game.selectedFormation);
  if (!team || !currentFormation) return;
  allTeamPlayers = team.players.filter(p => isPlayerAvailable(team.id, p.id));
  if(Game.draftFormation && Game.draftFormation !== Game.selectedFormation)Game.draftUndo=null;
  playersByPos = { GK: [], DEF: [], MID: [], FWD: [] };
  allTeamPlayers.forEach(p => Object.keys(playersByPos).forEach(role => {
    if (canPlayRole(p, role)) playersByPos[role].push(p);
  }));
  const existing = options.preserve && (!Game.draftFormation || Game.draftFormation === Game.selectedFormation) ? (Game.draftSlots?.length ? Game.draftSlots : Game.lineup) : [];
  const used = new Set();
  slotAssignments = currentFormation.positions.map((slot, i) => {
    const source = allTeamPlayers.find(p => p.id === existing[i]?.id);
    if (!source || used.has(source.id)) return null;
    used.add(source.id); return assignToPosition(source, slot);
  });
  selectedSlotIndex = slotAssignments.findIndex(p => !p);
  currentFilter = selectedSlotIndex >= 0 ? 'FIT' : 'ALL';
  $('draft-team').innerHTML = `<span class="draft-team-name">${teamFlagHTML(team)} ${h(team.name)} · ${h(currentFormation.name)}</span>`;
  updateDraft();
}
function updateDraft() {
  assignedPlayerIds = new Set(slotAssignments.filter(Boolean).map(p => p.id));
  Game.draftSlots = cloneMatchValue(slotAssignments);
  Game.draftFormation = Game.selectedFormation;
  Game.lineup = slotAssignments.every(Boolean) ? cloneMatchValue(slotAssignments) : [];
  Game.bench = allTeamPlayers.filter(p => !assignedPlayerIds.has(p.id));
  renderSlotGrid(); renderPoolTabs(); renderPlayerPool(); updateProgress(); saveGame();
}
function renderPoolTabs() {
  const slot = currentFormation?.positions[selectedSlotIndex];
  if ($('pool-current-slot')) $('pool-current-slot').textContent = slot ? `${slot.label} · ${slot.code}` : '球员名单';
  const tabs = [
    ...(slot ? [{ key: 'FIT', label: '适配', count: allTeamPlayers.filter(p => positionFactor(p, slot) === 1).length }] : []),
    { key: 'ALL', label: '全部', count: allTeamPlayers.length },
    ...Object.entries({ GK:'门将', DEF:'后卫', MID:'中场', FWD:'前锋' }).map(([key,label]) => ({ key, label, count: playersByPos[key].length }))
  ];
  $('pool-tabs').innerHTML = tabs.map(t => `<button class="pool-tab ${currentFilter === t.key ? 'active' : ''}" aria-pressed="${currentFilter === t.key}" onclick="onFilterClick('${t.key}')">${h(t.label)} <span class="tab-count">${t.count}</span></button>`).join('');
}
function onFilterClick(filter) { currentFilter = filter; renderPoolTabs(); renderPlayerPool(); }
function renderPlayerPool() {
  const slot = currentFormation?.positions[selectedSlotIndex];
  let players = allTeamPlayers.filter(p => currentFilter === 'ALL' || (currentFilter === 'FIT' ? !slot || positionFactor(p, slot) === 1 : canPlayRole(p, currentFilter)));
  const search = ($('player-search')?.value || '').trim().toLowerCase();
  const sortBy = $('pool-sort')?.value || 'default';
  const value = p => {
    if (sortBy === 'default') return slot ? effectiveContribution(p, slot) : p.rating;
    const view = slot ? assignToPosition(p, slot) : p;
    return view[sortBy] ?? view.rating;
  };
  if (search) players = players.filter(p => `${p.name} ${p.officialName} ${positionsText(p)} ${preferredPositions(p).join(' ')}`.toLowerCase().includes(search));
  players = [...players].sort((a, b) => Number(assignedPlayerIds.has(a.id)) - Number(assignedPlayerIds.has(b.id)) ||
    value(b) - value(a) || b.rating - a.rating || a.id.localeCompare(b.id));
  $('player-grid').innerHTML = players.length ? players.map(p => {
    const used = assignedPlayerIds.has(p.id), factor = slot ? positionFactor(p, slot) : 1;
    return `<div class="player-pool-entry"><button class="player-card ${used ? 'assigned' : ''} ${factor < 1 ? 'out-of-position' : ''}" data-player-id="${p.id}" ${used ? 'disabled' : ''} onclick="onPlayerClick('${p.id}')" title="${h(p.name)} · ${h(positionsText(p))}">
      <span class="pc-name">${h(p.name)}</span><span class="pc-positions">${h(preferredPositions(p).join(' / '))}</span>
      <strong class="pc-rating">${displayRating(slot ? effectiveRating(p, slot) : p.rating)}</strong>
      <span class="pc-fit ${factor === 1 ? 'fit-good' : 'fit-warning'}" title="${h(positionFitText(factor))}">${used ? '已选' : slot && factor < 1 ? positionPercent(factor) : ''}</span></button>${playerAttributesHTML(slot?assignToPosition(p,slot):p)}</div>`;
  }).join('') : '<p class="empty-state">没有符合筛选的球员，可切换“全部”或修改搜索。</p>';
}
function renderSlotGrid() {
  $('slot-grid').innerHTML = currentFormation.positions.map((slot, i) => {
    const p = slotAssignments[i];
    return `<div class="slot-cell"><button class="slot-card ${selectedSlotIndex === i ? 'selected' : ''} ${p ? 'filled' : ''}" aria-label="${h(slot.label)} · ${p ? h(p.name) : '选择球员'}" aria-pressed="${selectedSlotIndex === i}" onclick="onSlotClick(${i})">
      <span class="slot-label">${h(slot.label)} <small>${slot.code}</small></span>
      <span class="slot-player-name${p ? '' : ' slot-add'}">${p ? h(p.name) : '+'}</span>
      ${p ? `<strong class="slot-player-rating">${displayRating(p.rating)}</strong>${p.adaptation < 1 ? `<span class="fit-warning" title="${h(positionFitText(p.adaptation))}">${positionPercent(p.adaptation)}</span>` : ''}` : ''}
      </button>${p ? `<button class="slot-remove" aria-label="移除${h(p.name)}" onclick="removeDraftPlayer(${i})">×</button><button class="slot-inspect text-button" type="button" onclick="openDraftPlayerInspector(${i})" aria-label="查看${h(p.name)}的能力">能力</button>` : ''}</div>`;
  }).join('');
}
function onSlotClick(index) {
  selectedSlotIndex = index; currentFilter = 'FIT';
  if ($('player-search')) $('player-search').value = '';
  renderSlotGrid(); renderPoolTabs(); renderPlayerPool(); updateProgress();
  if(window.innerWidth < 760)document.querySelector('.player-pool-section').scrollIntoView({behavior:'smooth',block:'start'});
}
function removeDraftPlayer(index) {
  slotAssignments[index] = null; selectedSlotIndex = index; currentFilter = 'FIT'; updateDraft();
}
function onPlayerClick(id) {
  if (assignedPlayerIds.has(id)) return;
  if (selectedSlotIndex < 0) selectedSlotIndex = slotAssignments.findIndex(p => !p);
  const player = allTeamPlayers.find(p => p.id === id);
  if (selectedSlotIndex < 0 || !player) { $('draft-phase-hint').textContent = '先选择要替换的首发位置'; return; }
  slotAssignments[selectedSlotIndex] = assignToPosition(player, currentFormation.positions[selectedSlotIndex]);
  const next = slotAssignments.findIndex((p, i) => !p && i > selectedSlotIndex);
  selectedSlotIndex = next >= 0 ? next : slotAssignments.findIndex(p => !p);
  currentFilter = selectedSlotIndex >= 0 ? 'FIT' : 'ALL';
  if ($('player-search')) $('player-search').value = '';
  updateDraft();
}
function recommendDraft() {
  Game.draftUndo = cloneMatchValue(slotAssignments);
  slotAssignments = generateAILineup(TEAMS_DATA.find(t => t.id === Game.selectedTeam), Game.selectedFormation);
  selectedSlotIndex = -1; currentFilter = 'ALL'; updateDraft();
}
function undoRecommendedDraft() {
  if (!Game.draftUndo) return;
  slotAssignments = cloneMatchValue(Game.draftUndo).map(p => p && isPlayerAvailable(Game.selectedTeam, p.id) ? p : null); Game.draftUndo = null;
  selectedSlotIndex = slotAssignments.findIndex(p => !p); currentFilter = selectedSlotIndex >= 0 ? 'FIT' : 'ALL'; updateDraft();
}
function updateProgress() {
  const count = slotAssignments.filter(Boolean).length;
  $('selection-count').textContent = `${count}/11`;
  $('draft-phase-hint').textContent = '';
  $('draft-complete').classList.toggle('hidden', count !== 11);
  $('undo-recommend').disabled = !Game.draftUndo;
  $('bench-grid-section').style.display = count === 11 ? '' : 'none';
  $('bench-selection-count').textContent = `${Game.bench.length}人`;
  $('bench-grid').innerHTML = Game.bench.map(p => `<span class="bench-item">${h(p.name)} <small>${h(preferredPositions(p).join('/'))}</small> <strong>${p.rating}</strong></span>`).join('');
}
function viewLineup() { if (slotAssignments.every(Boolean) && slotAssignments.length === 11) { showLineup(); saveGame(); } }
function editLineup() { showScreen('screen-draft'); startDraft({ preserve: true }); }
