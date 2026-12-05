/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: gridiron-gauntlet ===== */
/* Gridiron Gauntlet — four plays, one drive. */
(function () {
  var PLAYS = [
    { name: "RUN", base: 4, spread: 3, weak: 2, risk: 0.06, color: NES.C.green },
    { name: "SHORT PASS", base: 7, spread: 4, weak: 3, risk: 0.28, color: NES.C.cyan },
    { name: "DEEP PASS", base: 16, spread: 10, weak: 6, risk: 0.45, color: NES.C.yellow },
    { name: "SCREEN", base: 5, spread: 4, weak: 2, risk: 0.16, color: NES.C.orange }
  ];
  var DEF = ["RUN STOP", "ZONE", "BLITZ", "GOAL LINE"];
  var yard, down, toGo, sel, phase, timer, resGain, defIdx, msg;

  function reset() {
    yard = 0; down = 1; toGo = 10; sel = 0;
    phase = "call"; timer = 0; resGain = 0; defIdx = 0; msg = "";
    NES.lives = 0;
  }

  function snap() {
    var p = PLAYS[sel];
    defIdx = NES.randi(0, 3);
    var gain = p.base + NES.rand(-p.spread, p.spread) + 1;
    if (defIdx === sel) gain -= p.weak + 2;
    if (Math.random() < p.risk + (defIdx === sel ? 0.16 : 0)) gain = 0;
    resGain = Math.max(-3, Math.round(gain));
    phase = "play";
    timer = 0.85;
    msg = defIdx === sel ? "DEFENSE READ IT" : "DEFENSE: " + DEF[defIdx];
    NES.noise(0.08, 0.05);
    NES.sfx(180, 0.06, "square", 0.05);
  }

  function settle() {
    yard = NES.clamp(yard + resGain, 0, 100);
    NES.addScore(Math.max(0, resGain) * 5);
    if (yard >= 100) {
      NES.addScore(500);
      NES.end(true, "TOUCHDOWN");
      return;
    }
    if (resGain >= toGo) {
      down = 1; toGo = 10; msg = "FIRST DOWN";
      NES.sfx(700, 0.08, "square", 0.05);
    } else {
      down += 1;
      toGo = Math.max(1, toGo - resGain);
      if (down > 4) {
        NES.end(false, "TURNOVER ON DOWNS");
        return;
      }
    }
    phase = "call";
  }

  function drawField() {
    NES.rect(0, 0, 256, 240, "#0f2018");
    // stands
    NES.rect(0, 20, 256, 14, "#171722");
    for (var s = 0; s < 24; s++) NES.rect(s * 11 + 3, 23, 6, 3, s % 3 ? "#2b2b44" : "#3a3a5a");
    // field
    NES.rect(6, 40, 244, 140, "#2f6a38");
    NES.rect(6, 40, 244, 140, "rgba(0,0,0,0)");
    for (var i = 0; i <= 10; i++) {
      var x = 6 + i * 24.4;
      NES.rect(x, 40, 1, 140, "#3f8a48");
      NES.text(String(i * 10), x, 44, "#7fbf88", 6, "center");
    }
    // end zones
    NES.rect(6, 40, 24, 140, "#245a2c");
    NES.rect(226, 40, 24, 140, "#245a2c");
    NES.text("HOME", 18, 110, "#6fbf7a", 7, "center");
  }

  function draw() {
    drawField();

    var px = 6 + Math.min(100, yard) * 2.44;
    var bx = px;
    if (phase === "play" || phase === "result") {
      var t = phase === "play" ? 1 - timer / 0.85 : 1;
      bx = px + resGain * 2.44 * t;
    }

    // defenders (little dots)
    var dx = px + 18;
    for (var d = 0; d < 4; d++) {
      NES.rect(px + 14 + d * 5, 96 + (d % 2) * 18, 5, 8, "#c04040");
    }
    // offense line
    for (var o = 0; o < 5; o++) {
      NES.rect(px - 10, 100 + o * 6, 5, 6, "#e8e8f0");
    }
    // ball
    NES.circle(bx, 120, 3, "#b06a2b");
    // quarterback
    NES.rect(px - 16, 112, 7, 12, "#f2d24b");
    NES.rect(px - 15, 108, 5, 5, "#e8b88a");

    // down marker
    var mk = 6 + Math.min(100, yard + toGo) * 2.44;
    NES.rect(mk, 40, 2, 140, "#f2d24b");

    // panels
    NES.rect(0, 182, 256, 58, "#0b0b10");
    NES.text("DOWN " + down + " & " + toGo, 8, 186, NES.C.white, 8);
    NES.text(msg || "CALL A PLAY", 248, 186, msg ? NES.C.yellow : NES.C.gray, 8, "right");

    for (var k = 0; k < 4; k++) {
      var col = k % 2, row = (k / 2) | 0;
      var x = 8 + col * 124, y = 198 + row * 20;
      var on = phase === "call" && sel === k;
      NES.rect(x, y, 116, 17, on ? "#27304a" : "#15151f");
      NES.strokeRect(x, y, 116, 17, on ? PLAYS[k].color : "#2f2f40", 1);
      NES.text(PLAYS[k].name, x + 6, y + 5, on ? PLAYS[k].color : "#9a9ab0", 8);
      if (on) NES.text("▶", x + 106, y + 4, PLAYS[k].color, 8, "right");
    }
  }

  function update(dt) {
    if (phase === "call") {
      if (NES.just("up")) { sel = (sel + 3) % 4; NES.sfx(520, 0.03); }
      if (NES.just("down")) { sel = (sel + 1) % 4; NES.sfx(520, 0.03); }
      if (NES.just("a") || NES.just("start")) snap();
    } else if (phase === "play") {
      timer -= dt;
      if (timer <= 0) { phase = "result"; timer = 0.9; }
    } else if (phase === "result") {
      timer -= dt;
      if (timer <= 0) settle();
    }
  }

  NES.boot({
    title: "GRIDIRON GAUNTLET",
    tagline: "FOUR PLAYS. ONE DRIVE.",
    controls: "UP/DOWN CALL PLAY · ENTER OR A SNAP",
    start: reset,
    update: update,
    draw: draw
  });
})();
