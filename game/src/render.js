// Emberwood v2 — drawing the vale: sky and light by time of day, creatures, HUD in the same art.
window.EW = window.EW || {};

EW.render = function (ctx, S) {
  const C = EW.CFG, W = S.world, p = S.player;
  const cam = S.cam;
  const light = EW.lightAt(S.dayTime);
  const phase = EW.phaseOf(S.dayTime);
  const shx = S.shake > 0 ? Math.sin(S.time * 91.7) * S.shake : 0;
  const shy = S.shake > 0 ? Math.cos(S.time * 113.3) * S.shake : 0;

  ctx.save();
  ctx.translate(-cam.x + shx, -cam.y + shy);

  // --- ground ---
  const gc = [EW.lerp(96, 34, 1 - light), EW.lerp(148, 52, 1 - light), EW.lerp(82, 42, 1 - light)];
  ctx.fillStyle = 'rgb(' + (gc[0] | 0) + ',' + (gc[1] | 0) + ',' + (gc[2] | 0) + ')';
  ctx.fillRect(cam.x - 20, cam.y - 20, C.VIEW_W + 40, C.VIEW_H + 40);
  // grass tufts
  ctx.strokeStyle = 'rgba(60,110,55,0.5)';
  ctx.lineWidth = 1.5;
  for (const g of W.grass) {
    if (g.x < cam.x - 20 || g.x > cam.x + C.VIEW_W + 20 || g.y < cam.y - 20 || g.y > cam.y + C.VIEW_H + 20) continue;
    const sway = Math.sin(S.time * 1.3 + g.ph) * 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + sway, g.y - 7 * g.s);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 4 + sway, g.y - 5 * g.s);
    ctx.stroke();
  }
  // stream
  ctx.fillStyle = 'rgb(52,110,150)';
  ctx.fillRect(W.stream.x0, W.stream.y0, W.stream.x1 - W.stream.x0, W.stream.y1 - W.stream.y0);
  ctx.strokeStyle = 'rgba(190,225,245,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const yy = W.stream.y0 + ((S.time * 24 + i * 210) % (W.stream.y1 - W.stream.y0));
    ctx.beginPath();
    ctx.moveTo(W.stream.x0 + 12 + (i % 2) * 40, yy);
    ctx.lineTo(W.stream.x0 + 30 + (i % 2) * 40, yy + 26);
    ctx.stroke();
  }

  // --- y-sorted drawables ---
  const draws = [];
  for (const t of W.trees) draws.push({ y: t.y, f: function () { EW.drawTree(ctx, t, S); } });
  for (const b of W.bushes) draws.push({ y: b.y, f: function () { EW.drawBush(ctx, b, S); } });
  for (const r of W.rocks) draws.push({ y: r.y, f: function () { EW.drawRock(ctx, r); } });
  for (const fl of W.flints) if (!fl.taken) draws.push({ y: fl.y, f: function () { EW.drawFlint(ctx, fl); } });
  for (const b of S.buildings) draws.push({ y: b.y, f: function () { EW.drawBuilding(ctx, b, S); } });
  draws.push({ y: W.cabin.y + 30, f: function () { EW.drawCabin(ctx, W, S); } });
  draws.push({ y: W.hearth.y, f: function () { EW.drawHearth(ctx, W, S); } });
  for (const pk of S.pickups) draws.push({ y: pk.y, f: function () { EW.drawPickup(ctx, pk); } });
  for (const w of S.wolves) draws.push({ y: w.y, f: function () { EW.drawWolf(ctx, w, S); } });
  draws.push({ y: p.y, f: function () { EW.drawPlayer(ctx, p, S); } });
  draws.sort(function (a, b) { return a.y - b.y; });
  for (const d of draws) d.f();

  // build ghost preview
  if (EW.building.mode) {
    const g = EW.building.ghost;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g.ok ? '#7ddc7d' : '#e05a4e';
    ctx.fillRect(g.x - 32, g.y - 10, 64, 20);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g.ok ? '#7ddc7d' : '#e05a4e';
    ctx.lineWidth = 2;
    ctx.strokeRect(g.x - 32, g.y - 10, 64, 20);
  }

  // particles
  for (const pt of S.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'dust') { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.s * 2, 0, 6.29); ctx.fill(); }
    else if (pt.kind === 'spark') { ctx.fillRect(pt.x - pt.s / 2, pt.y - pt.s / 2, pt.s, pt.s); }
    else { ctx.fillRect(pt.x - pt.s / 2, pt.y - pt.s / 2, pt.s, pt.s * 0.7); }
  }
  ctx.globalAlpha = 1;
  // floating texts
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of S.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.txt, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // mist (world space, soft)
  ctx.fillStyle = 'rgba(210,220,230,0.10)';
  for (const m of W.mist) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, 6.29);
    ctx.fill();
  }
  // leaves (day/dusk) and rain (night 3+)
  if (phase === 'day' || phase === 'dusk') {
    ctx.fillStyle = 'rgba(190,150,60,0.75)';
    for (const l of W.leaves) {
      if (l.x < cam.x - 10 || l.x > cam.x + C.VIEW_W + 10 || l.y < cam.y - 10 || l.y > cam.y + C.VIEW_H + 10) continue;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(Math.sin(S.time + l.ph) * 0.8);
      ctx.fillRect(-l.s / 2, -l.s / 4, l.s, l.s / 2);
      ctx.restore();
    }
  }
  if (phase === 'night' && S.day >= 3) {
    ctx.strokeStyle = 'rgba(170,200,235,0.35)';
    ctx.lineWidth = 1;
    for (const r of W.rain) {
      if (r.x < cam.x - 10 || r.x > cam.x + C.VIEW_W + 10 || r.y < cam.y - 10 || r.y > cam.y + C.VIEW_H + 10) continue;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + 16);
      ctx.stroke();
    }
  }

  ctx.restore();

  // --- lighting (screen space) ---
  const dark = (1 - light) * 0.72;
  if (dark > 0.02) {
    ctx.fillStyle = 'rgba(8,12,30,' + dark.toFixed(3) + ')';
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    ctx.globalCompositeOperation = 'lighter';
    EW.glow(ctx, S, W.hearth.x - cam.x, W.hearth.y - cam.y, 190 + Math.sin(S.time * 7) * 14, 0.20);
    for (const b of S.buildings) {
      if (b.type === 'campfire') EW.glow(ctx, S, b.x - cam.x, b.y - cam.y, 230 + Math.sin(S.time * 6 + b.x) * 16, 0.30);
    }
    if (p.inv.torch > 0) EW.glow(ctx, S, p.x - cam.x, p.y - cam.y, 150, 0.16);
    EW.glow(ctx, S, p.x - cam.x, p.y - cam.y, 70, 0.08);
    ctx.globalCompositeOperation = 'source-over';
  }
  // cold vignette as warmth falls
  const cold = (phase === 'night' ? 0.25 : 0.08) + (1 - p.warm / 100) * 0.4;
  const vg = ctx.createRadialGradient(640, 360, 260, 640, 360, 720);
  vg.addColorStop(0, 'rgba(40,80,140,0)');
  vg.addColorStop(1, 'rgba(40,80,140,' + cold.toFixed(3) + ')');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);

  EW.drawHUD(ctx, S);
};

