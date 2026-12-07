/* =========================================================
   Hassan Hajjaj — My Rock Stars : la compo d'ouverture
   1. Le cadre d'étagères : petites cases tout autour, un pot en pseudo-3D par case.
   2. La feuille : le wax de goat, répété. Les tracés se dessinent de A à B ;
      chaque couche de chaque motif (cercle, rayons, chaîne de perles, yeux, points…)
      est un calque à part, animé à part.
   3. Au scroll : on plonge dans le motif, la photo du rond central grandit.
   ========================================================= */

const OBJET = "assets/objets/pot-bechar.webp";   // l'objet des cases (changera selon les parties)
const TILE = { w: 1250, h: 800 };               // tuile de goat ; médaillons aux coins, fleurs au centre
const MED = { size: 600, src: "assets/home/wax/medallion.svg" };
const FLEUR = { size: 489.43, src: "assets/home/wax/flower.svg" };
const ROND_CENTRAL = 62;                        // rayon du rond central du médaillon (unités de la compo)
const ZOOM_MAX = 3.2;

const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5; });
const backOut = (p, s = 1.9) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* =========================================================
   1. L'OBJET EN PSEUDO-3D
   La photo du pot est « déroulée » (chaque ligne étirée sur toute la largeur),
   puis réenroulée sur un cylindre qui tourne : 72 images précalculées.
   ========================================================= */
function loadImg(src) { return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }

