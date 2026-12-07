/* =========================================================
   Hassan Hajjaj — My Rock Stars
   1. Le cadre d'étagères : des cases autour de l'écran, un objet en pseudo-3D par case.
   2. La feuille : le wax de goat, découpé en calques. Les tracés se dessinent de A à B,
      les médaillons et les fleurs se construisent pièce par pièce, puis tout vit en idle.
   ========================================================= */

const OBJET = "assets/objets/pot-bechar.webp"; // l'objet des cases (changera selon les parties)
const WAX = { w: 2500, h: 1600 };
// positions dans la compo de goat (tuile 1250 × 800, répétée 2 × 2)
const MEDAILLONS = [];
for (const x of [0, 1250, 2500]) for (const y of [0, 800, 1600]) MEDAILLONS.push([x, y]);
const FLEURS = [[625, 400], [1875, 400], [625, 1200], [1875, 1200]];
const MED_SIZE = 600, FLEUR_SIZE = 489.4;

const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5; });

/* =========================================================
   1. L'OBJET EN PSEUDO-3D
   On « déroule » la photo du pot (chaque ligne étirée sur toute la largeur = texture du cylindre),
   puis on la réenroule sur un cylindre qui tourne. 72 images précalculées.
   ========================================================= */
function loadImg(src) { return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }

function cylinderFrames(img, N = 72) {
  const w = img.width, h = img.height;
  const srcC = document.createElement("canvas"); srcC.width = w; srcC.height = h;
  const sx = srcC.getContext("2d"); sx.drawImage(img, 0, 0);
  const data = sx.getImageData(0, 0, w, h).data;
  // texture déroulée : chaque ligne, de son bord gauche à son bord droit, étirée sur w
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
      const s = ((i + 0.5) / w) * 2 - 1;               // position sur la silhouette (-1 → 1)
      let th = Math.asin(Math.max(-1, Math.min(1, s))) + phi;
      th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI; // ramené dans [-π, π]
      let u;
      if (Math.abs(th) <= Math.PI / 2) u = (Math.sin(th) + 1) / 2;        // face avant
      else u = (Math.sin(th - Math.sign(th) * Math.PI) + 1) / 2;           // dos : la même étiquette, lisible (raccord caché sur la tranche)
      x.drawImage(tex, Math.min(w - 1, u * w), 0, 1, h, i, 0, 1, h);
    }
    // on garde la silhouette exacte du pot
    x.globalCompositeOperation = "destination-in"; x.drawImage(img, 0, 0);
    // modelé : bords sombres, reflet fixe (la lumière ne tourne pas avec le pot)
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
   2. LE CADRE D'ÉTAGÈRES
   ========================================================= */
const shelf = $("#shelf");
let cases = [], frames = [], S = 120;

function buildShelf() {
  shelf.innerHTML = ""; cases = [];
  const W = innerWidth, H = innerHeight;
  S = Math.round(Math.max(64, Math.min(150, Math.min(W, H) / 6.2)));
  document.documentElement.style.setProperty("--case", S + "px");
  const n = Math.max(3, Math.round(W / (S * 0.82))), cw = W / n;
  const m = Math.max(1, Math.round((H - 2 * S) / (S * 1.05))), chh = (H - 2 * S) / m;
  const rects = [];
  for (let i = 0; i < n; i++) rects.push([i * cw, 0, cw, S]);                 // haut, gauche → droite
  for (let j = 0; j < m; j++) rects.push([W - S, S + j * chh, S, chh]);       // droite, haut → bas
  for (let i = n - 1; i >= 0; i--) rects.push([i * cw, H - S, cw, S]);        // bas, droite → gauche
  for (let j = m - 1; j >= 0; j--) rects.push([0, S + j * chh, S, chh]);      // gauche, bas → haut
  const dpr = Math.min(devicePixelRatio || 1, 2);
  rects.forEach(([x, y, w, h], k) => {
    const el = document.createElement("div"); el.className = "case";
    Object.assign(el.style, { left: x + "px", top: y + "px", width: Math.ceil(w) + "px", height: Math.ceil(h) + "px" });
    const box = document.createElement("div"); box.className = "box";
    const sh = document.createElement("div"); sh.className = "shadow";
    const cv = document.createElement("canvas");
    box.append(sh, cv); el.appendChild(box); shelf.appendChild(el);
    const bw = w - 10, bh = h - 10;
    cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
    const c = { el, box, cv, ctx: cv.getContext("2d"), bw, bh, dpr, k,
      phase: rand(0, 1), speed: rand(0.12, 0.2) * (Math.random() < 0.5 ? -1 : 1), boost: 0, hop: 0 };
    el.addEventListener("pointerenter", () => {
      c.boost = 2.2;
      gsap.fromTo(c, { hop: 0 }, { hop: 1, duration: 0.6, ease: "power1.out", onUpdate() { c.hopY = Math.sin(c.hop * Math.PI) * 0.12; } });
    });
    cases.push(c);
  });
}

