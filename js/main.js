/* =========================================================
   Hassan Hajjaj — My Rock Stars
   Le cadre d'étagères : petites cases tout autour de l'écran, un pot en pseudo-3D par case.
   Au milieu, la compo de goat : rouge, motif rouge qui glisse, feuilles aux coins,
   deux oiseaux, nom de l'expo en arabe doré.
   ========================================================= */

const OBJET = "assets/objets/pot-bechar.webp";   // l'objet des cases (changera selon les parties)

const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =========================================================
   1. L'OBJET EN PSEUDO-3D
   La photo du pot est « déroulée » (chaque ligne étirée sur toute la largeur),
   puis réenroulée sur un cylindre qui tourne : 72 images précalculées.
   ========================================================= */
function loadImg(src) { return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }

// prépare un objet cylindrique : texture déroulée + fonction qui dessine une vue à l'angle phi
function cylinder(img, maxW = 120, miroir = false) {  // miroir : dos = étiquette retournée, sans raccord (pour les gros objets)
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
  function render(x, phi) {  // x : contexte d'un canvas de w × h
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      const s = ((i + 0.5) / w) * 2 - 1;
      let th = Math.asin(clamp(s, -1, 1)) + phi;
      th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI;
      const u = miroir || Math.abs(th) <= Math.PI / 2 ? (Math.sin(th) + 1) / 2 : (Math.sin(th - Math.sign(th) * Math.PI) + 1) / 2;
      x.drawImage(tex, Math.min(w - 1, u * w), 0, 1, h, i, 0, 1, h);
    }
    x.globalCompositeOperation = "destination-in"; x.drawImage(srcC, 0, 0);
    x.globalCompositeOperation = "source-atop";
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(0,0,30,.55)"); g.addColorStop(0.18, "rgba(0,0,30,.12)");
    g.addColorStop(0.32, "rgba(255,255,255,.28)"); g.addColorStop(0.42, "rgba(255,255,255,0)");
    g.addColorStop(0.8, "rgba(0,0,30,.18)"); g.addColorStop(1, "rgba(0,0,30,.6)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "source-over";
  }
  return { w, h, render };
}

// petits pots des cases : 72 vues précalculées (petites, donc peu de mémoire)
function cylinderFrames(img, N = 72, maxW = 120) {
  const cyl = cylinder(img, maxW), frames = [];
  for (let f = 0; f < N; f++) {
    const c = document.createElement("canvas"); c.width = cyl.w; c.height = cyl.h;
    cyl.render(c.getContext("2d"), (f / N) * TAU);
    frames.push(c);
  }
  return frames;
}

/* =========================================================
   2. LE CADRE D'ÉTAGÈRES : petites cases, beaucoup de pots
   ========================================================= */
const shelf = $("#shelf");
let cases = [], frames = [], S = 70;

// Optimisation : un seul canvas pour tous les pots (au lieu d'un par case),
// redessiné au plus 30 fois par seconde.
const potsCv = document.createElement("canvas"), potsCtx = potsCv.getContext("2d");
potsCv.className = "pots";
let potsDpr = 1;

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
  potsDpr = Math.min(devicePixelRatio || 1, 2);
  potsCv.width = Math.round(W * potsDpr); potsCv.height = Math.round(H * potsDpr);
  const frag = document.createDocumentFragment();
  rects.forEach(([x, y, w, h], k) => {
    const el = document.createElement("div"); el.className = "case";
    Object.assign(el.style, { left: x + "px", top: y + "px", width: Math.ceil(w) + "px", height: Math.ceil(h) + "px" });
    const box = document.createElement("div"); box.className = "box";
    const sh = document.createElement("div"); sh.className = "shadow";
    box.appendChild(sh); el.appendChild(box); frag.appendChild(el);
    const c = { el, box, x: x + 3, y: y + 3, bw: w - 6, bh: h - 6, k,
      phase: rand(0, 1), speed: rand(0.14, 0.24) * (Math.random() < 0.5 ? -1 : 1), boost: 0, hopY: 0, drop: 0, scaleIn: 1 };
    el.addEventListener("pointerenter", () => {
      c.boost = 2.2;
      const o = { t: 0 };
      gsap.to(o, { t: 1, duration: 0.55, ease: "power1.out", onUpdate() { c.hopY = Math.sin(o.t * Math.PI) * 0.14; } });
    });
    cases.push(c);
  });
  frag.appendChild(potsCv);
  shelf.appendChild(frag);
}

