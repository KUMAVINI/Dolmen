"use strict";
/* The page is an engine built like a dolmen: a capstone for its head, held by the graphics card, the RAM and the SSD, with the
   conversation in the chamber between the uprights. The stones are drawn to the pixel, so their edges stay sharp at every size.
   Engine.run({ gpu, ram, ssd }, speed) moves the piston of each stone as fast as parts of the model are taken from it (the
   shares add up to 1, or are all 0 at rest) and turns the dial's needle to the tokens a second. */
const Engine = (function () {
  const NS = "http://www.w3.org/2000/svg", BORE = 30, HEAD = 22;
  const make = (into, tag, cls, more) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); for (const k in more) e.setAttribute(k, more[k]); into.append(e); return e; };
  const line = (...p) => "M" + p.map(q => q.map(v => v.toFixed(1)).join(",")).join("L"), area = (...p) => line(...p) + "z";
  const fins = (x0, x1, top, end) => { let d = ""; for (let y = top; y < end - 6; y += 15) d += area([x0, y], [x1, y], [x1, y + 7], [x0, y + 7]); return d; };
  const box = id => document.getElementById(id), stones = ["gpu", "ram", "ssd"].map((id, n) => {
    const svg = document.createElementNS(NS, "svg"), s = { id, n, box: box(id), svg }; svg.setAttribute("aria-hidden", "true");
    for (const part of ["fins", "front", "top", "side", "plate", "bore"]) s[part] = make(svg, "path", part);
    const cut = make(svg, "clipPath", "", { id: "cut-" + id }); s.cut = make(cut, "path"); s.inside = make(svg, "g", "", { "clip-path": `url(#cut-${id})` });
    s.fire = make(s.inside, "rect", "fire"); s.piston = make(s.inside, "g", "piston"); s.rod = make(s.piston, "path", "rod"); s.crown = make(s.piston, "path", "crown"); s.rings = make(s.piston, "path", "rings");
    s.box.prepend(svg); return s;
  });
  const cap = document.createElementNS(NS, "svg"), far = document.createElementNS(NS, "svg");
  for (const [svg, id, parts] of [[cap, "cap", ["front", "top", "under", "crack"]], [far, "far", ["side", "fins"]]]) { svg.setAttribute("aria-hidden", "true"); for (const p of parts) svg[p] = make(svg, "path", p); box(id).prepend(svg); }
  const bolts = make(cap, "g", "bolts");

  function paint() {
    let w = box("cap").clientWidth, h = box("cap").clientHeight;
    cap.setAttribute("viewBox", `0 0 ${w} ${h}`); const low = h - 15;
    cap.front.setAttribute("d", area([0, h * .45], [16, h * .12], [w * .2, 8], [w * .52, 0], [w * .83, 5], [w - 20, h * .15], [w, h * .55], [w - 12, low], [12, low]));
    cap.top.setAttribute("d", area([16, h * .12], [w * .2, 8], [w * .52, 0], [w * .83, 5], [w - 20, h * .15], [w * .8, 17], [w * .46, 12], [w * .18, 20]));
    cap.under.setAttribute("d", area([22, low], [w - 22, low], [w - 22, h], [22, h]));
    cap.crack.setAttribute("d", line([w * .71, 14], [w * .717, h * .3], [w * .705, h * .5], [w * .713, h * .68]));
    const many = Math.max(4, Math.round((w - 70) / 92)); bolts.replaceChildren(); for (let i = 0; i <= many; i++) make(bolts, "circle", "", { cx: (36 + i * (w - 72) / many).toFixed(1), cy: low + 7.5, r: 3.4 });
    w = box("far").clientWidth; h = box("far").clientHeight;
    if (w && h) { far.setAttribute("viewBox", `0 0 ${w} ${h}`); far.side.setAttribute("d", area([9, 0], [w - 9, 0], [w - 9, h], [9, h])); far.fins.setAttribute("d", fins(0, w, 14, h)); }
    for (const s of stones) {
      w = s.box.clientWidth; h = s.box.clientHeight; if (!w || !h) continue;
      s.svg.setAttribute("viewBox", `0 0 ${w} ${h}`); const lean = [0, 5, -3][s.n], end = h - 5;
      s.front.setAttribute("d", area([lean, 0], [w - 22, 0], [w - 20, h / 2], [w - 24, end], [2 - lean, end], [3, h * .5]));
      s.side.setAttribute("d", area([w - 22, 0], [w, 4], [w - 3, h / 2], [w, end], [w - 24, end], [w - 20, h / 2]));
      s.top.setAttribute("d", area([lean, 0], [w - 22, 0], [w - 27, 6], [lean + 4, 6]));
      s.fins.setAttribute("d", fins(-11, 12, 14, end - 4)); s.plate.setAttribute("d", area([-4, end], [w + 3, end], [w + 3, h], [-4, h]));
      const x = w - 74, y = 22, deep = Math.max(0, h - 44), hole = `M${x},${y + 5}q0,-5 5,-5h${BORE - 10}q5,0 5,5v${Math.max(0, deep - 5)}h-${BORE}z`, travel = Math.max(0, deep * .5 - HEAD / 2);
      s.bore.setAttribute("d", hole); s.cut.setAttribute("d", hole);
      s.crown.setAttribute("d", area([x + 2, y + 5], [x + BORE - 2, y + 5], [x + BORE - 2, y + 5 + HEAD], [x + 2, y + 5 + HEAD])); s.rings.setAttribute("d", line([x + 2, y + 11], [x + BORE - 2, y + 11]) + line([x + 2, y + 16], [x + BORE - 2, y + 16]));
      s.rod.setAttribute("d", area([x + BORE / 2 - 4, y + HEAD], [x + BORE / 2 + 4, y + HEAD], [x + BORE / 2 + 6, y + deep + 60], [x + BORE / 2 - 6, y + deep + 60]));
      for (const k of ["x", "y", "width", "height"]) s.fire.setAttribute(k, { x, y, width: BORE, height: travel + 6 }[k]);
      s.svg.style.setProperty("--travel", travel.toFixed(1) + "px"); s.svg.style.setProperty("--rest", (travel * [.15, .8, .45][s.n]).toFixed(1) + "px");
    }
  }

  /* the dial: a half circle whose scale follows the usual speed, not single readings far above it */
  const dial = box("dial"), SCALES = [30, 60, 120, 240, 480, 960, 1920]; let scale = 0, usual = 0;
  make(dial, "path", "arc", { d: "M10,52A40,40 0 0 1 90,52" }); make(dial, "path", "ticks", { d: [...Array(7)].map((_, i) => { const a = Math.PI * i / 6, c = -Math.cos(a), s = -Math.sin(a), r = i % 3 ? 33 : 29; return line([50 + c * 40, 52 + s * 40], [50 + c * r, 52 + s * r]); }).join("") });
  const lit = make(dial, "path", "lit", { d: "M10,52A40,40 0 0 1 90,52", pathLength: 100 }), most = make(dial, "text", "", { x: 90, y: 63.5 }), needle = make(dial, "path", "needle", { d: "M47.500,52L50,19L52.500,52z" }); make(dial, "circle", "pin", { cx: 50, cy: 52, r: 4.5 });
  function run(share, speed) {
    if (speed > 0) usual = usual ? usual + (Math.min(speed, 2 * usual) - usual) * .15 : speed;
    if (usual * 1.15 > scale || usual * 3 < scale) { scale = SCALES.find(v => v >= usual * 1.15) || SCALES[SCALES.length - 1]; most.textContent = scale; }
    const part = Math.min(1, (speed || 0) / scale); needle.style.transform = `rotate(${(part * 180 - 90).toFixed(1)}deg)`; lit.style.strokeDasharray = `${(part * 100).toFixed(1)} 200`;
    for (const s of stones) {
      const on = share[s.id] > .004, pace = on ? Math.round(10 * Math.min(2.4, .34 / Math.sqrt(share[s.id]))) / 10 : 0;   // seconds a stroke, in steps, so that small changes don't restart it
      if (s.pace !== pace) { s.pace = pace; s.svg.classList.toggle("on", on); s.svg.style.setProperty("--pace", pace + "s"); }
    }
  }
  const seen = new ResizeObserver(paint); for (const id of ["cap", "far"]) seen.observe(box(id)); stones.forEach(s => seen.observe(s.box));
  run({ gpu: 0, ram: 0, ssd: 0 }, 0);
  return { run };
})();
