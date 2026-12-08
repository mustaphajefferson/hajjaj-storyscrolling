/* =========================================================
   Hassan Hajjaj — My Rock Stars
   Le cadre d'étagères : petites cases tout autour de l'écran, un pot en pseudo-3D par case.
   Au milieu (TEST) : la boutique-souk en 3D, dont on fait le tour au scroll.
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
   3. TEST : LA BOUTIQUE-SOUK EN 3D
   Une vraie pièce en CSS 3D (aucune librairie, aucune 3D lourde) : 4 murs, un sol, un plafond.
   On est debout au milieu. Le scroll fait tourner la caméra d'un mur à l'autre,
   avec une pause face à chaque mur ; la souris fait regarder un peu autour.
   Seul le mur de l'épicerie a un canvas animé, redessiné seulement quand il est visible.
   ========================================================= */
const fabric = $("#fabric"), souk = $("#souk"), camera = $("#camera");
const etag = $("#etageres"), etagCtx = etag.getContext("2d");
const tapis = [...document.querySelectorAll(".tapis")], mOiseaux = $(".m-oiseaux");
const mouse = { x: -9999, y: -9999 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
const ROOM = { P: 600, D: 900, H: 900 };
let fondClock = 0;

function layoutSouk() {
  const fw = fabric.clientWidth, fh = fabric.clientHeight;
  ROOM.P = fw * 0.36; ROOM.D = Math.max(fw, fh * 1.2) * 0.72; ROOM.H = fh * ROOM.D / ROOM.P * 0.74; // grand angle : on voit sol, plafond et murs voisins
  const r = document.documentElement.style;
  souk.style.setProperty("--P", ROOM.P + "px");
  fabric.style.setProperty("--D", ROOM.D + "px"); fabric.style.setProperty("--H", ROOM.H + "px");
  // étagères de l'épicerie
  const W = Math.round(ROOM.D * 2), H = Math.round(ROOM.H), dpr = Math.min(devicePixelRatio || 1, 1.25);
  etag.width = Math.round(W * dpr); etag.height = Math.round(H * dpr);
  ETAG.dpr = dpr; ETAG.W = W; ETAG.H = H;
  ETAG.pots = [];
  const rows = 4, top = H * 0.1, rowH = (H * 0.84) / rows;
  for (let r0 = 0; r0 < rows; r0++) {
    const ph = rowH * 0.62, pw = ph * 0.53, n = Math.floor((W * 0.92) / (pw * 1.35));
    for (let k = 0; k < n; k++) ETAG.pots.push({ x: W * 0.04 + (k + 0.5) * (W * 0.92 / n), y: top + (r0 + 1) * rowH - rowH * 0.12, h: ph,
      phase: rand(0, 1), speed: rand(0.1, 0.22) * (Math.random() < 0.5 ? -1 : 1) });
  }
  ETAG.rows = rows; ETAG.top = top; ETAG.rowH = rowH;
}
const ETAG = { pots: [] };

function drawEtageres(dt) {
  const x = etagCtx, { W, H, dpr, rows, top, rowH } = ETAG;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  // planches
  for (let r0 = 0; r0 < rows; r0++) {
    const y = top + (r0 + 1) * rowH - rowH * 0.12;
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(W * 0.02, y, W * 0.96, rowH * 0.09);
    const g = x.createLinearGradient(0, y - rowH * 0.02, 0, y + rowH * 0.07);
    g.addColorStop(0, "#e9c25a"); g.addColorStop(1, "#9c6f1c");
    x.fillStyle = g; x.fillRect(W * 0.02, y - rowH * 0.02, W * 0.96, rowH * 0.06);
  }
  for (const p of ETAG.pots) {
    p.phase += p.speed * dt * motion;
    const f = frames[Math.floor((((p.phase % 1) + 1) % 1) * frames.length)];
    const pw = p.h * (f.width / f.height);
    x.drawImage(f, p.x - pw / 2, p.y - rowH * 0.02 - p.h, pw, p.h);
  }
}

// scroll : un mur par quart de tour, avec une pause face à chaque mur
let scrollP = 0, smP = 0;
function lireScroll() { const max = document.documentElement.scrollHeight - innerHeight; scrollP = max > 0 ? scrollY / max : 0; }
addEventListener("scroll", lireScroll, { passive: true });
const look = { x: 0, y: 0 }, cam = { intro: 0 };

function updateSouk(dt) {
  smP += (scrollP - smP) * Math.min(1, dt * 4);
  const s = smP * 4, i = Math.floor(s), f = s - i;
  const step = (v) => { const t = clamp((v - 0.3) / 0.7, 0, 1); return t * t * (3 - 2 * t); };
  const yaw = 90 * (i + step(f)) + cam.intro;
  const nx = mouse.x > 0 ? clamp(mouse.x / innerWidth - 0.5, -0.5, 0.5) : 0, ny = mouse.y > 0 ? clamp(mouse.y / innerHeight - 0.5, -0.5, 0.5) : 0;
  look.x += (nx - look.x) * 0.05; look.y += (ny - look.y) * 0.05;
  const t = fondClock * motion;
  const breathe = Math.sin(t * 0.6) * 0.6;
  camera.style.transform = `translateZ(${ROOM.P}px) rotateX(${-look.y * 14 + breathe * 0.5}deg) rotateY(${yaw + look.x * 22}deg)`;
  // mur visible ? (pour ne redessiner l'épicerie que quand on la voit)
  const yw = ((yaw % 360) + 360) % 360;
  ETAG.visible = yw < 80 || yw > 280;
  // tapis qui se balancent, oiseaux qui flottent
  tapis.forEach((el, k) => { el.style.transform = `rotateX(${Math.sin(t * 1.1 + k * 1.3) * 3}deg) rotateZ(${Math.sin(t * 0.8 + k) * 0.8}deg)`; });
  mOiseaux.style.transform = `translate(-50%, ${-55 + Math.sin(t * 1.4) * 2}%) scale(${1 + Math.sin(t * 0.9) * 0.015})`;
}

/* =========================================================
   4. LANCEMENT
   ========================================================= */
let started = false;
const motion = reduce ? 0.2 : 1;

(async function init() {
  const img = await loadImg(OBJET);
  frames = cylinderFrames(img);
  buildShelf();
  layoutSouk();
  lireScroll();
  document.body.classList.remove("is-loading");
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.012 });
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "power2.out", delay: 0.35 + i * 0.012 }));
  // entrée : on arrive dans la pièce en pivotant, depuis le noir
  gsap.fromTo(souk, { opacity: 0 }, { opacity: 1, duration: 1.4, delay: 0.4, ease: "power1.out" });
  gsap.fromTo(cam, { intro: -70 }, { intro: 0, duration: 2.6, delay: 0.4, ease: "expo.out" });
  started = true;
})();

addEventListener("resize", () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { buildShelf(); layoutSouk(); lireScroll(); }, 200); });

/* boucle : pots du cadre et de l'épicerie à 30 i/s max ; la pièce = simples transformations */
let acc30 = 1;
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  const dt = Math.min(dtMs / 1000, 0.05);
  fondClock += dt; acc30 += dt;
  for (const c of cases) {
    c.boost *= 0.97;
    c.phase += c.speed * (1 + c.boost * 4) * dt * motion;
  }
  updateSouk(dt);
  if (acc30 >= 1 / 31) { drawPots(); if (ETAG.visible) drawEtageres(acc30); acc30 = 0; }
});
