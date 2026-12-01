// Emberwood v2 — campfire, spike wall, shelter, torch: costs, ghost preview, placement, sleep.
window.EW = window.EW || {};

EW.building = { mode: false, selected: 'campfire', ghost: { x: 0, y: 0, ok: false } };

EW.buildCost = function (type) { return EW.CFG.COST[type]; };

EW.canAfford = function (S, type) {
  const c = EW.buildCost(type);
  for (const k in c) if ((S.player.inv[k] || 0) < c[k]) return false;
  return true;
};

EW.ghostValid = function (S, x, y) {
  const C = EW.CFG, W = S.world;
  if (EW.dist(x, y, W.cabin.x, W.cabin.y) > C.BUILD_R) return false;
  if (EW.dist(x, y, W.cabin.x, W.cabin.y) < 90) return false;
  if (x > W.stream.x0 - 30 && x < W.stream.x1 + 30) return false;
  for (const t of W.trees) if (t.hits > 0 && EW.dist(x, y, t.x, t.y) < 48) return false;
  for (const r of W.rocks) if (r.hits > 0 && EW.dist(x, y, r.x, r.y) < 48) return false;
  for (const b of W.bushes) if (b.hits > 0 && EW.dist(x, y, b.x, b.y) < 48) return false;
  for (const b of S.buildings) if (EW.dist(x, y, b.x, b.y) < 76) return false;
  return true;
};

EW.buildingUpdate = function (S, dt) {
  const inp = EW.input, p = S.player;
  // toggle build menu with B (edge)
  const bDown = inp.down('KeyB');
  if (bDown && !S._bHeld) { EW.building.mode = !EW.building.mode; }
  S._bHeld = bDown;
  if (EW.building.mode) {
    if (inp.down('Digit1')) EW.building.selected = 'campfire';
    if (inp.down('Digit2')) EW.building.selected = 'wall';
    if (inp.down('Digit3')) EW.building.selected = 'shelter';
    if (inp.down('Digit4')) EW.building.selected = 'torch';
    const gx = Math.round(inp.mouse.wx / 20) * 20, gy = Math.round(inp.mouse.wy / 20) * 20;
    EW.building.ghost = { x: gx, y: gy, ok: EW.ghostValid(S, gx, gy) };
    if (inp.takeRightClick()) EW.building.mode = false;
    if (inp.down('Escape')) EW.building.mode = false;
    const click = inp.takeClick();
    if (click && EW.building.ghost.ok) {
      const type = EW.building.selected;
      if (type === 'torch') {
        if (p.inv.torch > 0) { EW.addFloat(S, p.x, p.y - 30, 'Already carrying a torch', '#ffe9a8'); return; }
        if (!EW.canAfford(S, type)) { EW.addFloat(S, p.x, p.y - 30, 'Need 1 wood + 1 flint', '#ff9db1'); return; }
        const c = EW.buildCost(type);
        for (const k in c) p.inv[k] -= c[k];
        p.inv.torch = 1;
        S.stats.built++;
        EW.audio.thud();
        EW.addFloat(S, p.x, p.y - 30, 'Torch lit', '#ffd76a');
        EW.building.mode = false;
        return;
      }
      if (!EW.canAfford(S, type)) {
        EW.addFloat(S, p.x, p.y - 30, 'Not enough resources', '#ff9db1');
        return;
      }
      const c = EW.buildCost(type);
      for (const k in c) p.inv[k] -= c[k];
      S.buildings.push({ type: type, x: EW.building.ghost.x, y: EW.building.ghost.y, hp: type === 'wall' ? EW.CFG.WALL_HP : 0 });
      S.stats.built++;
      EW.burst(S, EW.building.ghost.x, EW.building.ghost.y, 10, '#cbb28a', 'dust');
      EW.audio.thud();
      S.shake = 2;
    }
  }
  // sleep in the shelter: E near a shelter at night
  if (!S.sleeping) {
    for (const b of S.buildings) {
      if (b.type === 'shelter' && EW.dist(p.x, p.y, b.x, b.y) < 60) {
        S.nearShelter = true;
        const eDown = inp.down('KeyE');
        if (eDown && !p._eHeld && EW.phaseOf(S.dayTime) === 'night') {
          S.sleeping = true; S.sleepT = 2.4; S.sleptApplied = false;
          EW.audio.chime();
        }
        p._eHeld = eDown;
        return;
      }
    }
    S.nearShelter = false;
  }
};

// dawn: regrow, flint glints by the stream, wolves retreat
EW.doDawn = function (S) {
  S.day++;
  for (const t of S.world.trees) t.hits = t.maxHits;
  for (const b of S.world.bushes) b.hits = b.maxHits;
  for (const r of S.world.rocks) r.hits = r.maxHits;
  if (S.world.flints.length < 2) {
    S.world.flints.push({ x: EW.rand(360, 460), y: EW.rand(300, 1300), taken: false });
  }
  for (const w of S.wolves) if (w.state !== 'flee' && w.state !== 'limp') { w.state = 'flee'; }
  S.player.hp = Math.min(100, S.player.hp + 6);
  S.toast = 'Dawn of Day ' + S.day + ' — the vale gives a little back';
  S.toastT = 3;
  EW.audio.chime();
  if (S.day > EW.CFG.WIN_NIGHTS) S.mode = 'win';
};
