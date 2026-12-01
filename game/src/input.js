// Emberwood v2 — keyboard + mouse state.
window.EW = window.EW || {};
EW.input = {
  keys: {},
  mouse: { x: 640, y: 360, wx: 0, wy: 0, down: false, clicked: false, rightClicked: false },
  init: function (canvas) {
    const self = this;
    window.addEventListener('keydown', function (e) {
      self.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
      if (e.code === 'Space') self.keys.Space = true;
    });
    window.addEventListener('keyup', function (e) { self.keys[e.code] = false; });
    canvas.addEventListener('mousemove', function (e) {
      const r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 0) { self.mouse.down = true; self.mouse.clicked = true; }
      if (e.button === 2) self.mouse.rightClicked = true;
    });
    window.addEventListener('mouseup', function (e) { if (e.button === 0) self.mouse.down = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('click', function () { EW.audio.unlock(); });
  },
  down: function (code) { return !!this.keys[code]; },
  // consume a click so each press acts once
  takeClick: function () { const c = this.mouse.clicked; this.mouse.clicked = false; return c; },
  takeRightClick: function () { const c = this.mouse.rightClicked; this.mouse.rightClicked = false; return c; },
  moveVec: function () {
    let x = 0, y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  },
};
