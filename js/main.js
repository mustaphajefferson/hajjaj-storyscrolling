/* =========================================================
   Hassan Hajjaj — My Rock Stars
   Le cadre d'étagères : petites cases tout autour de l'écran, un pot en pseudo-3D par case.
   Derrière, le fond de disques de goat : chaque anneau est séparé et tourne dans son sens.
   Au milieu, le tableau : son cadre recoloré, le motif rouge qui défile dedans, la photo au centre.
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
   3. LE FOND DE DISQUES
   Les disques de goat ont leur centre hors cadre (en haut à gauche). Chaque anneau
   (entre deux bandes crème) est un calque à part : assets/fond/anneau-N.svg.
   Pour qu'un anneau puisse tourner sans laisser de trou, on garde la plus grande part
   de l'anneau entièrement dans le dessin, puis on la répète tout autour du centre en
   miroir (part, part retournée, part, …) : les raccords sont invisibles.
   ========================================================= */
const FOND = "assets/fond/";
const fabric = $("#fabric"), fcv = $("#disques"), fctx = fcv.getContext("2d");
let DISQ = null, anneaux = [], fw = 0, fh = 0, FS = 1, FO = { x: 0, y: 0 }, fdpr = 1, fondClock = 0;

// plus grand arc [a, b] (radians) où l'anneau [lo, hi] est entièrement dans le dessin
function arcLibre(lo, hi) {
  const { cx, cy, size } = DISQ;
  let best = [0, 0], cur = null;
  for (let t = 0; t <= 90; t += 0.1) {
    const a = t * Math.PI / 180;
    let ok = true;
    for (let j = 0; j <= 8 && ok; j++) {
      const r = lo + (hi - lo) * j / 8, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      if (x < 0 || x > size || y < 0 || y > size) ok = false;
    }
    if (ok) { if (!cur) cur = [a, a]; cur[1] = a; if (cur[1] - cur[0] > best[1] - best[0]) best = [...cur]; } else cur = null;
  }
  return best;
}

function layoutFond() {
  fw = fabric.clientWidth; fh = fabric.clientHeight;
  fdpr = Math.min(devicePixelRatio || 1, 1.25); // optimisation : le fond n'a pas besoin de la pleine définition
  fcv.width = Math.round(fw * fdpr); fcv.height = Math.round(fh * fdpr);
  FS = Math.max(fw, fh) / DISQ.size;                       // le dessin couvre toute la feuille
  FO = { x: (fw - DISQ.size * FS) / 2, y: (fh - DISQ.size * FS) / 2 };
  // angles visibles depuis le centre des disques
  const pts = [[0, 0], [fw, 0], [0, fh], [fw, fh]].map(([x, y]) => Math.atan2((y - FO.y) / FS - DISQ.cy, (x - FO.x) / FS - DISQ.cx));
  DISQ.vue = [Math.min(...pts), Math.max(...pts)];
  const q = FS * fdpr;
  for (const A of anneaux) {
    const { cx, cy, size } = DISQ;
    let [a, b] = A.libre;
    const fixe = b - a < 0.06;
    let x0 = 0, y0 = 0, x1 = size, y1 = size;
    if (!fixe) {
      // part de 180/n degrés, centrée dans l'arc libre
      const n = Math.ceil(Math.PI / (b - a)), D = Math.PI / n, m = (a + b) / 2;
      a = m - D / 2; b = m + D / 2;
      Object.assign(A, { n, D, a });
      const ov = 0.002; // léger recouvrement aux raccords
      const xs = [], ys = [];
      for (let k = 0; k <= 12; k++) for (const r of [A.lo, A.hi]) {
        const t = a - ov + (D + 2 * ov) * k / 12; xs.push(cx + r * Math.cos(t)); ys.push(cy + r * Math.sin(t));
      }
      x0 = Math.max(0, Math.floor(Math.min(...xs))); y0 = Math.max(0, Math.floor(Math.min(...ys)));
      x1 = Math.min(size, Math.ceil(Math.max(...xs))); y1 = Math.min(size, Math.ceil(Math.max(...ys)));
      A.ov = ov;
    }
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round((x1 - x0) * q)); c.height = Math.max(1, Math.round((y1 - y0) * q));
    const x = c.getContext("2d");
    x.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    x.drawImage(A.img, 0, 0, size, size);
    if (!fixe) { // on ne garde que la part
      x.globalCompositeOperation = "destination-in";
      x.beginPath();
      x.arc(cx, cy, A.hi + 1, a - A.ov, a + A.D + A.ov);
      x.arc(cx, cy, Math.max(0, A.lo - 1), a + A.D + A.ov, a - A.ov, true);
      x.closePath(); x.fill();
    }
    Object.assign(A, { part: c, box: [x0, y0, x1 - x0, y1 - y0], fixe });
  }
}