function cylinderFrames(img, N = 72, maxW = 120) {
  const w = Math.min(maxW, img.width), h = Math.round(img.height * w / img.width);
  const srcC = document.createElement("canvas"); srcC.width = w; srcC.height = h;
  const sx = srcC.getContext("2d"); sx.drawImage(img, 0, 0, w, h);
  const data = sx.getImageData(0, 0, w, h).data;
  const tex = document.createElement("canvas"); tex.width = w; tex.height = h;
  const tx = tex.getContext("2d");
  for (let y = 0; y < h; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { if (l < 0) l = x; r = x; }
    if (l >= 0 && r - l > 2) tx.drawImage(srcC, l + 1, y, r - l - 2, 1, 0, y, w, 1);
  }
  const frames = [];
  for (let f = 0; f < N; f++) {
    const phi = (f / N) * TAU;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    for (let i = 0; i < w; i++) {
      const s = ((i + 0.5) / w) * 2 - 1;
      let th = Math.asin(clamp(s, -1, 1)) + phi;
      th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI;
      const u = Math.abs(th) <= Math.PI / 2 ? (Math.sin(th) + 1) / 2 : (Math.sin(th - Math.sign(th) * Math.PI) + 1) / 2;
      x.drawImage(tex, Math.min(w - 1, u * w), 0, 1, h, i, 0, 1, h);
    }
    x.globalCompositeOperation = "destination-in"; x.drawImage(srcC, 0, 0);
    x.globalCompositeOperation = "source-atop";
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(0,0,30,.55)"); g.addColorStop(0.18, "rgba(0,0,30,.12)");
    g.addColorStop(0.32, "rgba(255,255,255,.28)"); g.addColorStop(0.42, "rgba(255,255,255,0)");
    g.addColorStop(0.8, "rgba(0,0,30,.18)"); g.addColorStop(1, "rgba(0,0,30,.6)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    frames.push(c);
  }
  return frames;
}

/* =========================================================
   2. LE CADRE D'ÉTAGÈRES : petites cases, beaucoup de pots
   ========================================================= */
const shelf = $("#shelf");
let cases = [], frames = [], S = 70;

function buildShelf() {
  shelf.innerHTML = ""; cases = [];
  const W = innerWidth, H = innerHeight;
  S = Math.round(clamp(Math.min(W, H) / 11.5, 44, 84));
  document.documentElement.style.setProperty("--case", S + "px");
  const n = Math.max(5, Math.round(W / (S * 0.72))), cw = W / n;
  const m = Math.max(2, Math.round((H - 2 * S) / (S * 0.85))), chh = (H - 2 * S) / m;
  const rects = [];
  for (let i = 0; i < n; i++) rects.push([i * cw, 0, cw, S]);
  for (let j = 0; j < m; j++) rects.push([W - S, S + j * chh, S, chh]);
  for (let i = n - 1; i >= 0; i--) rects.push([i * cw, H - S, cw, S]);
  for (let j = m - 1; j >= 0; j--) rects.push([0, S + j * chh, S, chh]);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  rects.forEach(([x, y, w, h], k) => {
    const el = document.createElement("div"); el.className = "case";
    Object.assign(el.style, { left: x + "px", top: y + "px", width: Math.ceil(w) + "px", height: Math.ceil(h) + "px" });
    const box = document.createElement("div"); box.className = "box";
    const sh = document.createElement("div"); sh.className = "shadow";
    const cv = document.createElement("canvas");
    box.append(sh, cv); el.appendChild(box); shelf.appendChild(el);
    const bw = w - 6, bh = h - 6;
    cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
    const c = { el, box, cv, ctx: cv.getContext("2d"), bw, bh, dpr, k,
      phase: rand(0, 1), speed: rand(0.14, 0.24) * (Math.random() < 0.5 ? -1 : 1), boost: 0, hopY: 0, drop: 0, scaleIn: 1 };
    el.addEventListener("pointerenter", () => {
      c.boost = 2.2;
      const o = { t: 0 };
      gsap.to(o, { t: 1, duration: 0.55, ease: "power1.out", onUpdate() { c.hopY = Math.sin(o.t * Math.PI) * 0.14; } });
    });
    cases.push(c);
  });
}

function drawCase(c) {
  const { ctx, cv, bw, bh, dpr } = c;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const f = frames[Math.floor((((c.phase % 1) + 1) % 1) * frames.length)];
  const ph = bh * 0.66, pw = ph * (f.width / f.height);
  const y = bh * 0.9 - ph - c.hopY * bh - c.drop * bh;
  ctx.save(); ctx.scale(dpr, dpr);
  ctx.translate(bw / 2, y + ph); ctx.scale(c.scaleIn, c.scaleIn);
  ctx.drawImage(f, -pw / 2, -ph, pw, ph);
  ctx.restore();
}

/* =========================================================
   3. LES MOTIFS DÉCOMPOSÉS EN COUCHES
   Chaque pièce du SVG est rangée dans un anneau (distance au centre).
   Dans un anneau, les éléments sont alternés A / B (un œil sur deux, avec ses points),
   pour que les éléments voisins ne bougent pas pareil. Chaque couche = une image.
   ========================================================= */
async function decompose(svgText, size) {
  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-9999px;top:0;width:600px;height:600px;visibility:hidden";
  holder.innerHTML = svgText; document.body.appendChild(holder);
  const svg = holder.querySelector("svg");
  const vb = svg.viewBox.baseVal, cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2, R = vb.width / 2;
  const inv = svg.getScreenCTM().inverse();
  const sel = "path, circle, ellipse, polygon, polyline, rect, line";
  const leaves = [...svg.querySelectorAll(sel)].filter((e) => !e.closest("clipPath, defs"));
  const info = leaves.map((e, i) => {
    const bb = e.getBBox();
    const m = inv.multiply(e.getScreenCTM());
    const bx = bb.x + bb.width / 2, by = bb.y + bb.height / 2;
    const px = m.a * bx + m.c * by + m.e, py = m.b * bx + m.d * by + m.f;
    const sz = Math.hypot(bb.width * Math.hypot(m.a, m.b), bb.height * Math.hypot(m.c, m.d));
    const fill = getComputedStyle(e).fill;
    return { i, r: Math.hypot(px - cx, py - cy) / R, a: Math.atan2(py - cy, px - cx), s: sz / vb.width, fill, keep: fill !== "none" && sz > 0 };
  }).filter((o) => o.keep);

  // anneaux : on coupe là où il y a un vide entre deux rayons
  const byR = [...info].sort((a, b) => a.r - b.r);
  const rings = [];
  let cur = null;
  for (const o of byR) {
    if (o.s > 0.55) { // grandes formes de fond (disque, quarts du médaillon) : un calque par couleur
      const same = rings.find((g) => g.big && g.items[0].fill === o.fill);
      if (same) same.items.push(o); else rings.push({ items: [o], big: true });
      continue;
    }
    if (!cur || o.r - cur.last > 0.035) { cur = { items: [], last: o.r, big: false }; rings.push(cur); }
    cur.items.push(o); cur.last = o.r;
  }
  // couches : chaque anneau, coupé en A / B si assez d'éléments
  const layers = [];
  rings.forEach((ring, ri) => {
    const its = ring.items;
    const rMean = its.reduce((s, o) => s + o.r, 0) / its.length;
    const maxS = Math.max(...its.map((o) => o.s));
    const anchors = its.filter((o) => o.s >= maxS * 0.7).sort((a, b) => a.a - b.a);
    const groups = [[], []];
    if (anchors.length >= 6 && !ring.big) {
      its.forEach((o) => {
        let best = 0, bd = 9;
        anchors.forEach((an, k) => { const d = Math.abs(((o.a - an.a + Math.PI) % TAU + TAU) % TAU - Math.PI); if (d < bd) { bd = d; best = k; } });
        groups[best % 2].push(o);
      });
    } else groups[0] = its;
    groups.forEach((g, gi) => {
      if (!g.length) return;
      layers.push({ ids: new Set(g.map((o) => o.i)), r: rMean, ring: ri, sub: gi, big: ring.big,
        order: g.reduce((s, o) => s + o.i, 0) / g.length, n: g.length });
    });
  });
  layers.sort((a, b) => (b.big - a.big) || (a.order - b.order)); // fonds d'abord, puis l'ordre de peinture de goat

  // une image par couche
  const res = Math.round(clamp(size * K * ZOOM_MAX * 0.75 * Math.min(devicePixelRatio || 1, 2), 384, 1100));
  const ser = new XMLSerializer();
  await Promise.all(layers.map(async (L) => {
    const clone = svg.cloneNode(true);
    [...clone.querySelectorAll(sel)].filter((e) => !e.closest("clipPath, defs")).forEach((e, i) => { if (!L.ids.has(i)) e.remove(); });
    clone.setAttribute("width", res); clone.setAttribute("height", res);
    const url = URL.createObjectURL(new Blob([ser.serializeToString(clone)], { type: "image/svg+xml" }));
    const img = await loadImg(url);
    const c = document.createElement("canvas"); c.width = c.height = res;
    c.getContext("2d").drawImage(img, 0, 0, res, res);
    URL.revokeObjectURL(url);
    L.img = c;
  }));
  holder.remove();

  // le mouvement de chaque couche : jamais deux pareils
  const ringIds = [...new Set(layers.map((l) => l.ring))].sort((a, b) => a - b);
  const ringMove = {};
  ringIds.forEach((ri, k) => {
    ringMove[ri] = {
      spin: (k % 2 ? -1 : 1) * rand(5, 14) * (k % 3 === 2 ? 0.4 : 1), // °/s, sens alternés
      wob: rand(3, 9), wobF: rand(0.4, 1.1), phase: rand(0, TAU),
      rank: k / Math.max(1, ringIds.length - 1),
    };
  });
  layers.forEach((L) => {
    const M = ringMove[L.ring];
    Object.assign(L, M, {
      spin: L.big ? M.spin * 0.25 : M.spin,
      pulse: L.big ? 0.02 : rand(0.025, 0.06),    // respiration (A et B en opposition)
      pulseF: rand(0.6, 1.2),
      sign: L.sub ? -1 : 1,
      shimmer: L.sub ? rand(2, 5) : 0,           // B tremble autour de A
      acc: {},
    });
  });
  return { layers, size };
}

/* =========================================================
   4. LA FEUILLE
   ========================================================= */
const fabric = $("#fabric"), field = $("#field"), photo = $("#photo");
const cv = document.createElement("canvas"); cv.className = "motifs"; fabric.insertBefore(cv, photo);
const ctx = cv.getContext("2d");
let K = 0.3, fw = 800, fh = 600, dpr = 1;
let MEDS = null, FLEURS = null, linesText = "";
const motifs = [], strokes = [];
let ground = null;

function measure() {
  fw = fabric.clientWidth; fh = fabric.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(fw * dpr); cv.height = Math.round(fh * dpr);
  const TW = clamp(fw * 0.3, 300, 480);   // une tuile = 30 % de la largeur : le motif se répète beaucoup
  K = TW / TILE.w;
}

function buildField() {
  field.innerHTML = ""; motifs.length = 0;
  const hx = (fw / 2 + 60) / (TILE.w * K), hy = (fh / 2 + 60) / (TILE.h * K);
  const nx = Math.ceil(hx) + 1, ny = Math.ceil(hy) + 1;
  // fond jaune
  ground = document.createElement("div"); ground.className = "ground";
  Object.assign(ground.style, { left: -nx * TILE.w + "px", top: -ny * TILE.h + "px", width: 2 * nx * TILE.w + "px", height: 2 * ny * TILE.h + "px" });
  field.appendChild(ground);
  // tracés : des blocs de 2 × 2 tuiles
  const bx = Math.ceil(hx / 2), by = Math.ceil(hy / 2);
  for (let a = -bx; a < bx; a++) for (let b = -by; b < by; b++) {
    const d = document.createElement("div"); d.className = "block";
    d.style.left = a * 2 * TILE.w + "px"; d.style.top = b * 2 * TILE.h + "px";
    d.innerHTML = linesText; field.appendChild(d);
  }
  // médaillons aux coins des tuiles, fleurs au centre
  let k = 0;
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
    motifs.push({ kind: MEDS, x: i * TILE.w, y: j * TILE.h, k: k++, dir: (i + j) % 2 ? -1 : 1, heat: 0, t0: 0 });
    motifs.push({ kind: FLEURS, x: i * TILE.w + TILE.w / 2, y: j * TILE.h + TILE.h / 2, k: k++, dir: (i + j) % 2 ? 1 : -1, heat: 0, t0: 0 });
  }
}