function drawPots() {
  potsCtx.setTransform(1, 0, 0, 1, 0, 0);
  potsCtx.clearRect(0, 0, potsCv.width, potsCv.height);
  for (const c of cases) {
    if (c.scaleIn <= 0) continue;
    const f = frames[Math.floor((((c.phase % 1) + 1) % 1) * frames.length)];
    const ph = c.bh * 0.66, pw = ph * (f.width / f.height);
    const s = c.scaleIn * potsDpr;
    const bx = c.x + c.bw / 2, by = c.y + c.bh * 0.9 - c.hopY * c.bh - c.drop * c.bh;
    potsCtx.setTransform(s, 0, 0, s, bx * potsDpr, by * potsDpr);
    potsCtx.drawImage(f, -pw / 2, -ph, pw, ph);
  }
}

/* =========================================================
   3. LA COMPO DU MILIEU (d'après la capture de goat)
   Le motif rouge glisse sans fin le long de ses bandes ; les deux oiseaux flottent
   en contretemps et se rapprochent quand la souris est au centre ; les feuilles
   respirent dans les coins ; un reflet passe de temps en temps sur le titre doré.
   Optimisation : uniquement des transformations (gérées par la carte graphique).
   ========================================================= */
const fabric = $("#fabric"), motifPlan = $("#motifPlan");
const oG = $(".oiseau.g"), oD = $(".oiseau.d"), titreAr = $(".titre-ar"), reflet = $(".ar-reflet");
const feuilles = [...document.querySelectorAll(".feuille")];
const MOTIF = { tuile: 900, vx: 16, vy: -10, x: 0, y: 0 };
let fondClock = 0;
const mouse = { x: -9999, y: -9999 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });

function layoutCompo() {
  MOTIF.tuile = Math.round(Math.max(fabric.clientWidth, fabric.clientHeight) * 0.85);
  motifPlan.style.setProperty("--tuile", MOTIF.tuile + "px");
  motifPlan.style.width = fabric.clientWidth + 2 * MOTIF.tuile + "px";
  motifPlan.style.height = fabric.clientHeight + 2 * MOTIF.tuile + "px";
}

const sm = { x: 0, y: 0, near: 0 };
function updateCompo(dt) {
  const T = MOTIF.tuile;
  MOTIF.x += MOTIF.vx * dt * motion; MOTIF.y += MOTIF.vy * dt * motion;
  const mx = ((MOTIF.x % T) + T) % T, my = ((MOTIF.y % T) + T) % T;
  motifPlan.style.transform = `translate3d(${mx - T}px, ${my - T}px, 0)`;
  if (!entreeFinie) return;
  // souris : les oiseaux s'approchent l'un de l'autre quand elle est au centre
  const nx = mouse.x > 0 ? clamp(mouse.x / innerWidth - 0.5, -0.5, 0.5) : 0, ny = mouse.y > 0 ? clamp(mouse.y / innerHeight - 0.5, -0.5, 0.5) : 0;
  sm.x += (nx - sm.x) * 0.05; sm.y += (ny - sm.y) * 0.05;
  sm.near += ((1 - Math.min(1, Math.hypot(nx, ny) * 3.2)) * (mouse.x > 0 ? 1 : 0) - sm.near) * 0.05;
  const t = fondClock * motion;
  const w = oG.clientWidth;
  const fy = Math.sin(t * 1.6) * w * 0.025, fr = Math.sin(t * 1.6 + 0.6) * 2.2;
  const gy = Math.sin(t * 1.6 + Math.PI) * w * 0.025, gr = Math.sin(t * 1.6 + Math.PI + 0.6) * 2.2;
  const pull = sm.near * w * 0.05;
  oG.style.transform = `translate3d(${pull + sm.x * 14}px, ${fy + sm.y * 10}px, 0) rotate(${fr - sm.near * 3}deg)`;
  oD.style.transform = `translate3d(${-pull + sm.x * 14}px, ${gy + sm.y * 10}px, 0) rotate(${-gr + sm.near * 3}deg)`;
  // feuilles : respiration lente, chacune à son rythme
  feuilles.forEach((f, i) => {
    const k = 1 + Math.sin(t * 0.9 + i * 1.7) * 0.035;   // le retournement est dans la propriété CSS « scale »
    f.style.transform = `scale(${k}) rotate(${Math.sin(t * 0.7 + i) * 1.5}deg)`;
  });
}
let entreeFinie = false;

/* =========================================================
   4. LES OBJETS 3D DE LA COMPO
   - La grosse canette : même technique que les pots, mais la vue est calculée
     à la volée (aucune image stockée) dans son propre canvas, 30 i/s.
   - Le palmier : dessiné en code (aucun fichier) : tronc en anneaux ombrés,
     palmes en vraie 3D (chaque palme a un angle autour du tronc, on les projette,
     les palmes du fond sont dessinées avant le tronc, celles de devant après).
   ========================================================= */
const canCv = $("#canette"), canCtx = canCv.getContext("2d");
const CAN = { cyl: null, phase: 0, speed: 0.12, boost: 0 };
canCv.addEventListener("pointerenter", () => { CAN.boost = Math.max(CAN.boost, 1.5); });
canCv.addEventListener("click", () => { CAN.boost = 6; gsap.fromTo(canCv, { y: 0 }, { y: -30, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }); });