function drawFond() {
  const { cx, cy } = DISQ;
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, fcv.width, fcv.height);
  const base = new DOMMatrix().scale(fdpr).translate(FO.x, FO.y).scale(FS);
  const [v0, v1] = DISQ.vue;
  for (const A of anneaux) {
    if (A.alpha <= 0) continue;
    fctx.globalAlpha = Math.min(1, A.alpha);
    const [bx, by, bw, bh] = A.box;
    if (A.fixe) {
      fctx.setTransform(base.translate(cx, cy).rotate(A.rot * 0).translate(-cx, -cy));
      fctx.drawImage(A.part, bx, by, bw, bh);
      continue;
    }
    const rot = A.rot * Math.PI / 180;
    for (let m = 0; m < A.n; m++) {
      for (const miroir of [0, 1]) {
        // angle couvert par cette copie
        let s = A.a + rot + (2 * m + miroir) * A.D;
        s = v0 + ((((s - v0 + A.D) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - A.D;
        if (s > v1 + 0.01 || s + A.D < v0 - 0.01) continue;
        let M = base.translate(cx, cy).rotate((rot + 2 * m * A.D) * 180 / Math.PI);
        if (miroir) { // symétrie par rapport au bord de la part
          const be = 2 * (A.a + A.D);
          M = M.multiply(new DOMMatrix([Math.cos(be), Math.sin(be), Math.sin(be), -Math.cos(be), 0, 0]));
        }
        fctx.setTransform(M.translate(-cx, -cy));
        fctx.drawImage(A.part, bx, by, bw, bh);
      }
    }
  }
  fctx.globalAlpha = 1;
}

/* =========================================================
   4. LE TABLEAU DU MILIEU
   Le motif rouge est une tuile sans raccord : on le fait glisser en continu
   dans le sens de ses bandes (un plan plus grand d'une tuile, décalé modulo la tuile).
   ========================================================= */
const tableau = $("#tableau"), motifPlan = $("#motifPlan"), photo = $("#photo");
const MOTIF = { tuile: 420, vx: 22, vy: -14, x: 0, y: 0, boost: 0 };   // px/s, le long des bandes
let survolTableau = false;
tableau.addEventListener("pointerenter", () => { survolTableau = true; });
tableau.addEventListener("pointerleave", () => { survolTableau = false; });

function layoutTableau() {
  const box = tableau.parentElement;
  const ratio = 576.09 / 845.79;
  const h = Math.min(box.clientHeight * 0.8, box.clientWidth * 0.6 / ratio);
  tableau.style.height = h + "px";
  MOTIF.tuile = Math.round(h * 0.62);
  motifPlan.style.setProperty("--tuile", MOTIF.tuile + "px");
  const inner = motifPlan.parentElement;
  motifPlan.style.width = inner.clientWidth + 2 * MOTIF.tuile + "px";
  motifPlan.style.height = inner.clientHeight + 2 * MOTIF.tuile + "px";
}

function updateTableau(dt) {
  MOTIF.boost += ((survolTableau ? 1 : 0) - MOTIF.boost) * 0.05;
  const k = (1 + MOTIF.boost * 3) * motion * MOTIF.tuile / 420;
  MOTIF.x += MOTIF.vx * k * dt; MOTIF.y += MOTIF.vy * k * dt;
  const T = MOTIF.tuile, mx = ((MOTIF.x % T) + T) % T, my = ((MOTIF.y % T) + T) % T;
  motifPlan.style.transform = `translate3d(${mx - T}px, ${my - T}px, 0)`;
  // le tableau s'incline vers la souris ; l'acrobate garde son équilibre
  const nx = mouse.x > 0 ? clamp(mouse.x / innerWidth - 0.5, -0.5, 0.5) : 0, ny = mouse.y > 0 ? clamp(mouse.y / innerHeight - 0.5, -0.5, 0.5) : 0;
  tilt.x += (nx - tilt.x) * 0.06; tilt.y += (ny - tilt.y) * 0.06;
  gsap.set(tableau, { rotationY: tilt.x * 14, rotationX: -tilt.y * 10 });
  const sway = Math.sin(fondClock * 1.3) * 0.7 + Math.sin(fondClock * 3.1) * 0.2 - tilt.x * 1.5;
  gsap.set(photo, { rotation: sway * motion, z: 40 });
}
const tilt = { x: 0, y: 0 };

/* =========================================================
   5. LANCEMENT
   ========================================================= */
let started = false, fabRect = { left: 0, top: 0, right: 0, bottom: 0 };
const majRect = () => { fabRect = fabric.getBoundingClientRect(); };
const motion = reduce ? 0.2 : 1;
const mouse = { x: -9999, y: -9999 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });

(async function init() {
  const [img, meta] = await Promise.all([loadImg(OBJET), fetch(FOND + "disques.json").then((r) => r.json())]);
  DISQ = meta;
  const imgs = await Promise.all(meta.anneaux.map((_, k) => loadImg(FOND + "anneau-" + k + ".svg")));
  anneaux = meta.anneaux.map(([lo, hi], k) => ({
    k, lo, hi, img: imgs[k], libre: arcLibre(lo, hi),
    // idle : sens alternés, vitesses toutes différentes (°/s)
    vit: (k % 2 ? -1 : 1) * [1.1, 2.3, 1.5, 0.9, 1.9, 1.2, 2.6, 1.4, 0.8][k % 9],
    rot: 0, idle: 0, entree: 0, alpha: 0, boost: 0,
  }));
  frames = cylinderFrames(img);
  buildShelf();
  layoutFond();
  layoutTableau();
  majRect();
  document.body.classList.remove("is-loading");

  // les cases s'ouvrent une à une, dans le sens des aiguilles d'une montre, et les pots tombent dedans
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.012 });
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "bounce.out", delay: 0.35 + i * 0.012 }));

  // entrée des disques : les anneaux arrivent un par un depuis le centre, chacun en tournant
  // dans son sens (comme une combinaison de coffre-fort), puis se calent et continuent en idle
  anneaux.forEach((A, i) => {
    A.entree = (A.vit > 0 ? -1 : 1) * (70 + i * 12);
    gsap.to(A, { alpha: 1, duration: 0.35, delay: 0.3 + i * 0.13, ease: "power1.in" });
    gsap.to(A, { entree: 0, duration: 2.2, delay: 0.3 + i * 0.13, ease: "expo.out" });
  });
  // le tableau arrive : il bascule vers nous, le motif s'ouvre depuis le centre, l'acrobate tombe sur sa caisse
  // le tableau glisse depuis la droite, le motif monte depuis le bas du cadre, l'acrobate apparaît sur sa caisse (sans rebond)
  gsap.set(photo, { xPercent: -50 });
  gsap.from(tableau, { x: 160, autoAlpha: 0, duration: 1.5, delay: 0.9, ease: "expo.out" });
  gsap.fromTo(motifPlan.parentElement, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.1, delay: 1.3, ease: "power3.inOut" });
  gsap.from(photo, { y: 40, autoAlpha: 0, duration: 1.0, delay: 1.9, ease: "power2.out" });
  started = true;
})();

