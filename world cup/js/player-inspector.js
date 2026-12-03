let inspectorContext = null;

function openDraftPlayerInspector(index) {
  const player = slotAssignments[index];
  if (player) openPlayerInspector(player, currentFormation.positions[index].code);
}

function openPlayerInspector(player, slot) {
  inspectorContext = { player, slot };
  $('inspector-picker-label').hidden = true;
  renderPlayerInspector();
  if (!$('player-inspector').open) $('player-inspector').showModal();
}

function openMatchPlayerInspector(playerId) {
  const match = Game.liveMatch;
  if (!match?.userSide) return;
  const side = match.sides[match.userSide];
  const starters = activePlayers(side);
  const keeper = $('inspector-picker');
  const playerOptions = side.squad.map(p => `<option value="${h(p.id)}">${h(p.name)} · ${h(preferredPositions(p).join('/'))}</option>`);
  keeper.innerHTML = playerOptions.join('');
  keeper.value = playerId || starters[0]?.id || side.squad[0]?.id || '';
  $('inspector-picker-label').hidden = false;
  inspectorContext = { matchId: match.id };
  renderPlayerInspector();
  if (!$('player-inspector').open) $('player-inspector').showModal();
}

function renderPlayerInspector() {
  const content = $('inspector-content');
  if (!content || !inspectorContext) return;
  let { player, slot } = inspectorContext, onField = false, side, stamina, state;
  if ('matchId' in inspectorContext) {
    const match = Game.liveMatch;
    if (!match?.userSide || match.id !== inspectorContext.matchId) return;
    side = match.sides[match.userSide];
    const id = $('inspector-picker').value;
    const index = side.lineup.findIndex(p => p?.id === id);
    onField = index !== -1;
    const draft = canManageMatch(match) ? Game.formationDraft : null;
    const plannedIndex = draft?.playerIds.indexOf(id) ?? -1;
    const plannedSlot = plannedIndex >= 0
      ? FORMATIONS.find(f => f.id === draft.formationId)?.positions[plannedIndex]?.code : null;
    player = side.lineup[index] || side.squad.find(p => p.id === id);
    slot = onField ? side.slotCodes[index] : null;
    if (plannedSlot && plannedSlot !== slot) {
      slot = plannedSlot;
      state = '待确认位置预览';
    } else state = onField ? '场上' : side.sentOff.includes(id) ? '已罚下'
      : side.substitutedOut.includes(id) ? '已换下' : '替补';
    stamina = side.fitness[id]?.stamina;
  }
  if (!player) { content.innerHTML = ''; return; }
  const base = player.baseAttributes || player;
  const effective = slot ? side ? matchPlayerAttributes(side, player, slot) : assignToPosition(player, slot) : null;
  const displayContext = effective ? side
    ? `按${state === '待确认位置预览' ? '待确认位置' : '当前位置'}和剩余体力计算`
    : '仅计位置适配，未计比赛疲劳' : '';
  const body = `<h3>${h(player.name)}</h3>
    <div class="inspector-meta">
      <span>总评 <strong>${displayRating(base.rating)}</strong></span>
      <span>擅长位置：${h(positionsText(player))}</span>
      ${state ? `<span>${state}</span>` : ''}
      ${stamina != null ? `<span>剩余体力 <strong>${Math.round(stamina)}%</strong></span>` : ''}
      ${slot ? `<span>${h(POSITION_LABELS[slot] || slot)} · ${positionFitText(positionFactor(player, slot))}</span>` : ''}
    </div>
    <table class="inspector-attributes"><thead><tr><th scope="col">能力</th><th scope="col">基础值</th>${effective ? '<th scope="col">有效值</th>' : ''}</tr></thead>
    <tbody>${Object.entries(ATTRIBUTE_LABELS).map(([key,label]) => `<tr><th scope="row">${label}</th><td>${displayRating(base[key] ?? base.rating)}</td>${effective ? `<td>${displayRating(effective[key] ?? effective.rating)}</td>` : ''}</tr>`).join('')}</tbody></table>
    <p class="inspector-note">${displayContext ? displayContext + '。' : ''}耐力决定体力下降速度，数值本身不随比赛变化。来源：${staminaSourceText(player)}。</p>`;
  if (content.dataset.currentHtml !== body) {
    content.innerHTML = body;
    content.dataset.currentHtml = body;
  }
}
