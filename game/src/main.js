// Emberwood v2 — fixed-timestep (60 Hz) loop, mode machine (title -> play -> win/lose), wiring.
window.EW = window.EW || {};

EW.newGame = function (seed) {
  EW.rng = EW.makeRng(seed || 20261201);
  const S = {
    mode: 'title', day: 1, dayTime: 8, time: 0,
    world: EW.newWorld(seed || 20261201),
    player: EW.newPlayer(1100, 960),
    wolves: [], buildings: [], pickups: [], particles: [], floats: [],
    stats: { drivenOff: 0, gathered: 0, built: 0 },
    cam: { x: 460, y: 600 },
    shake: 0, hitStop: 0, toast: '', toastT: 0, rushReady: 0,
    sleeping: false, sleepT: 0, sleptApplied: false, nearShelter: false,
    nightSpawned: false, dawnDone: false, _bHeld: false, _pHeld: false, _mHeld: false,
    _phase: 'day', paused: false, help: false, shotMode: false,
  };
  return S;
};

EW.updateCamera = function (S) {
  const C = EW.CFG, p = S.player;
  const leanX = Math.cos(p.face) * 70, leanY = Math.sin(p.face) * 50;
  S.cam.x = EW.clamp(p.x - 640 + leanX, 0, C.WORLD_W - C.VIEW_W);
  S.cam.y = EW.clamp(p.y - 360 + leanY, 0, C.WORLD_H - C.VIEW_H);
};

EW.update = function (S, dt) {
  S.time += dt;
  const inp = EW.input;
  inp.mouse.wx = S.cam.x + inp.mouse.x;
  inp.mouse.wy = S.cam.y + inp.mouse.y;

  // mute toggle (any mode)
  const mDown = inp.down('KeyM');
  if (mDown && !S._mHeld) EW.audio.muted = !EW.audio.muted;
  S._mHeld = mDown;

  if (S.mode === 'title') {
    // title buttons: NEW DAY (490,420,300,56), HOW TO PLAY (490,492,300,56)
    if (inp.takeClick()) {
      const mx = inp.mouse.x, my = inp.mouse.y;
      if (mx > 490 && mx < 790 && my > 420 && my < 476) { S.mode = 'play'; EW.audio.unlock(); }
      else if (mx > 490 && mx < 790 && my > 492 && my < 548) { S.help = !S.help; }
    }
    if (inp.down('Enter')) { S.mode = 'play'; EW.audio.unlock(); }
    return;
  }
  if (S.mode === 'win' || S.mode === 'lose') {
    if (inp.down('KeyR')) EW.restart();
    return;
  }
  // pause toggle
  const pDown = inp.down('KeyP');
  if (pDown && !S._pHeld) S.paused = !S.paused;
  S._pHeld = pDown;
  if (S.paused) return;

  // sleeping: fade, apply dawn at the midpoint, wake at the end
  if (S.sleeping) {
    S.sleepT -= dt;
    if (!S.sleptApplied && S.sleepT <= 1.2) {
      S.sleptApplied = true;
      S.dayTime = EW.CFG.DAY_LEN * 0.96;
      S.player.hp = Math.min(100, S.player.hp + 40);
      EW.doDawn(S);
    }
    if (S.sleepT <= 0) S.sleeping = false;
    return;
  }

  // hit-stop: freeze the world briefly after an axe hit lands
  if (S.hitStop > 0) { S.hitStop -= dt; return; }

  S.dayTime += dt;
  if (S.dayTime >= EW.CFG.DAY_LEN) S.dayTime -= EW.CFG.DAY_LEN;

  // phase transitions
  const phase = EW.phaseOf(S.dayTime);
  if (phase !== S._phase) {
    if (phase === 'night' && !S.nightSpawned) {
      S.nightSpawned = true;
      const n = EW.CFG.WOLF_COUNT[Math.min(S.day, 5)];
      EW.spawnNightWolves(S, n);
      S.toast = 'Night ' + S.day + ' — the wolves are coming';
      S.toastT = 3;
      EW.audio.growl();
    }
    if (phase === 'dawn' && !S.dawnDone) {
      S.dawnDone = true;
      EW.doDawn(S);
      if (S.mode === 'win') return;
    }
    if (phase !== 'dawn') S.dawnDone = false;
    if (phase !== 'night') S.nightSpawned = false;
    S._phase = phase;
  }

  EW.playerUpdate(S.player, dt, S);
  EW.wolvesUpdate(S, dt);
  EW.buildingUpdate(S, dt);

  // particles
  for (const pt of S.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.kind === 'chip' ? 260 : 60) * dt;
    pt.life -= dt;
  }
  S.particles = S.particles.filter(function (pt) { return pt.life > 0; });
  // weather drift (deterministic, wraps inside the world)
  for (const m of S.world.mist) { m.x += m.vx * dt; if (m.x - m.r > 2200) m.x = -m.r; }
  for (const l of S.world.leaves) {
    l.x += l.vx * dt; l.y += l.vy * dt;
    if (l.y > 1600) { l.y = 0; l.x = EW.rand(0, 2200); }
    if (l.x > 2200) l.x = 0;
  }
  for (const r of S.world.rain) {
    r.y += r.v * dt; r.x -= r.v * 0.12 * dt;
    if (r.y > 1600) { r.y = 0; r.x = EW.rand(0, 2200); }
    if (r.x < 0) r.x = 2200;
  }
  // tree/bush shake decay
  for (const t of S.world.trees) t.shake = Math.max(0, t.shake - dt * 2.5);
  for (const b of S.world.bushes) b.shake = Math.max(0, b.shake - dt * 2.5);
  // floats
  for (const f of S.floats) { f.y -= 22 * dt; f.life -= dt; }
  S.floats = S.floats.filter(function (f) { return f.life > 0; });

  S.toastT = Math.max(0, S.toastT - dt);
  S.shake = Math.max(0, S.shake - dt * 22);
  EW.updateCamera(S);

  // fire crackle now and then when a fire is on screen
  if (S.buildings.some(function (b) { return b.type === 'campfire'; }) && EW.rng() < dt * 2) EW.audio.crackle();

  // death
  if (S.player.hp <= 0) {
    S.mode = 'lose';
    EW.audio.growl();
  }
};

