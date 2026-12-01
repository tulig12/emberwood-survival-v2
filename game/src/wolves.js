// Emberwood v2 — the threat: grey wolves. State machine: lurk -> circle -> rush -> attack, flee / limp.
window.EW = window.EW || {};

EW.spawnNightWolves = function (S, n) {
  const cx = S.world.cabin.x, cy = S.world.cabin.y;
  for (let i = 0; i < n; i++) {
    const a = EW.rng() * Math.PI * 2;
    const r = 700 + EW.rng() * 120;
    S.wolves.push({
      x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
      hp: EW.CFG.WOLF_HP, state: 'lurk', t: EW.rand(2, 5),
      atkCd: 0, pushT: 0, seed: EW.rng() * 10,
    });
  }
};

EW.wolfFlee = function (S, w, fromWall) {
  if (w.state === 'flee' || w.state === 'limp') return;
  w.state = fromWall ? 'limp' : 'flee';
  S.stats.drivenOff++;
  EW.audio.yelp();
  EW.addFloat(S, w.x, w.y - 28, 'Driven off!', '#ffd76a');
};

// does the segment (x-32..x+32 at y) block the wolf's next step?
EW.wallBlock = function (S, w, nx, ny) {
  for (const b of S.buildings) {
    if (b.type !== 'wall') continue;
    if (Math.abs(ny - b.y) < 26 && nx > b.x - 46 && nx < b.x + 46) return b;
  }
  return null;
};

EW.wolvesAxeHit = function (S, x, y, angle) {
  const C = EW.CFG;
  let hit = false;
  for (const w of S.wolves) {
    if (w.state === 'flee' || w.state === 'limp') continue;
    const d = EW.dist(x, y, w.x, w.y);
    if (d < C.AXE_RANGE) {
      const a = Math.atan2(w.y - y, w.x - x);
      let diff = Math.abs(a - angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < C.AXE_ARC / 2) {
        w.hp -= C.AXE_DAMAGE;
        hit = true;
        const ka = Math.atan2(w.y - y, w.x - x);
        w.x += Math.cos(ka) * 46; w.y += Math.sin(ka) * 46;
        EW.burst(S, w.x, w.y - 10, 8, '#ffd76a', 'spark');
        EW.addFloat(S, w.x, w.y - 26, '-1', '#ffd76a');
        if (w.hp <= 0) EW.wolfFlee(S, w, false);
      }
    }
  }
  return hit;
};

EW.wolvesUpdate = function (S, dt) {
  const C = EW.CFG, p = S.player;
  const fire = S.buildings.find(function (b) { return b.type === 'campfire'; });
  for (const w of S.wolves) {
    w.t -= dt;
    w.atkCd = Math.max(0, w.atkCd - dt);
    const dP = EW.dist(w.x, w.y, p.x, p.y);
    if (w.state === 'lurk') {
      if (w.t <= 0) { w.state = 'circle'; w.t = EW.rand(2, 5); }
    } else if (w.state === 'circle') {
      const a = Math.atan2(w.y - p.y, w.x - p.x) + dt * 0.35;
      const r = 300 + Math.sin(w.seed + S.time * 0.5) * 40;
      const tx = p.x + Math.cos(a) * r, ty = p.y + Math.sin(a) * r;
      w.x += (tx - w.x) * Math.min(1, dt * 1.2);
      w.y += (ty - w.y) * Math.min(1, dt * 1.2);
      if (w.t <= 0 && S.rushReady <= 0) { w.state = 'rush'; S.rushReady = 1.5; }
    } else if (w.state === 'rush') {
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      const nx = w.x + Math.cos(a) * C.WOLF_RUSH_SPEED * dt;
      const ny = w.y + Math.sin(a) * C.WOLF_RUSH_SPEED * dt;
      if (fire && EW.dist(nx, ny, fire.x, fire.y) < C.FIRE_SCARE_R) {
        w.state = 'circle'; w.t = EW.rand(2, 4);
      } else {
        const wall = EW.wallBlock(S, w, nx, ny);
        if (!wall) { w.x = nx; w.y = ny; w.pushT = 0; }
        else {
          w.pushT += dt;
          if (w.pushT > 1.2) {
            w.hp -= 1;
            EW.burst(S, w.x, w.y - 10, 6, '#ffd76a', 'spark');
            EW.wolfFlee(S, w, true);
          }
        }
        if (dP < C.WOLF_BITE_RANGE && w.atkCd <= 0) {
          w.atkCd = C.WOLF_ATTACK_CD;
          p.hp -= C.WOLF_DAMAGE;
          S.shake = 6;
          EW.audio.growl();
          EW.addFloat(S, p.x, p.y - 30, '-' + C.WOLF_DAMAGE, '#ff6b5e');
          w.state = 'circle'; w.t = EW.rand(1.5, 3);
        }
      }
    } else if (w.state === 'flee' || w.state === 'limp') {
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      const sp = w.state === 'limp' ? 55 : 190;
      w.x += Math.cos(a) * sp * dt;
      w.y += Math.sin(a) * sp * dt;
    }
    w.x = EW.clamp(w.x, 30, C.WORLD_W - 30);
    w.y = EW.clamp(w.y, 30, C.WORLD_H - 30);
  }
  const cx = S.world.cabin.x, cy = S.world.cabin.y;
  S.wolves = S.wolves.filter(function (w) {
    return (w.state === 'flee' || w.state === 'limp') ? EW.dist(w.x, w.y, cx, cy) < 1100 : EW.dist(w.x, w.y, cx, cy) < 1000;
  });
  S.rushReady = Math.max(0, (S.rushReady || 0) - dt);
};