function drawCase(c) {
  if (!frames.length) return;
  const { ctx, cv, bw, bh, dpr } = c;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const f = frames[Math.floor((((c.phase % 1) + 1) % 1) * frames.length)];
  const ph = bh * 0.74, pw = ph * (f.width / f.height);
  const scaleIn = c.scaleIn ?? 1;
  const x = (bw - pw) / 2, y = bh * 0.9 - ph - (c.hopY || 0) * bh - (c.drop || 0) * bh;
  ctx.save(); ctx.scale(dpr, dpr);
  ctx.translate(x + pw / 2, y + ph); ctx.scale(scaleIn, scaleIn);
  ctx.drawImage(f, -pw / 2, -ph, pw, ph);
  ctx.restore();
}

/* =========================================================
   3. LA FEUILLE DE WAX
   ========================================================= */
const fabric = $("#fabric"), wax = $("#wax"), ground = $("#ground"), linesEl = $("#lines");
const motifs = []; // médaillons + fleurs (rotation idle)

function fitWax() {
  const iw = fabric.clientWidth, ih = fabric.clientHeight;
  const s = Math.max(iw / WAX.w, ih / WAX.h) * 1.04;
  wax.dataset.s = s;
  gsap.set(wax, { scale: s, x: -WAX.w * s / 2, y: -WAX.h * s / 2 });
}

function addMotif(svgText, cx, cy, size, kind) {
  const d = document.createElement("div"); d.className = "motif " + kind;
  Object.assign(d.style, { left: cx - size / 2 + "px", top: cy - size / 2 + "px", width: size + "px", height: size + "px" });
  d.innerHTML = svgText; wax.appendChild(d);
  const m = { el: d, cx, cy, kind, a: 0, v: 0, base: (kind === "fleur" ? 5 : 3.2) * (motifs.length % 2 ? -1 : 1), breathe: rand(0, TAU) };
  motifs.push(m);
  return m;
}

/* ---------- animation « pièce par pièce » des éléments d'un motif ---------- */
const pieces = []; // { el, orig, px, py, start, dur, rot }
let clock = 0;
function prepPieces(m, t0, mode) {
  const svg = m.el.querySelector("svg");
  const leaves = [...svg.querySelectorAll("path, circle, ellipse, polygon, rect")].filter((e) => !e.closest("clipPath, defs"));
  const box = m.el.getBoundingClientRect();
  const fr = fabric.getBoundingClientRect();
  if (box.right < fr.left || box.left > fr.right || box.bottom < fr.top || box.top > fr.bottom) return; // hors champ : rien à animer
  const ccx = box.left + box.width / 2, ccy = box.top + box.height / 2, R = box.width / 2;
  leaves.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return;
    const dx = r.left + r.width / 2 - ccx, dy = r.top + r.height / 2 - ccy;
    const rad = Math.min(1, Math.hypot(dx, dy) / R), ang = ((Math.atan2(dy, dx) + Math.PI / 2 + TAU) % TAU) / TAU;
    // pivot dans le repère du parent
    const bb = el.getBBox();
    let px = bb.x + bb.width / 2, py = bb.y + bb.height / 2;
    const orig = el.getAttribute("transform") || "";
    const tl = el.transform.baseVal.consolidate();
    if (tl) { const mm = tl.matrix; const qx = mm.a * px + mm.c * py + mm.e, qy = mm.b * px + mm.d * py + mm.f; px = qx; py = qy; }
    const start = mode === "fleur" ? t0 + ang * 0.7 + rad * 0.35 : t0 + rad * 0.95 + ang * 0.3;
    pieces.push({ el, orig, px, py, start, dur: mode === "fleur" ? 0.55 : 0.45, rot: mode === "fleur" ? -70 : -30, done: false });
    el.setAttribute("transform", `translate(${px} ${py}) scale(0) translate(${-px} ${-py}) ${orig}`);
  });
}
const backOut = (p, s = 2.2) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
function updatePieces() {
  for (const p of pieces) {
    if (p.done) continue;
    const k = (clock - p.start) / p.dur;
    if (k <= 0) continue;
    if (k >= 1) { p.done = true; p.orig ? p.el.setAttribute("transform", p.orig) : p.el.removeAttribute("transform"); continue; }
    const s = backOut(k), a = p.rot * (1 - Math.min(1, k * 1.2));
    p.el.setAttribute("transform", `translate(${p.px} ${p.py}) rotate(${a}) scale(${s}) translate(${-p.px} ${-p.py}) ${p.orig}`);
  }
}