/* tracés dessinés de A à B (un bord du contour), puis remplis */
function prepLines(t0) {
  strokes.length = 0;
  const fr = fabric.getBoundingClientRect(), ccx = fr.left + fr.width / 2, ccy = fr.top + fr.height / 2;
  field.querySelectorAll(".block path, .block polygon").forEach((p) => {
    if (p.closest("clipPath, defs")) return;
    const r = p.getBoundingClientRect();
    if (r.right < fr.left || r.left > fr.right || r.bottom < fr.top || r.top > fr.bottom) return; // hors champ : déjà là
    let L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
    if (!L) return;
    const dist = Math.hypot(r.left + r.width / 2 - ccx, r.top + r.height / 2 - ccy) / Math.hypot(fr.width, fr.height) * 2;
    Object.assign(p.style, { fillOpacity: 0, stroke: "#000026", strokeWidth: 3.4, strokeLinecap: "round", strokeDasharray: `${L} ${L}`, strokeDashoffset: L });
    strokes.push({ p, L, start: t0 + dist * 1.2 + rand(0, 0.25), dur: rand(0.9, 1.4), done: false });
  });
}
function updateStrokes() {
  for (const s of strokes) {
    if (s.done) continue;
    const k = (clock - s.start) / s.dur;
    if (k <= 0) continue;
    if (k >= 1) { s.done = true; Object.assign(s.p.style, { fillOpacity: "", stroke: "", strokeDasharray: "", strokeDashoffset: "", strokeWidth: "", strokeLinecap: "" }); continue; }
    s.p.style.strokeDashoffset = s.L - inOut(k) * (s.L / 2);
  }
}

