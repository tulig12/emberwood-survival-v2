// Emberwood v2 — deterministic screenshot staging (?shot=cover|day|night|dawn) + debug hooks for playtests.
window.EW = window.EW || {};

EW.applyShot = function (S, name) {
  const C = EW.CFG, W = S.world, p = S.player;
  S.shotMode = true;
  S.mode = 'play';
  S.stats.drivenOff = 0;
  S.buildings = []; S.wolves = []; S.pickups = []; S.floats = []; S.particles = [];
  if (name === 'cover') {
    S.day = 2; S.dayTime = 0.62 * C.DAY_LEN;
    p.x = 1010; p.y = 920; p.face = 0;
    p.hp = 82; p.hunger = 64; p.warm = 71;
    p.inv = { wood: 6, stone: 4, berry: 5, flint: 2, torch: 1 };
    S.buildings.push({ type: 'campfire', x: 1072, y: 946, hp: 0 });
    S.buildings.push({ type: 'wall', x: 960, y: 800, hp: 3 });
    S.buildings.push({ type: 'wall', x: 1024, y: 790, hp: 3 });
    S.buildings.push({ type: 'wall', x: 1088, y: 800, hp: 2 });
    S.wolves.push({ x: 760, y: 700, hp: 2, state: 'circle', t: 3, atkCd: 0, pushT: 0, seed: 1 });
    S.wolves.push({ x: 1240, y: 660, hp: 2, state: 'circle', t: 3, atkCd: 0, pushT: 0, seed: 4 });
    S.pickups.push({ x: 980, y: 950, vx: 0, vy: 0, kind: 'wood', t: 0 });
    S.stats.drivenOff = 3;
  } else if (name === 'day') {
    S.day = 2; S.dayTime = 0.25 * C.DAY_LEN;
    // stand next to a real pine
    let tree = W.trees[0];
    for (const t of W.trees) if (EW.dist(t.x, t.y, 950, 700) < EW.dist(tree.x, tree.y, 950, 700)) tree = t;
    p.x = tree.x + 44; p.y = tree.y + 10; p.face = Math.PI;
    p.hp = 96; p.hunger = 78; p.warm = 88;
    p.inv = { wood: 2, stone: 1, berry: 3, flint: 0, torch: 0 };
    p.chopTarget = { item: tree, kind: 'wood' };
    p.chopProg = 0.3;
    tree.shake = 1;
    EW.burst(S, tree.x, tree.y - 20, 8, '#c98f4e', 'chip');
    S.pickups.push({ x: tree.x + 60, y: tree.y + 30, vx: 0, vy: 0, kind: 'wood', t: 0 });
    S.wolves.push({ x: 420, y: 480, hp: 2, state: 'lurk', t: 4, atkCd: 0, pushT: 0, seed: 2 });
    S.stats.drivenOff = 1;
  } else if (name === 'night') {
    S.day = 3; S.dayTime = 0.82 * C.DAY_LEN;
    p.x = 1060; p.y = 900; p.face = Math.PI / 2;
    p.hp = 60; p.hunger = 52; p.warm = 34;
    p.inv = { wood: 4, stone: 2, berry: 2, flint: 1, torch: 1 };
    p.swingT = 0.12; p.swingCd = 0.3;
    S.buildings.push({ type: 'campfire', x: 1072, y: 946, hp: 0 });
    S.buildings.push({ type: 'wall', x: 980, y: 830, hp: 3 });
    S.buildings.push({ type: 'wall', x: 1044, y: 820, hp: 3 });
    S.buildings.push({ type: 'wall', x: 1108, y: 830, hp: 2 });
    S.wolves.push({ x: 980, y: 1010, hp: 2, state: 'rush', t: 0, atkCd: 0, pushT: 0, seed: 1 });
    S.wolves.push({ x: 1060, y: 1030, hp: 1, state: 'rush', t: 0, atkCd: 0, pushT: 0, seed: 3 });
    S.wolves.push({ x: 1140, y: 1010, hp: 2, state: 'rush', t: 0, atkCd: 0, pushT: 0, seed: 5 });
    EW.addFloat(S, 1060, 990, '-1', '#ffd76a');
    S.stats.drivenOff = 6;
  } else if (name === 'dawn') {
    S.day = 6; S.dayTime = 0.97 * C.DAY_LEN;
    p.x = 1080; p.y = 920; p.face = -Math.PI / 2;
    p.hp = 74; p.hunger = 58; p.warm = 80;
    p.inv = { wood: 3, stone: 2, berry: 4, flint: 1, torch: 1 };
    S.buildings.push({ type: 'campfire', x: 1072, y: 946, hp: 0 });
    S.buildings.push({ type: 'wall', x: 980, y: 830, hp: 3 });
    S.buildings.push({ type: 'shelter', x: 1220, y: 880, hp: 0 });
    S.stats.drivenOff = 14;
    S.stats.built = 3;
    S.mode = 'win';
  }
  EW.updateCamera(S);
};

// debug hooks for scripted playtests (also used by the shots page)
EW.installDebug = function (S) {
  window.__EW = {
    state: function () {
      return {
        mode: S.mode, day: S.day, dayTime: +S.dayTime.toFixed(2),
        hp: +S.player.hp.toFixed(1), hunger: +S.player.hunger.toFixed(1), warm: +S.player.warm.toFixed(1),
        inv: S.player.inv, pos: [Math.round(S.player.x), Math.round(S.player.y)],
        wolves: S.wolves.length, buildings: S.buildings.length,
        drivenOff: S.stats.drivenOff, gathered: S.stats.gathered, built: S.stats.built,
      };
    },
    grant: function () { S.player.inv = { wood: 20, stone: 20, berry: 10, flint: 5, torch: 1 }; },
    setTime: function (t) { S.dayTime = t; },
    spawn: function (n) { EW.spawnNightWolves(S, n); },
    start: function () { S.mode = 'play'; },
    shot: function (name) { EW.applyShot(S, name); },
  };
};