/* ---------- tracés dessinés de A à B ---------- */
const strokes = [];
function prepLines(t0) {
  const paths = [...linesEl.querySelectorAll("path, polygon")].filter((e) => !e.closest("clipPath, defs"));
  paths.forEach((p) => {
    let L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
    if (!L) return;
    const bb = p.getBBox();
    const dist = Math.hypot(bb.x + bb.width / 2 - 1250, bb.y + bb.height / 2 - 800) / 1480;
    Object.assign(p.style, { fillOpacity: 0, stroke: "#000026", strokeWidth: 3.4, strokeLinecap: "round", strokeDasharray: `${L} ${L}`, strokeDashoffset: L });
    strokes.push({ p, L, start: t0 + dist * 1.3 + rand(0, 0.25), dur: rand(0.9, 1.4), done: false });
  });
}
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
function updateStrokes() {
  for (const s of strokes) {
    if (s.done) continue;
    const k = (clock - s.start) / s.dur;
    if (k <= 0) continue;
    if (k >= 1) { s.done = true; Object.assign(s.p.style, { fillOpacity: 1, stroke: "none", strokeDasharray: "", strokeDashoffset: "" }); continue; }
    // la moitié du contour = un bord du trait, de A à B
    s.p.style.strokeDashoffset = s.L - ease(k) * (s.L / 2);
  }
}

/* =========================================================
   4. LANCEMENT
   ========================================================= */
let started = false, t0 = 0;
(async function init() {
  const [img, linesSvg, medSvg, flowerSvg] = await Promise.all([
    loadImg(OBJET),
    fetch("assets/home/wax/lines.svg").then((r) => r.text()),
    fetch("assets/home/wax/medallion.svg").then((r) => r.text()),
    fetch("assets/home/wax/flower.svg").then((r) => r.text()),
  ]);
  frames = cylinderFrames(img);
  buildShelf();
  linesEl.innerHTML = linesSvg;
  MEDAILLONS.forEach(([x, y]) => addMotif(medSvg, x, y, MED_SIZE, "medaillon"));
  FLEURS.forEach(([x, y]) => addMotif(flowerSvg, x, y, FLEUR_SIZE, "fleur"));
  fitWax();
  document.body.classList.remove("is-loading");

  // --- chorégraphie d'entrée ---
  // a. les cases s'ouvrent une à une, dans le sens des aiguilles d'une montre
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.022 });
  // b. les pots tombent dans leur case
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "bounce.out", delay: 0.35 + i * 0.022 }));
  // c. le fond jaune s'ouvre depuis le centre
  gsap.to(ground, { clipPath: "circle(75% at 50% 50%)", duration: 1.1, ease: "power3.inOut", delay: 0.3 });
  // d. tracés, médaillons (anneau par anneau), fleurs (pétale par pétale)
  prepLines(1.0);
  motifs.forEach((m) => {
    const d = Math.hypot(m.cx - 1250, m.cy - 800) / 1480;
    prepPieces(m, m.kind === "fleur" ? 1.9 + d * 0.5 : 1.3 + d * 0.7, m.kind);
  });
  started = true;
})();

addEventListener("resize", () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { buildShelf(); fitWax(); }, 200); });

/* =========================================================
   5. BOUCLE : idle + souris
   ========================================================= */
const sm = { nx: 0, ny: 0 };
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  const dt = Math.min(dtMs / 1000, 0.05);
  clock += dt;
  updateStrokes(); updatePieces();
  sm.nx += (mouse.nx - sm.nx) * 0.05; sm.ny += (mouse.ny - sm.ny) * 0.05;
  const k = reduce ? 0.2 : 1;

  // pots : rotation permanente ; au survol, ils s'emballent
  cases.forEach((c) => {
    c.boost *= 0.97;
    c.phase += (c.speed * (1 + c.boost * 4)) * dt * k;
    drawCase(c);
  });

  // la feuille respire et suit un peu la souris
  const s = parseFloat(wax.dataset.s || 1);
  const breathe = 1 + Math.sin(clock * 0.5) * 0.008;
  gsap.set(wax, { scale: s * breathe, x: -WAX.w * s * breathe / 2 - sm.nx * 26, y: -WAX.h * s * breathe / 2 - sm.ny * 18 });

  // médaillons et fleurs : tournent en permanence (sens alternés) ; près du curseur, ils accélèrent
  motifs.forEach((m) => {
    if (clock < 2.6) return; // on attend qu'ils soient construits
    const r = m.el.getBoundingClientRect();
    const d = Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - (r.top + r.height / 2));
    const near = Math.max(0, 1 - d / (r.width * 0.75));
    m.v += ((m.base * (1 + near * 9)) - m.v) * 0.06;
    m.a += m.v * dt * k;
    const sc = m.kind === "fleur" ? 1 + Math.sin(clock * 1.3 + m.breathe) * 0.035 + near * 0.06 : 1 + near * 0.04;
    m.el.style.transform = `rotate(${m.a}deg) scale(${sc})`;
  });
});