EW.glow = function (ctx, S, x, y, r, a) {
  const g = ctx.createRadialGradient(x, y, 8, x, y, r);
  g.addColorStop(0, 'rgba(255,190,90,' + a + ')');
  g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

EW.drawTree = function (ctx, t, S) {
  const sh = t.shake > 0 ? Math.sin(S.time * 40) * t.shake * 3 : 0;
  ctx.save();
  ctx.translate(t.x + sh, t.y);
  if (t.hits <= 0) {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(-9, -8, 18, 10);
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.ellipse(0, -8, 9, 4, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    return;
  }
  const s = t.s;
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(-4 * s, -14 * s, 8 * s, 16 * s);
  ctx.fillStyle = '#2c5a34';
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 9) * s, y0 = -12 * s - i * 16 * s;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y0);
    ctx.lineTo(0, y0 - 22 * s);
    ctx.lineTo(w / 2, y0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,190,110,0.5)';
  ctx.beginPath();
  ctx.moveTo(-12 * s, -20 * s); ctx.lineTo(0, -44 * s); ctx.lineTo(12 * s, -20 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
};

EW.drawBush = function (ctx, b, S) {
  const sh = b.shake > 0 ? Math.sin(S.time * 40) * b.shake * 2 : 0;
  ctx.save();
  ctx.translate(b.x + sh, b.y);
  ctx.fillStyle = '#2e6b34';
  ctx.beginPath(); ctx.arc(-10, -4, 12, 0, 6.29); ctx.arc(8, -6, 13, 0, 6.29); ctx.arc(0, -12, 12, 0, 6.29); ctx.fill();
  if (b.hits > 0) {
    ctx.fillStyle = '#d94f6a';
    for (let i = 0; i < b.hits * 2; i++) {
      const a = i * 2.4;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 11, -8 + Math.sin(a) * 7, 3, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
};

EW.drawRock = function (ctx, r) {
  ctx.fillStyle = '#8b9096';
  ctx.beginPath();
  ctx.moveTo(r.x - 20, r.y + 6); ctx.lineTo(r.x - 12, r.y - 14); ctx.lineTo(r.x + 8, r.y - 16);
  ctx.lineTo(r.x + 20, r.y + 4); ctx.lineTo(r.x + 6, r.y + 10); ctx.lineTo(r.x - 10, r.y + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9adb2';
  ctx.beginPath();
  ctx.moveTo(r.x - 12, r.y - 14); ctx.lineTo(r.x + 8, r.y - 16); ctx.lineTo(r.x + 2, r.y - 4); ctx.lineTo(r.x - 10, r.y - 2);
  ctx.closePath(); ctx.fill();
};

EW.drawFlint = function (ctx, fl) {
  ctx.fillStyle = '#3a3f46';
  ctx.beginPath();
  ctx.moveTo(fl.x - 7, fl.y + 4); ctx.lineTo(fl.x - 2, fl.y - 6); ctx.lineTo(fl.x + 7, fl.y - 2); ctx.lineTo(fl.x + 3, fl.y + 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(fl.x - 3, fl.y - 4, 3, 2);
};

EW.drawCabin = function (ctx, W, S) {
  const x = W.cabin.x, y = W.cabin.y;
  const night = EW.phaseOf(S.dayTime) === 'night';
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 70, y - 46, 140, 78);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - 70, y - 28 + i * 18); ctx.lineTo(x + 70, y - 28 + i * 18); ctx.stroke();
  }
  ctx.fillStyle = '#33241a';
  ctx.beginPath();
  ctx.moveTo(x - 82, y - 44); ctx.lineTo(x, y - 96); ctx.lineTo(x + 82, y - 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 14, y + 2, 28, 30);
  ctx.fillStyle = night ? '#ffd76a' : '#2c3e50';
  ctx.fillRect(x - 52, y - 30, 22, 20);
  ctx.fillRect(x + 30, y - 30, 22, 20);
  ctx.strokeStyle = '#33241a';
  ctx.strokeRect(x - 52, y - 30, 22, 20);
  ctx.strokeRect(x + 30, y - 30, 22, 20);
  // chimney smoke (deterministic puffs)
  ctx.fillStyle = 'rgba(220,220,220,0.35)';
  for (let i = 0; i < 3; i++) {
    const yy = y - 100 - ((S.time * 18 + i * 42) % 120);
    const xx = x + 48 + Math.sin(S.time + i * 2) * 8;
    ctx.beginPath(); ctx.arc(xx, yy, 6 + i * 2, 0, 6.29); ctx.fill();
  }
};

EW.drawHearth = function (ctx, W, S) {
  const x = W.hearth.x, y = W.hearth.y;
  ctx.fillStyle = '#7d838a';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 8, 6, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#3a3f46';
  ctx.beginPath(); ctx.ellipse(x, y, 16, 7, 0, 0, 6.29); ctx.fill();
  EW.drawFlame(ctx, x, y - 8, 1, S);
};

EW.drawFlame = function (ctx, x, y, s, S) {
  const wob = Math.sin(S.time * 9 + x) * 2;
  ctx.fillStyle = '#e86a1e';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s + wob, y);
  ctx.quadraticCurveTo(x - 6 * s, y - 22 * s, x + wob, y - 30 * s);
  ctx.quadraticCurveTo(x + 6 * s, y - 22 * s, x + 9 * s + wob, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, y);
  ctx.quadraticCurveTo(x - 3 * s, y - 12 * s, x, y - 18 * s);
  ctx.quadraticCurveTo(x + 3 * s, y - 12 * s, x + 5 * s, y);
  ctx.closePath(); ctx.fill();
};

EW.drawBuilding = function (ctx, b, S) {
  if (b.type === 'campfire') {
    ctx.fillStyle = '#7d838a';
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.283;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 18, b.y + Math.sin(a) * 7, 5, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#3a3f46';
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 14, 6, 0, 0, 6.29); ctx.fill();
    EW.drawFlame(ctx, b.x, b.y - 6, 0.9, S);
  } else if (b.type === 'wall') {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(b.x - 32, b.y - 4, 64, 8);
    ctx.fillStyle = '#8a6238';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(b.x + i * 13 - 5, b.y - 4);
      ctx.lineTo(b.x + i * 13, b.y - 26);
      ctx.lineTo(b.x + i * 13 + 5, b.y - 4);
      ctx.closePath(); ctx.fill();
    }
    if (b.hp < 3) {
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.moveTo(b.x - 20, b.y - 20); ctx.lineTo(b.x - 6, b.y - 8); ctx.stroke();
    }
  } else if (b.type === 'shelter') {
    ctx.fillStyle = '#5d3d22';
    ctx.beginPath();
    ctx.moveTo(b.x - 44, b.y + 10); ctx.lineTo(b.x, b.y - 44); ctx.lineTo(b.x + 44, b.y + 10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(b.x + i * 16, b.y - 34 + Math.abs(i) * 8); ctx.lineTo(b.x + i * 16, b.y + 8); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 30, 6, 0, 0, 6.29); ctx.fill();
  }
};

