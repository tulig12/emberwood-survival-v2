// Emberwood v2 — seeded RNG (mulberry32). No Math.random anywhere in game logic,
// so demo play, particles and screenshots are reproducible.
window.EW = window.EW || {};
EW.makeRng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
EW.rng = EW.makeRng(20261201);
EW.rand = function (a, b) { return a + EW.rng() * (b - a); };
EW.randInt = function (a, b) { return Math.floor(EW.rand(a, b + 1)); };
EW.pick = function (arr) { return arr[Math.floor(EW.rng() * arr.length)]; };
EW.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
EW.lerp = function (a, b, t) { return a + (b - a) * t; };
EW.dist = function (x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); };
EW.angTo = function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); };
