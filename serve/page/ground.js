"use strict";
/* The cut through the ground: a bed of rock for the graphics card, the RAM and the SSD, and the pipe that carries a model's parts
   up from them. Stones rise only while the model works, from each bed as often as parts are really taken from it.
   Ground.flow({ gpu, ram, ssd }) sets the shares (they add up to 1, or are all 0 at rest); Ground.paint() draws after a change. */
const Ground = (function () {
  const box = document.getElementById("ground"), canvas = box.querySelector("canvas"), g = canvas.getContext("2d");
  const BEDS = [["gpu", "--yellow"], ["ram", "--sage"], ["ssd", "--blue"]], PER_SECOND = 22, RISE = 210;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, tops = [], colour = {}, share = { gpu: 0, ram: 0, ssd: 0 }, stones = [], last = 0, due = 0, running = false;

  // the same "random" numbers every time, so the rock does not change between two paints
  const noise = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // the edge between two beds: a slow wave, its own for each
  const edge = (i, x) => tops[i].y + Math.sin(x / 71 + i * 2.1) * 5 + Math.sin(x / 29 + i * 5.3) * 2;
  // the pipe: wide at the surface, a thin root far below
  const middle = y => W * .79 + Math.sin(y / 120) * W * .012;
  const half = y => { const d = Math.max(0, Math.min(1, (y - tops[0].y) / Math.max(1, H - tops[0].y))); return W * (.155 * Math.pow(1 - d, 1.25) + .028); };

  function measure() {
    const r = Math.min(2, devicePixelRatio || 1), style = getComputedStyle(document.documentElement);
    W = box.clientWidth; H = box.clientHeight;
    canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
    for (const n of ["--paper", "--yellow", "--sage", "--blue", "--pipe", "--stone"]) colour[n] = style.getPropertyValue(n).trim();
    tops = BEDS.map(([id, c]) => ({ el: document.getElementById(id), id, c })).filter(b => !b.el.hidden).map(b => ({ id: b.id, c: b.c, y: b.el.offsetTop }));
  }

  function rock() {
    g.clearRect(0, 0, W, H);
    if (!tops.length) return;
    tops.forEach((b, i) => {
      g.beginPath(); g.moveTo(0, H); g.lineTo(0, edge(i, 0));
      for (let x = 0; x <= W; x += 6) g.lineTo(x, edge(i, x));
      g.lineTo(W, edge(i, W)); g.lineTo(W, H); g.closePath(); g.fillStyle = colour[b.c]; g.fill();
      // thin seams that follow the bed's own edge
      const end = i + 1 < tops.length ? tops[i + 1].y : H; g.lineWidth = 1; g.strokeStyle = "rgba(0,0,0,.09)";
      for (let y = 30, k = 0; b.y + y < end - 12; y += 30 + noise(i * 50 + k) * 26, k++) {
        const from = noise(i * 90 + k * 3) * W * .4, to = from + W * (.3 + noise(i * 90 + k * 3 + 1) * .5);
        g.beginPath(); for (let x = from; x <= to; x += 8) g.lineTo(x, edge(i, x) + y); g.stroke();
      }
    });
    // the pipe, with broken pieces of the beds it came through; its mouth opens into the ground beside it
    const top = tops[0].y, mouth = side => middle(top) + side * half(top) * 1.32;
    g.beginPath(); g.moveTo(mouth(-1), edge(0, mouth(-1)) - 1); g.quadraticCurveTo(middle(top), top + 20, mouth(1), edge(0, mouth(1)) - 1);
    g.lineTo(mouth(1), top - 20); g.lineTo(mouth(-1), top - 20); g.closePath(); g.fillStyle = colour["--paper"]; g.fill();
    g.beginPath(); g.moveTo(mouth(-1), edge(0, mouth(-1)) - 1);
    g.quadraticCurveTo(middle(top) - half(top + 30), top + 4, middle(top + 34) - half(top + 34), top + 34);
    for (let y = top + 42; y <= H; y += 8) g.lineTo(middle(y) - half(y), y);
    for (let y = H; y >= top + 42; y -= 8) g.lineTo(middle(y) + half(y), y);
    g.lineTo(middle(top + 34) + half(top + 34), top + 34); g.quadraticCurveTo(middle(top) + half(top + 30), top + 4, mouth(1), edge(0, mouth(1)) - 1);
    g.quadraticCurveTo(middle(top), top + 20, mouth(-1), edge(0, mouth(-1)) - 1);
    g.closePath(); g.fillStyle = colour["--pipe"]; g.fill();
    for (let n = 0; n < H / 13; n++) {
      const y = top + 34 + noise(n) * (H - top - 40), x = middle(y) + (noise(n + 400) * 2 - 1) * half(y) * .78, r = 1.6 + noise(n + 800) * 3.4;
      g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.257 + noise(n * 7 + k); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); }
      g.closePath(); g.globalAlpha = .34; g.fillStyle = colour[tops[Math.floor(noise(n + 90) * tops.length)].c]; g.fill(); g.globalAlpha = 1;
    }
  }

  function stone(s) {
    const x = middle(s.y) + s.x * half(s.y) * .72, r = s.r;
    g.beginPath(); g.moveTo(x, s.y - r); g.lineTo(x + r * .8, s.y); g.lineTo(x, s.y + r); g.lineTo(x - r * .8, s.y); g.closePath();
    g.globalAlpha = Math.min(1, (s.y - tops[0].y + 6) / 26); g.fillStyle = colour["--stone"]; g.fill(); g.globalAlpha = 1;
  }

  function born(n) {
    let pick = Math.random(), i = 0;
    while (i < tops.length - 1 && pick > share[tops[i].id]) { pick -= share[tops[i].id]; i++; }
    const from = tops[i].y, to = i + 1 < tops.length ? tops[i + 1].y : H;
    return { y: from + 22 + Math.random() * Math.max(8, to - from - 26), x: Math.random() * 2 - 1, r: 2.8 + Math.random() * 2.4, v: .75 + Math.random() * .5, n };
  }

  let picture = null;                                   // the painted rock, kept while stones move over it
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0), busy = share.gpu + share.ram + share.ssd > 0; last = now;
    if (busy) for (due += dt * PER_SECOND; due >= 1; due--) stones.push(born());
    for (const s of stones) s.y -= RISE * s.v * dt;
    stones = stones.filter(s => s.y > tops[0].y - 4);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(picture, 0, 0);
    const r = canvas.width / W; g.setTransform(r, 0, 0, r, 0, 0); stones.forEach(stone);
    running = busy || stones.length > 0;
    if (running) requestAnimationFrame(frame);
  }

  function paint() {
    measure(); rock();
    picture = document.createElement("canvas"); picture.width = canvas.width; picture.height = canvas.height;
    if (canvas.width && canvas.height) picture.getContext("2d").drawImage(canvas, 0, 0);
    if (still.matches && tops.length && share.gpu + share.ram + share.ssd > 0) for (let n = 0; n < 22; n++) stone(born());
  }
  function flow(next) {
    const was = share.gpu + share.ram + share.ssd > 0, is = next.gpu + next.ram + next.ssd > 0; share = next;
    if (still.matches) { if (was !== is) paint(); return; }
    if (is && !running && tops.length && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }
  new ResizeObserver(paint).observe(box);
  return { flow, paint };
})();