EW.drawPickup = function (ctx, pk) {
  if (pk.kind === 'wood') {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(pk.x - 9, pk.y - 4, 18, 8);
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.arc(pk.x + 9, pk.y, 4, 0, 6.29); ctx.fill();
  } else if (pk.kind === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath(); ctx.arc(pk.x, pk.y, 6, 0, 6.29); ctx.fill();
  } else if (pk.kind === 'berry') {
    ctx.fillStyle = '#d94f6a';
    ctx.beginPath(); ctx.arc(pk.x - 4, pk.y, 4, 0, 6.29); ctx.arc(pk.x + 4, pk.y - 2, 4, 0, 6.29); ctx.arc(pk.x, pk.y + 3, 4, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#3a3f46';
    ctx.beginPath(); ctx.moveTo(pk.x - 6, pk.y + 3); ctx.lineTo(pk.x, pk.y - 5); ctx.lineTo(pk.x + 6, pk.y + 3); ctx.closePath(); ctx.fill();
  }
};

EW.drawWolf = function (ctx, w, S) {
  const night = EW.phaseOf(S.dayTime) === 'night' || EW.phaseOf(S.dayTime) === 'dusk';
  const moving = w.state === 'rush' || w.state === 'flee' || w.state === 'limp';
  const bob = moving ? Math.sin(S.time * 10 + w.seed) * 2 : 0;
  const ang = Math.atan2(S.player.y - w.y, S.player.x - w.x);
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  if (w.state === 'limp') ctx.rotate(0.2);
  // tail
  ctx.strokeStyle = '#5a6068';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-26, -10 - bob); ctx.stroke();
  // body
  ctx.fillStyle = '#6a7078';
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, 6.29); ctx.fill();
  // head
  ctx.beginPath(); ctx.arc(18, -4, 9, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(12, -11); ctx.lineTo(15, -19); ctx.lineTo(19, -11); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -11); ctx.lineTo(24, -19); ctx.lineTo(27, -11); ctx.closePath(); ctx.fill();
  // legs
  ctx.strokeStyle = '#54595f';
  ctx.lineWidth = 3;
  const lp = moving ? Math.sin(S.time * 14 + w.seed) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-10, 8); ctx.lineTo(-10 + lp, 16);
  ctx.moveTo(10, 8); ctx.lineTo(10 - lp, 16);
  ctx.stroke();
  // eyes — glinting pale, always visible in the dark
  ctx.fillStyle = night ? '#ffe9a8' : '#e8e4d8';
  ctx.beginPath(); ctx.arc(21, -6, 2.2, 0, 6.29); ctx.arc(24, -5, 2.2, 0, 6.29); ctx.fill();
  ctx.restore();
  // state label for lurk: faint eyes only handled by body draw; nothing extra
};

