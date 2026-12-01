// Emberwood v2 — the vale: pines, thicket, outcrop, stream, cabin, day-night cycle, weather.
window.EW = window.EW || {};

EW.newWorld = function (seed) {
  const rng = EW.makeRng(seed);
  const R = function (a, b) { return a + rng() * (b - a); };
  const cabin = { x: 1100, y: 800 };
  const hearth = { x: 1100, y: 884 };
  const stream = { x0: 250, x1: 330, y0: 180, y1: 1420 };
  const trees = [];
  let guard = 0;
  while (trees.length < 26 && guard++ < 400) {
    const x = R(120, 2080), y = R(120, 1480);
    if (EW.dist(x, y, cabin.x, cabin.y) < 240) continue;
    if (x > stream.x0 - 60 && x < stream.x1 + 60) continue;
    if (EW.dist(x, y, 700, 500) < 130) continue;
    if (EW.dist(x, y, 1500, 550) < 130) continue;
    let ok = true;
    for (const t of trees) if (EW.dist(x, y, t.x, t.y) < 90) { ok = false; break; }
    if (ok) trees.push({ x: x, y: y, hits: 3, maxHits: 3, shake: 0, s: R(0.85, 1.25) });
  }
  const bushes = [];
  for (let i = 0; i < 5; i++) bushes.push({ x: 700 + R(-70, 70), y: 500 + R(-55, 55), hits: 3, maxHits: 3, shake: 0 });
  const rocks = [];
  for (let i = 0; i < 5; i++) rocks.push({ x: 1500 + R(-70, 70), y: 550 + R(-55, 55), hits: 3, maxHits: 3, shake: 0 });
  const grass = [];
  for (let i = 0; i < 260; i++) grass.push({ x: R(40, 2160), y: R(40, 1560), s: R(0.6, 1.4), ph: R(0, 6.28) });
  const mist = [];
  for (let i = 0; i < 12; i++) mist.push({ x: R(0, 2200), y: R(0, 1600), r: R(120, 260), vx: R(4, 12), ph: R(0, 6.28) });
  const leaves = [];
  for (let i = 0; i < 34; i++) leaves.push({ x: R(0, 2200), y: R(0, 1600), vx: R(6, 18), vy: R(10, 26), s: R(2, 4.5), ph: R(0, 6.28) });
  const rain = [];
  for (let i = 0; i < 90; i++) rain.push({ x: R(0, 2200), y: R(0, 1600), v: R(500, 700) });
  return { cabin: cabin, hearth: hearth, stream: stream, trees: trees, bushes: bushes, rocks: rocks, flints: [], grass: grass, mist: mist, leaves: leaves, rain: rain };
};

EW.phaseOf = function (dayTime) {
  const t = dayTime / EW.CFG.DAY_LEN;
  if (t < EW.CFG.DAY_END) return 'day';
  if (t < EW.CFG.DUSK_END) return 'dusk';
  if (t < EW.CFG.NIGHT_END) return 'night';
  return 'dawn';
};

EW.lightAt = function (dayTime) {
  const t = dayTime / EW.CFG.DAY_LEN;
  if (t < EW.CFG.DAY_END) return 1;
  if (t < EW.CFG.DUSK_END) return EW.lerp(1, 0.32, (t - EW.CFG.DAY_END) / (EW.CFG.DUSK_END - EW.CFG.DAY_END));
  if (t < EW.CFG.NIGHT_END) return 0.22;
  return EW.lerp(0.22, 1, (t - EW.CFG.NIGHT_END) / (1 - EW.CFG.NIGHT_END));
};

EW.skyColor = function (dayTime) {
  const C = EW.CFG, t = dayTime / C.DAY_LEN;
  function mix(a, b, k) { return [EW.lerp(a[0], b[0], k), EW.lerp(a[1], b[1], k), EW.lerp(a[2], b[2], k)]; }
  if (t < C.DAY_END) return C.SKY_DAY;
  if (t < C.DUSK_END) return mix(C.SKY_DAY, C.SKY_DUSK, (t - C.DAY_END) / (C.DUSK_END - C.DAY_END));
  if (t < C.NIGHT_END) return mix(C.SKY_DUSK, C.SKY_NIGHT, (t - C.DUSK_END) / (C.NIGHT_END - C.DUSK_END));
  return mix(C.SKY_NIGHT, C.SKY_DAWN, (t - C.NIGHT_END) / (1 - C.NIGHT_END));
};