/* dessin de tous les motifs : chaque couche tourne, respire, tremble à sa façon */
let fabLeft = 0, fabTop = 0;
function drawMotifs(cam) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  const sc = K * cam.zoom;
  for (const m of motifs) {
    const D = m.kind.size * sc;
    const sx = fw / 2 + cam.x + m.x * sc, sy = fh / 2 + cam.y + m.y * sc;
    if (sx + D * 0.6 < 0 || sx - D * 0.6 > fw || sy + D * 0.6 < 0 || sy - D * 0.6 > fh) continue;
    // près du curseur : ça s'emballe
    const d = Math.hypot(mouse.x - fabLeft - sx, mouse.y - fabTop - sy);
    m.heat += (Math.max(0, 1 - d / (D * 0.7)) - m.heat) * 0.08;
    const t = clock - m.t0;
    if (t <= 0) continue;
    for (const L of m.kind.layers) {
      // entrée : du centre vers l'extérieur, anneau par anneau
      const te = (t - L.rank * 0.9) / 0.6;
      if (te <= 0) continue;
      const enter = te >= 1 ? 1 : backOut(te);
      L.acc[m.k] = (L.acc[m.k] || 0) + L.spin * m.dir * (1 + m.heat * 5) * dtNow * motion;
      const wob = Math.sin(clock * L.wobF + L.phase + m.k) * L.wob * motion;
      const shim = L.shimmer * Math.sin(clock * 3.1 + m.k + L.phase) * motion;
      const wave = 0.025 * Math.sin(clock * 2.2 - L.r * 7 + m.k * 0.7) * motion; // onde du centre vers l'extérieur
      const beat = L.pulse * L.sign * Math.sin(clock * L.pulseF * Math.PI + L.phase) * (1 + m.heat * 1.5) * motion;
      const s = enter * (1 + wave + beat + m.heat * 0.05);
      const a = (L.acc[m.k] + wob + shim - (1 - Math.min(1, te)) * 90 * (L.sub ? -1 : 1)) * Math.PI / 180;
      const c = Math.cos(a) * s * dpr, si = Math.sin(a) * s * dpr;
      ctx.setTransform(c, si, -si, c, dpr * sx, dpr * sy);
      ctx.drawImage(L.img, -D / 2, -D / 2, D, D);
    }
  }
}