EW.drawPlayer = function (ctx, p, S) {
  const swing = p.swingT > 0 ? (0.22 - p.swingT) / 0.22 : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 12, 13, 5, 0, 0, 6.29); ctx.fill();
  const bob = p.moving ? Math.sin(S.time * 12) * 1.5 : 0;
  ctx.translate(0, bob);
  // cloak
  ctx.fillStyle = '#2e6b62';
  ctx.beginPath();
  ctx.moveTo(-10, 12); ctx.lineTo(-7, -8); ctx.lineTo(7, -8); ctx.lineTo(10, 12);
  ctx.closePath(); ctx.fill();
  // head + hair
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -14, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(0, -16, 8, Math.PI, 0); ctx.fill();
  // red scarf — the moving accent
  ctx.fillStyle = '#c93a3a';
  ctx.fillRect(-8, -8, 16, 5);
  const flutter = Math.sin(S.time * 6) * 3 + (p.moving ? 4 : 0);
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-16 - flutter, -2 + flutter * 0.4);
  ctx.lineTo(-6, -2);
  ctx.closePath(); ctx.fill();
  // axe (swings with swingT)
  ctx.save();
  ctx.translate(10, 0);
  ctx.rotate(p.face + (swing > 0 ? -1.6 + swing * 2.6 : 0.5));
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ctx.stroke();
  ctx.fillStyle = '#b9bec4';
  ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(24, 0); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  // torch in hand
  if (p.inv.torch > 0) {
    ctx.save();
    ctx.translate(-12, 2);
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, -12); ctx.stroke();
    EW.drawFlame(ctx, -4, -12, 0.45, S);
    ctx.restore();
  }
  // chop progress ring
  if (p.chopTarget && p.chopProg > 0) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -26, 10, -Math.PI / 2, -Math.PI / 2 + (p.chopProg / EW.CFG.CHOP_SWING) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
};

