// Emberwood v2 — Wren: movement, chopping, gathering, eating, axe, warmth/hunger/health.
window.EW = window.EW || {};

EW.newPlayer = function (x, y) {
  return {
    x: x, y: y, hp: 100, hunger: 100, warm: 100, face: -Math.PI / 2,
    moving: false, running: false,
    inv: { wood: 0, stone: 0, berry: 0, flint: 0, torch: 0 },
    swingT: 0, swingCd: 0, chopProg: 0, chopTarget: null, drinkCd: 0,
    shiver: 0, _fHeld: false, _eHeld: false,
  };
};

// --- pickups / particles / floating text (shared game-state helpers) ---
EW.spawnPickup = function (S, x, y, kind) {
  const a = EW.rng() * Math.PI * 2, sp = EW.rand(40, 110);
  S.pickups.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, kind: kind, t: 0 });
};
EW.burst = function (S, x, y, n, color, kind) {
  for (let i = 0; i < n; i++) {
    const a = EW.rng() * Math.PI * 2, sp = EW.rand(30, 130);
    S.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: EW.rand(0.3, 0.7), maxLife: 0.7, color: color, kind: kind || 'chip', s: EW.rand(2, 4.5) });
  }
};
EW.addFloat = function (S, x, y, txt, color) {
  S.floats.push({ x: x, y: y, txt: txt, color: color, life: 1.1 });
};

// --- resource interaction ---
EW.nearestResource = function (S, x, y) {
  const R = EW.CFG.INTERACT_R;
  let best = null, bd = R;
  function scan(list, kind) {
    for (const it of list) {
      if (it.hits <= 0) continue;
      const d = EW.dist(x, y, it.x, it.y);
      if (d < bd) { bd = d; best = { item: it, kind: kind }; }
    }
  }
  scan(S.world.trees, 'wood'); scan(S.world.bushes, 'berry'); scan(S.world.rocks, 'stone');
  return best;
};
EW.hitResource = function (S, res) {
  const it = res.item;
  it.hits--; it.shake = 1;
  EW.burst(S, it.x, it.y - 20, 6, res.kind === 'wood' ? '#c98f4e' : (res.kind === 'berry' ? '#d94f6a' : '#9aa0a8'), 'chip');
  EW.audio.thunk();
  if (it.hits <= 0) {
    for (let i = 0; i < 3; i++) EW.spawnPickup(S, it.x, it.y, res.kind);
    EW.addFloat(S, it.x, it.y - 34, res.kind === 'wood' ? '+3 wood' : (res.kind === 'berry' ? '+3 berries' : '+3 stone'), '#ffe9a8');
  }
};

EW.playerUpdate = function (p, dt, S) {
  const C = EW.CFG, inp = EW.input;
  const mv = inp.moveVec();
  p.running = (inp.down('ShiftLeft') || inp.down('ShiftRight')) && (mv.x !== 0 || mv.y !== 0);
  const sp = C.PLAYER_SPEED * (p.running ? C.RUN_MULT : 1);
  p.moving = (mv.x !== 0 || mv.y !== 0);
  if (p.moving) {
    p.x += mv.x * sp * dt; p.y += mv.y * sp * dt;
    p.face = Math.atan2(mv.y, mv.x);
  }
  p.x = EW.clamp(p.x, 40, C.WORLD_W - 40);
  p.y = EW.clamp(p.y, 40, C.WORLD_H - 40);

  // drains: hunger always, faster when running; warmth at night unless near heat
  const phase = EW.phaseOf(S.dayTime);
  const night = phase === 'night' || phase === 'dusk';
  p.hunger -= C.HUNGER_DRAIN * (p.running ? C.HUNGER_RUN_MULT : 1) * dt;
  let nearHeat = p.inv.torch > 0;
  for (const b of S.buildings) {
    if (b.type === 'campfire' && EW.dist(p.x, p.y, b.x, b.y) < C.WARM_RADIUS_FIRE) nearHeat = true;
  }
  if (nearHeat) p.warm = Math.min(100, p.warm + 6 * dt);
  else p.warm -= (night ? C.WARM_DRAIN_NIGHT : C.WARM_DRAIN_DAY) * dt;
  if (p.hunger <= 0) { p.hunger = 0; p.hp -= C.HUNGER_EMPTY_HP_DRAIN * dt; }
  if (p.warm <= 0) { p.warm = 0; p.hp -= C.WARM_EMPTY_HP_DRAIN * dt; }
  p.hp = EW.clamp(p.hp, 0, C.MAX_HP);
  p.shiver = p.warm < 30 ? (30 - p.warm) / 30 : 0;

  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.drinkCd = Math.max(0, p.drinkCd - dt);

  // chopping / gathering with E (hold)
  const tgt = EW.nearestResource(S, p.x, p.y);
  p.chopTarget = tgt;
  if (tgt && inp.down('KeyE')) {
    p.chopProg += dt;
    if (p.chopProg >= C.CHOP_SWING) { p.chopProg = 0; EW.hitResource(S, tgt); }
  } else p.chopProg = 0;

  // drink at the stream with E
  const st = S.world.stream;
  if (!tgt && p.x > st.x0 - 20 && p.x < st.x1 + 20 && p.y > st.y0 && p.y < st.y1 && inp.down('KeyE') && p.drinkCd <= 0) {
    p.drinkCd = 2; p.hunger = Math.min(100, p.hunger + 8);
    EW.addFloat(S, p.x, p.y - 30, '+8', '#9fd8ff');
    EW.audio.tick();
  }

  // eat a berry with F (edge)
  const fDown = inp.down('KeyF');
  if (fDown && !p._fHeld) {
    if (p.inv.berry > 0) {
      p.inv.berry--; p.hunger = Math.min(100, p.hunger + 14); p.hp = Math.min(100, p.hp + 4);
      EW.addFloat(S, p.x, p.y - 30, '+14', '#ff9db1');
      EW.audio.munch();
    }
  }
  p._fHeld = fDown;

  // axe swing: Space or left click (when not placing a building)
  // when the build menu is open the click must reach buildingUpdate, so do not consume it here
  const click = EW.building.mode ? false : inp.takeClick();
  const wantSwing = inp.down('Space') || (click && !EW.building.mode);
  if (wantSwing && p.swingCd <= 0) {
    p.swingCd = C.AXE_CD; p.swingT = 0.22;
    // aim at mouse when clicked, else facing
    let ang = p.face;
    if (click) ang = Math.atan2(inp.mouse.wy - p.y, inp.mouse.wx - p.x);
    const hit = EW.wolvesAxeHit(S, p.x, p.y, ang);
    if (hit) { S.hitStop = 0.09; S.shake = 3; EW.audio.thud(); }
  }

  // pickups magnet + collect
  for (const pk of S.pickups) {
    pk.t += dt;
    const d = EW.dist(pk.x, pk.y, p.x, p.y);
    if (d < 110) {
      const a = Math.atan2(p.y - pk.y, p.x - pk.x);
      pk.vx += Math.cos(a) * 500 * dt; pk.vy += Math.sin(a) * 500 * dt;
    }
    pk.x += pk.vx * dt; pk.y += pk.vy * dt;
    pk.vx *= 0.92; pk.vy *= 0.92;
    if (d < 26) {
      pk.dead = true;
      p.inv[pk.kind] = (p.inv[pk.kind] || 0) + 1;
      S.stats.gathered++;
      EW.audio.tick();
      EW.addFloat(S, p.x, p.y - 26, '+1 ' + pk.kind, '#ffe9a8');
    }
  }
  S.pickups = S.pickups.filter(function (pk) { return !pk.dead; });
};