/* caméra : la feuille (tracés en DOM) et les motifs (canvas) bougent ensemble */
function applyCamera(cam) {
  field.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${K * cam.zoom})`;
}

/* =========================================================
   5. LANCEMENT
   ========================================================= */
let started = false, clock = 0, dtNow = 0;
const motion = reduce ? 0.2 : 1;
let lenis = null, progress = 0;

(async function init() {
  measure();
  const [img, linesSvg, medSvg, flowerSvg] = await Promise.all([
    loadImg(OBJET),
    fetch("assets/home/wax/lines.svg").then((r) => r.text()),
    fetch(MED.src).then((r) => r.text()),
    fetch(FLEUR.src).then((r) => r.text()),
  ]);
  linesText = linesSvg;
  frames = cylinderFrames(img);
  buildShelf(); measure();
  [MEDS, FLEURS] = await Promise.all([decompose(medSvg, MED.size), decompose(flowerSvg, FLEUR.size)]);
  window.__layers = { med: MEDS.layers.map((l) => [l.ring, l.sub, l.n, +l.r.toFixed(2)]), fleur: FLEURS.layers.map((l) => [l.ring, l.sub, l.n, +l.r.toFixed(2)]) };
  buildField();
  document.body.classList.remove("is-loading");
  const fr = fabric.getBoundingClientRect(); fabLeft = fr.left; fabTop = fr.top;
  applyCamera({ x: 0, y: 0, zoom: 1 });

  // --- chorégraphie d'entrée ---
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.012 });
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "bounce.out", delay: 0.35 + i * 0.012 }));
  gsap.to(ground, { clipPath: "circle(75% at 50% 50%)", duration: 1.2, ease: "power3.inOut", delay: 0.3 });
  prepLines(0.9);
  motifs.forEach((m) => { m.t0 = 1.2 + Math.hypot(m.x * K, m.y * K) / Math.hypot(fw, fh) * 2.2 + (m.kind === FLEURS ? 0.25 : 0); });
  gsap.set(photo, { xPercent: -50, yPercent: -50 });
  gsap.fromTo(photo, { scale: 0 }, { scale: 1, duration: 0.9, ease: "back.out(2)", delay: 1.4 });

  // scroll doux
  lenis = new Lenis({ autoRaf: false, lerp: 0.08 });
  lenis.on("scroll", (l) => { progress = l.progress || 0; });
  started = true;
})();

addEventListener("resize", () => {
  clearTimeout(window.__rz);
  window.__rz = setTimeout(() => {
    buildShelf(); measure(); buildField();
    const fr = fabric.getBoundingClientRect(); fabLeft = fr.left; fabTop = fr.top;
    gsap.set(ground, { clipPath: "circle(75% at 50% 50%)" });
  }, 200);
});

/* =========================================================
   6. BOUCLE
   ========================================================= */
const sm = { nx: 0, ny: 0, p: 0 };
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  if (lenis) lenis.raf(time * 1000);
  const dt = Math.min(dtMs / 1000, 0.05);
  dtNow = dt; clock += dt;
  updateStrokes();
  sm.nx += (mouse.nx - sm.nx) * 0.05; sm.ny += (mouse.ny - sm.ny) * 0.05;
  sm.p += (progress - sm.p) * 0.15;

  // pots : rotation permanente ; au survol, ils s'emballent
  for (const c of cases) {
    c.boost *= 0.97;
    c.phase += c.speed * (1 + c.boost * 4) * dt * motion;
    drawCase(c);
  }

  // scroll : on plonge dans le médaillon central, sa photo grandit jusqu'à remplir la feuille
  const p = sm.p;
  const zoom = (1 + (ZOOM_MAX - 1) * inOut(clamp(p / 0.85, 0, 1))) * (1 + Math.sin(clock * 0.5) * 0.008);
  const follow = 1 - smooth(0.1, 0.6, p);
  const cam = { x: -sm.nx * 26 * follow, y: -sm.ny * 18 * follow, zoom };
  applyCamera(cam);
  drawMotifs(cam);

  const r0 = ROND_CENTRAL * K * zoom, rMax = Math.hypot(fw, fh) / 2 + 20;
  const r = r0 + (rMax - r0) * smooth(0.25, 0.95, p);
  photo.style.width = photo.style.height = 2 * r + "px";
  photo.style.left = fw / 2 + cam.x + "px"; photo.style.top = fh / 2 + cam.y + "px";
});