// --- HUD ---
EW.drawHUD = function (ctx, S) {
  const p = S.player, C = EW.CFG;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // top-left bars
  EW.panel(ctx, 12, 12, 220, 86, 'rgba(10,14,24,0.55)');
  EW.bar(ctx, 24, 24, 196, 14, p.hp / 100, '#c94f43', 'HP');
  EW.bar(ctx, 24, 48, 196, 14, p.hunger / 100, '#e08a3c', 'HUNGER');
  EW.bar(ctx, 24, 72, 196, 14, p.warm / 100, '#4f9fd8', 'WARM');
  // top-center: day + sun dial
  const phase = EW.phaseOf(S.dayTime);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText('DAY ' + S.day + ' — ' + phase.toUpperCase(), 640, 34);
  EW.dial(ctx, 640, 62, S.dayTime / C.DAY_LEN);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#e8e4d8';
  ctx.fillText('Survive 5 nights — keep the hearth burning', 640, 100);
  // top-right tallies
  EW.panel(ctx, 1048, 12, 220, 62, 'rgba(10,14,24,0.55)');
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText('Wolves driven off: ' + S.stats.drivenOff, 1060, 34);
  ctx.fillText('Night ' + Math.min(S.day, 5) + ' / 5', 1060, 56);
  // toast
  if (S.toastT > 0) {
    ctx.globalAlpha = Math.min(1, S.toastT);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(S.toast, 640, 128);
    ctx.globalAlpha = 1;
  }
  // inventory hotbar
  const items = [['wood', '#8a6238'], ['stone', '#9aa0a8'], ['berry', '#d94f6a'], ['flint', '#3a3f46'], ['torch', '#e86a1e']];
  const bw = 58, gap = 8, total = items.length * bw + (items.length - 1) * gap;
  let x0 = 640 - total / 2;
  for (let i = 0; i < items.length; i++) {
    const x = x0 + i * (bw + gap);
    EW.panel(ctx, x, 648, bw, 58, 'rgba(10,14,24,0.6)');
    EW.drawIcon(ctx, items[i][0], x + bw / 2, 672);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(p.inv[items[i][0]] || 0), x + bw / 2, 700);
  }
  // build menu
  if (EW.building.mode) {
    const cards = [
      ['1', 'Campfire', '2 wood 1 stone', 'campfire'],
      ['2', 'Spike wall', '3 wood', 'wall'],
      ['3', 'Shelter', '4 wood 2 stone', 'shelter'],
      ['4', 'Torch', '1 wood 1 flint', 'torch'],
    ];
    const cw = 150, ch2 = 56, ctotal = cards.length * cw + (cards.length - 1) * 10;
    let cx0 = 640 - ctotal / 2;
    for (let i = 0; i < cards.length; i++) {
      const x = cx0 + i * (cw + 10);
      const sel = EW.building.selected === cards[i][3];
      const afford = EW.canAfford(S, cards[i][3]);
      EW.panel(ctx, x, 580, cw, ch2, sel ? 'rgba(125,220,125,0.35)' : 'rgba(10,14,24,0.7)');
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = afford ? '#ffe9a8' : '#ff9db1';
      ctx.textAlign = 'center';
      ctx.fillText(cards[i][0] + ' · ' + cards[i][1], x + cw / 2, 602);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#e8e4d8';
      ctx.fillText(cards[i][2], x + cw / 2, 622);
    }
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#e8e4d8';
    ctx.textAlign = 'center';
    ctx.fillText('Click to place — green fits, red does not. Right-click to close.', 640, 566);
  } else {
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(232,228,216,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText('B build · E gather/drink · F eat berry · Space axe · P pause · M mute', 1268, 700);
  }
  if (S.nearShelter && EW.phaseOf(S.dayTime) === 'night' && !S.sleeping) {
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText('Press E to sleep through the night (+40 health)', 640, 640);
  }
  if (p.chopTarget) {
    const kind = p.chopTarget.kind === 'wood' ? 'pine' : (p.chopTarget.kind === 'berry' ? 'berry thicket' : 'stone outcrop');
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#e8e4d8';
    ctx.textAlign = 'center';
    ctx.fillText('Hold E to gather from the ' + kind, 640, 640);
  }
  // sleep fade
  if (S.sleeping) {
    const a = S.sleepT > 1.2 ? (2.4 - S.sleepT) / 1.2 : S.sleepT / 1.2;
    ctx.fillStyle = 'rgba(4,6,14,' + EW.clamp(a, 0, 1).toFixed(3) + ')';
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText('Wren sleeps by the shelter…', 640, 360);
  }
};