addEventListener("resize", () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { buildShelf(); if (DISQ) layoutFond(); layoutTableau(); majRect(); }, 200); });

/* boucle : pots et anneaux tournent en permanence ; près de la souris, ça s'emballe.
   Optimisation : pots et disques (les deux gros canvas) sont redessinés à 30 i/s max ;
   le motif et la photo (simples transformations, gérées par la carte graphique) à pleine vitesse. */
let acc30 = 1;
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  const dt = Math.min(dtMs / 1000, 0.05);
  fondClock += dt; acc30 += dt;
  for (const c of cases) {
    c.boost *= 0.97;
    c.phase += c.speed * (1 + c.boost * 4) * dt * motion;
  }
  const fr = fabRect;
  const mr = Math.hypot((mouse.x - fr.left - FO.x) / FS - DISQ.cx, (mouse.y - fr.top - FO.y) / FS - DISQ.cy);
  const dedans = mouse.x > fr.left && mouse.x < fr.right && mouse.y > fr.top && mouse.y < fr.bottom;
  for (const A of anneaux) {
    const mid = (A.lo + A.hi) / 2, w = (A.hi - A.lo);
    const near = dedans ? Math.max(0, 1 - Math.abs(mr - mid) / (w * 1.2)) : 0;
    A.boost += (near - A.boost) * 0.06;
    A.idle += A.vit * (1 + A.boost * 6) * dt * motion;
    A.rot = A.idle + A.entree;
  }
  if (acc30 >= 1 / 31) { acc30 = 0; drawPots(); drawFond(); }
  updateTableau(dt);
});