EW.restart = function () {
  EW.game = EW.newGame(20261201);
  EW.installDebug(EW.game);
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (shot) EW.applyShot(EW.game, shot);
};

EW.boot = function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  EW.input.init(canvas);
  EW.game = EW.newGame(20261201);
  EW.installDebug(EW.game);
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (shot) EW.applyShot(EW.game, shot);

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!EW.game.shotMode) {
      acc += dt;
      let steps = 0;
      while (acc >= 1 / 60 && steps < 4) { EW.update(EW.game, 1 / 60); acc -= 1 / 60; steps++; }
      if (steps === 4) acc = 0;
    }
    EW.render(ctx, EW.game);
    if (EW.game.mode === 'title') EW.drawTitle(ctx, EW.game);
    else if (EW.game.mode === 'win') EW.drawEnd(ctx, EW.game, true);
    else if (EW.game.mode === 'lose') EW.drawEnd(ctx, EW.game, false);
    else if (EW.game.paused) EW.drawPaused(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};

EW.drawTitle = function (ctx, S) {
  ctx.fillStyle = 'rgba(6,10,20,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWOOD', 640, 190);
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillStyle = '#e8b98a';
  ctx.fillText('— The Last Hearth —', 640, 232);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#e8e4d8';
  ctx.fillText('High in a pine valley, Wren has come back to keep the last fire alive.', 640, 280);
  ctx.fillText('Gather by day. Build by dusk. Survive the night. Keep the hearth burning for 5 nights.', 640, 306);
  EW.button(ctx, 490, 420, 300, 56, 'NEW DAY');
  EW.button(ctx, 490, 492, 300, 56, 'HOW TO PLAY');
  if (S.help) {
    ctx.fillStyle = 'rgba(10,14,24,0.9)';
    ctx.fillRect(340, 560, 600, 130);
    ctx.strokeStyle = 'rgba(255,233,168,0.4)';
    ctx.strokeRect(340, 560, 600, 130);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = '#e8e4d8';
    ctx.fillText('Move WASD / arrows · Gather E (hold) · Eat berry F · Axe Space / click', 640, 590);
    ctx.fillText('Build B, then 1-4 · Click to place · Sleep in a shelter with E at night', 640, 614);
    ctx.fillText('Chop wood, knock stone, pick berries, drink at the stream.', 640, 638);
    ctx.fillText('Fire scares wolves · Walls block them · Cold bites at night · Hunger bites always.', 640, 662);
  }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(232,228,216,0.7)';
  ctx.fillText('A complete survival game — no network, no libraries, all art drawn in code.', 640, 706);
};

EW.button = function (ctx, x, y, w, h, label) {
  const mx = EW.input.mouse.x, my = EW.input.mouse.y;
  const hot = mx > x && mx < x + w && my > y && my < y + h;
  ctx.fillStyle = hot ? 'rgba(255,233,168,0.85)' : 'rgba(255,233,168,0.2)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10); else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hot ? '#241a10' : '#ffe9a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
};

EW.drawEnd = function (ctx, S, won) {
  ctx.fillStyle = won ? 'rgba(60,40,8,0.55)' : 'rgba(4,8,18,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe9a8' : '#bcd2ff';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'THE HEARTH STILL BURNS' : 'THE FIRE WENT OUT', 640, 300);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#e8e4d8';
  if (won) {
    ctx.fillText('Wren kept the fire alive through 5 nights. The vale is hers.', 640, 350);
    ctx.fillText('Days survived: 5 · Wolves driven off: ' + S.stats.drivenOff + ' · Things built: ' + S.stats.built, 640, 384);
  } else {
    ctx.fillText('Days survived: ' + (S.day - 1) + ' · Wolves driven off: ' + S.stats.drivenOff, 640, 350);
    ctx.fillText('The cold and the dark take the vale back… for now.', 640, 384);
  }
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press R to play again', 640, 440);
};

EW.drawPaused = function (ctx) {
  ctx.fillStyle = 'rgba(6,10,20,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', 640, 360);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press P to continue', 640, 400);
};

window.addEventListener('load', function () { EW.boot(); });