function layoutCanette(img) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const want = Math.round(canCv.clientWidth * dpr);
  if (!CAN.cyl || CAN.cyl.w !== Math.min(want, img.width)) CAN.cyl = cylinder(img, want, true);
  canCv.width = CAN.cyl.w; canCv.height = CAN.cyl.h;
}
function drawCanette(dt) {
  CAN.boost *= 0.97;
  CAN.phase += CAN.speed * (1 + CAN.boost * 3) * dt * motion;
  CAN.cyl.render(canCtx, CAN.phase * TAU);
}

const palmCv = $("#palmier"), palmCtx = palmCv.getContext("2d");
const PALM = { rot: 0, w: 0, h: 0, dpr: 1, fronds: [] };
for (let i = 0; i < 11; i++) PALM.fronds.push({ a: (i / 11) * TAU + rand(-0.15, 0.15), len: rand(0.85, 1.05), lift: rand(0.25, 0.5), ph: rand(0, TAU) });
let palmBoost = 0;
palmCv.addEventListener("pointerenter", () => { palmBoost = 1; });

function layoutPalmier() {
  PALM.dpr = Math.min(devicePixelRatio || 1, 1.5);
  PALM.w = palmCv.clientWidth; PALM.h = palmCv.clientHeight;
  palmCv.width = Math.round(PALM.w * PALM.dpr); palmCv.height = Math.round(PALM.h * PALM.dpr);
}

function drawPalmier(t) {
  const x = palmCtx, { w, h } = PALM;
  x.setTransform(PALM.dpr, 0, 0, PALM.dpr, 0, 0);
  x.clearRect(0, 0, w, h);
  const sway = Math.sin(t * 0.8) * 0.04 + Math.sin(t * 2.1) * 0.01 * (1 + palmBoost * 4);
  // tronc : courbe de la base vers la couronne
  const bx = w * 0.42, by = h, topX = w * 0.55 + sway * w, topY = h * 0.34;
  const cx1 = w * 0.30, cy1 = h * 0.62;
  const pt = (s) => [(1 - s) * (1 - s) * bx + 2 * (1 - s) * s * cx1 + s * s * topX, (1 - s) * (1 - s) * by + 2 * (1 - s) * s * cy1 + s * s * topY];
  const R = w * 0.052, S = 22;
  const L = Math.min(w, h * 0.55) * 0.62; // longueur des palmes
  // palmes : points 3D projetés (caméra un peu au-dessus)
  const fronds = PALM.fronds.map((f) => {
    const a = f.a + PALM.rot;
    const droop = 0.9 + Math.sin(t * 1.3 + f.ph) * 0.06 * (1 + palmBoost * 3);
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const s = k / 16, r = L * f.len * s;
      const y = L * f.len * (f.lift * s - droop * s * s);  // monte puis retombe
      const X = r * Math.cos(a), Z = r * Math.sin(a);
      pts.push([topX + X, topY - y + Z * 0.32, Z]);
    }
    // largeur visible : la palme vue de face est large, vue par la tranche est fine
    const side = Math.abs(Math.sin(a)) * 0.6 + 0.4;
    return { pts, z: Math.sin(a), side, a };
  }).sort((p, q) => p.z - q.z);

  const drawFrond = (f) => {
    const { pts, side, z } = f;
    const g = Math.round(110 + z * 35);
    x.fillStyle = `rgb(${Math.round(30 + z * 10)}, ${g}, ${Math.round(45 + z * 10)})`;
    x.strokeStyle = "#111"; x.lineWidth = 1.4; x.lineJoin = "round";
    // folioles en dents de scie de chaque côté de la nervure
    const left = [], right = [];
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1;
      const px = -dy / n, py = dx / n, s = k / pts.length;
      const wid = L * 0.16 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.1)), 0.8) * side;
      const tip = k % 2 ? 1 : 0.35;               // dent / creux
      left.push([x1 + px * wid * tip + dx * 0.6, y1 + py * wid * tip + Math.abs(wid) * 0.35 * tip]);
      right.push([x1 - px * wid * tip + dx * 0.6, y1 - py * wid * tip + Math.abs(wid) * 0.35 * tip]);
    }
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    left.forEach(([a, b]) => x.lineTo(a, b));
    for (let k = right.length - 1; k >= 0; k--) x.lineTo(right[k][0], right[k][1]);
    x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); pts.forEach(([a, b]) => x.lineTo(a, b));
    x.strokeStyle = "rgba(10,40,10,.8)"; x.lineWidth = 1.2; x.stroke();
  };

  fronds.filter((f) => f.z < 0).forEach(drawFrond);
  // tronc : anneaux ombrés, du bas vers le haut
  for (let k = 0; k < S; k++) {
    const s0 = k / S, s1 = (k + 1) / S;
    const [x0, y0] = pt(s0), [x1, y1] = pt(s1);
    const r0 = R * (1.25 - s0 * 0.45), r1 = R * (1.25 - s1 * 0.45);
    const gr = x.createLinearGradient(x0 - r0, 0, x0 + r0, 0);
    gr.addColorStop(0, "#4a2a12"); gr.addColorStop(0.35, "#b9824a"); gr.addColorStop(0.55, "#8d5a2b"); gr.addColorStop(1, "#3b200c");
    x.fillStyle = gr; x.strokeStyle = "#111"; x.lineWidth = 1.3;
    x.beginPath();
    x.moveTo(x0 - r0, y0); x.lineTo(x1 - r1 * 1.12, y1 + 2); x.lineTo(x1 + r1 * 1.12, y1 + 2); x.lineTo(x0 + r0, y0);
    x.closePath(); x.fill(); x.stroke();
  }
  // noix de coco
  [[-0.5, 0.2], [0.45, 0.35], [0, 0.55]].forEach(([dx, dy], i) => {
    const a = PALM.rot + i * 2.1, zz = Math.sin(a);
    x.beginPath(); x.arc(topX + Math.cos(a) * R * 1.1 + dx * 2, topY + R * (0.6 + dy) + zz * 3, R * 0.62, 0, TAU);
    x.fillStyle = "#5b3410"; x.fill(); x.strokeStyle = "#111"; x.lineWidth = 1.3; x.stroke();
  });
  fronds.filter((f) => f.z >= 0).forEach(drawFrond);
}