EW.panel = function (ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8); else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
};

EW.bar = function (ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, (w - 2) * EW.clamp(frac, 0, 1), h - 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 5, y + h - 4);
};

EW.dial = function (ctx, x, y, t) {
  ctx.strokeStyle = 'rgba(255,233,168,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2); ctx.stroke();
  const a = -Math.PI / 2 + t * Math.PI * 2;
  const sx = x + Math.cos(a) * 20, sy = y + Math.sin(a) * 20;
  ctx.fillStyle = t < 0.7 ? '#ffd76a' : '#cdd8ff';
  ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 6.29); ctx.fill();
};

EW.drawIcon = function (ctx, kind, x, y) {
  if (kind === 'wood') {
    ctx.fillStyle = '#8a6238'; ctx.fillRect(x - 10, y - 4, 20, 8);
    ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(x + 10, y, 4, 0, 6.29); ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.29); ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = '#d94f6a';
    ctx.beginPath(); ctx.arc(x - 5, y, 5, 0, 6.29); ctx.arc(x + 5, y - 2, 5, 0, 6.29); ctx.arc(x, y + 4, 5, 0, 6.29); ctx.fill();
  } else if (kind === 'flint') {
    ctx.fillStyle = '#3a3f46';
    ctx.beginPath(); ctx.moveTo(x - 7, y + 5); ctx.lineTo(x, y - 7); ctx.lineTo(x + 7, y + 5); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x - 2, y - 6); ctx.stroke();
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath(); ctx.arc(x - 2, y - 10, 5, 0, 6.29); ctx.fill();
  }
};