/* =========================================================
   5. LANCEMENT
   ========================================================= */
let started = false;
const motion = reduce ? 0.2 : 1;

(async function init() {
  const img = await loadImg(OBJET);
  frames = cylinderFrames(img);
  buildShelf();
  layoutCompo();
  layoutCanette(img); layoutPalmier();
  window.__img = img;
  await document.fonts.ready;
  document.body.classList.remove("is-loading");

  // les cases s'ouvrent une à une, dans le sens des aiguilles d'une montre, et les pots tombent dedans
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.012 });
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "power2.out", delay: 0.35 + i * 0.012 }));

  // la compo : le motif s'ouvre depuis le centre, les feuilles poussent depuis les coins,
  // les deux oiseaux arrivent de chaque côté et se rejoignent, puis le titre doré se dévoile
  const tl = gsap.timeline({ delay: 0.6, onComplete() { entreeFinie = true; } });
  tl.fromTo(motifPlan, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power1.out" }, 0)
    .from(feuilles, { scale: 0, rotation: (i) => (i % 2 ? 25 : -25), duration: 1.1, ease: "expo.out", stagger: 0.1}, 0.3)
    .from(oG, { x: () => -innerWidth * 0.45, y: 60, rotation: -25, opacity: 0, duration: 1.6, ease: "expo.out" }, 0.5)
    .from(oD, { x: () => innerWidth * 0.45, y: 60, rotation: 25, opacity: 0, duration: 1.6, ease: "expo.out" }, 0.5)
    .fromTo(titreAr, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", duration: 1.2, ease: "power3.inOut" }, 1.4)  // de droite à gauche, comme on lit l'arabe
    .from(palmCv, { scaleY: 0, transformOrigin: "50% 100%", duration: 1.4, ease: "expo.out" }, 0.4)
    .from(canCv, { y: -120, opacity: 0, duration: 1.1, ease: "power3.out" }, 0.9)
    .from(".titre-fr", { opacity: 0, letterSpacing: "0.8em", duration: 1.2, ease: "power2.out" }, 1.9);
  // un reflet passe sur le métal toutes les 6 secondes
  gsap.fromTo(reflet, { "--reflet": "160%" }, { "--reflet": "-160%", duration: 1.6, ease: "power2.inOut", repeat: -1, repeatDelay: 4.5, delay: 3 });
  started = true;
})();

addEventListener("resize", () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { buildShelf(); layoutCompo(); layoutCanette(window.__img); layoutPalmier(); }, 200); });

/* boucle : pots redessinés à 30 i/s max ; le reste = simples transformations */
let acc30 = 1;
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  const dt = Math.min(dtMs / 1000, 0.05);
  fondClock += dt; acc30 += dt;
  for (const c of cases) {
    c.boost *= 0.97;
    c.phase += c.speed * (1 + c.boost * 4) * dt * motion;
  }
  palmBoost *= 0.98;
  PALM.rot += (0.12 + palmBoost * 0.5) * dt * motion;   // le palmier tourne lentement sur lui-même
  if (acc30 >= 1 / 31) { drawPots(); drawCanette(acc30); drawPalmier(fondClock * motion); acc30 = 0; }
  updateCompo(dt);
});
