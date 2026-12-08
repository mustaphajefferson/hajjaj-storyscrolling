/* =========================================================
   Hassan Hajjaj — My Rock Stars
   Le cadre d'étagères : petites cases tout autour de l'écran, un pot en pseudo-3D par case.
   Au milieu : la galerie ronde infinie, dans laquelle on se balade au scroll.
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
   3. LA GALERIE RONDE (d'après la vidéo de référence de goat)
   Un couloir circulaire : mur extérieur avec les œuvres, mur intérieur ; le fond fait sol et plafond.
   La caméra est fixe dans le couloir et regarde le mur des œuvres en biais ;
   c'est l'anneau entier qui tourne : on peut avancer sans fin, ça boucle.
   Tout est en CSS 3D (aucune librairie) : l'anneau ne bouge que par une rotation.
   Pour l'instant les œuvres sont des PLACEHOLDERS ; plus tard : photos, rangées
   de canettes 3D, juke-box, mini-jeux…
   ========================================================= */
const SALLES = [   // placeholders de sections, à remplacer
  { titre: "Andy Wahloo", sous: "Salle 1", couleur: "#d33544" },
  { titre: "My Rock Stars", sous: "Salle 2", couleur: "#1d3fbb" },
  { titre: "Kesh Angels", sous: "Salle 3", couleur: "#1e8c45" },
  { titre: "Le studio", sous: "Salle 4", couleur: "#e6007e" },
  { titre: "Gnawa", sous: "Salle 5", couleur: "#ff7a00" },
  { titre: "Ton tour de poser", sous: "Salle 6 · billetterie", couleur: "#006669" },
];
const PAR_SALLE = 4;                         // œuvres par salle
const fabric = $("#fabric"), galerie = $("#galerie"), camera = $("#camera"), anneau = $("#anneau");
const legTitre = $("#legTitre");
const G = { P: 700, Ro: 2400, Ri: 1500, rc: 1950, H: 900 };
const items = [];   // { angle (deg), salle, el }

function buildGalerie() {
  const fw = fabric.clientWidth, fh = fabric.clientHeight;
  // tailles en px du monde 3D, proportionnelles à l'écran
  const u = Math.max(fw, fh * 1.4) / 1300;
  Object.assign(G, { P: fw * 0.42, Ro: 2400 * u, Ri: 1500 * u, rc: 1950 * u, H: fh * 1.1 });  // caméra au milieu du couloir : on voit les deux murs
  galerie.style.setProperty("--P", G.P + "px");
  fabric.style.setProperty("--H", G.H + "px");
  anneau.innerHTML = ""; items.length = 0;
  const frag = document.createDocumentFragment();
  const pan = (cls, w, tr, extra = "") => {
    const d = document.createElement("div"); d.className = "pan " + cls;
    d.style.cssText = `width:${w}px;left:${-w / 2}px;transform:${tr};${extra}`; frag.appendChild(d); return d;
  };
  // murs en segments
  const NO = 48, NI = 32;   // peu de segments : assez pour la courbe, léger pour la carte graphique
  // Contournements de bugs d'affichage de Chrome (des morceaux de mur disparaissaient de près) :
  // - les segments voisins ne se touchent pas (joint de JOINT px),
  // - chaque segment est coupé en 2 (haut / bas),
  // - couleur unie (voir style.css).
  const JOINT = 0.3;
  const wo = 2 * G.Ro * Math.tan(Math.PI / NO) - JOINT, wi = 2 * G.Ri * Math.tan(Math.PI / NI) - JOINT;
  for (const r of ["haut", "bas"]) {
    for (let k = 0; k < NO; k++) pan("ext " + r, wo, `rotateY(${(k / NO) * 360}deg) translateZ(${-G.Ro}px)`);
    for (let k = 0; k < NI; k++) pan("int " + r, wi, `rotateY(${(k / NI) * 360}deg) translateZ(${-G.Ri}px) rotateY(180deg)`);
  }
  // pas de sol ni de plafond en 3D (les très grands plans faisaient des erreurs d'affichage de près) :
  // le fond de .fabric (dégradé plafond → sol) les remplace, et c'est plus léger.
  // les œuvres : chaque salle = un panneau-titre + PAR_SALLE œuvres sur le mur extérieur,
  // et des œuvres plus petites sur le mur intérieur, décalées d'un demi-pas
  const total = SALLES.length * (PAR_SALLE + 1), step = 360 / total;
  const ow = G.H * 0.3, oh = ow / 0.78, iw = ow * 0.7, ih = iw / 0.78;
  let n = 0, num = 0;
  const oeuvre = (a, S, si, mur) => {
    const o = document.createElement("div"); o.className = "oeuvre";
    const [w, h] = mur === "ext" ? [ow, oh] : [iw, ih];
    const tr = mur === "ext" ? `rotateY(${a}deg) translateZ(${-G.Ro + 6}px)` : `rotateY(${a}deg) translateZ(${-G.Ri - 6}px) rotateY(180deg)`;
    o.style.cssText = `width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h * 0.58}px;background:${S.couleur};transform:${tr}`;
    const nn = String(++num).padStart(2, "0");
    o.innerHTML = `<div class="ph"><b>${nn}</b><small>Placeholder</small></div><div class="cartel"><b>Hassan Hajjaj</b>Œuvre ${nn} · ${S.titre}</div>`;
    const it = { angle: a, salle: si, el: o, type: "oeuvre", mur, h };
    o.addEventListener("click", (e) => { e.stopPropagation(); focus.it === it ? reculer() : approcher(it); });
    frag.appendChild(o); items.push(it);
  };
  SALLES.forEach((S, si) => {
    const a0 = -(n++) * step;
    const sal = document.createElement("div"); sal.className = "salle";
    sal.style.cssText = `width:${ow * 1.05}px;height:${oh * 0.9}px;left:${-ow * 0.525}px;top:${-oh * 0.5}px;transform:rotateY(${a0}deg) translateZ(${-G.Ro + 2}px)`;
    sal.innerHTML = `<b>${S.titre}</b><small>${S.sous}</small>`;
    frag.appendChild(sal);
    items.push({ angle: a0, salle: si, el: sal, type: "salle" });
    oeuvre(a0 - step / 2, S, si, "int");
    for (let k = 0; k < PAR_SALLE; k++) {
      const a = -(n++) * step;
      oeuvre(a, S, si, "ext");
      oeuvre(a - step / 2, S, si, "int");
    }
  });
  anneau.appendChild(frag);
  G.step = step;
}

/* se déplacer : molette / trackpad / tactile / flèches clavier / boutons. Infini : l'angle n'est jamais borné. */
const walk = { pos: 0, cible: 0, v: 0 };
const PX_PAR_DEG = 14;                         // sensibilité de la molette
addEventListener("wheel", (e) => { if (focus.it) reculer(); walk.cible += (e.deltaY + e.deltaX) / PX_PAR_DEG; }, { passive: true });
let touchY = null;
addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY + e.touches[0].clientX; }, { passive: true });
addEventListener("touchmove", (e) => { if (touchY == null) return; const v = e.touches[0].clientY + e.touches[0].clientX; if (focus.it) reculer(); walk.cible += (touchY - v) / 6; touchY = v; }, { passive: true });
const allerA = (dir) => { if (focus.it) reculer(); const s = G.step; walk.cible = (Math.round(walk.cible / s) + dir) * s; };
$("#prec").addEventListener("click", (e) => { e.stopPropagation(); allerA(-1); });
$("#suiv").addEventListener("click", (e) => { e.stopPropagation(); allerA(1); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") reculer();
  if (e.key === "ArrowRight" || e.key === "ArrowDown") allerA(1);
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") allerA(-1);
});
let derniereMolette = 0;
addEventListener("wheel", () => { derniereMolette = performance.now(); }, { passive: true });

/* se pencher sur une œuvre : l'anneau amène l'œuvre à côté de nous, la caméra se tourne
   vers elle et s'avance ; la vue reste liée à la souris. Clic à côté / Échap / molette = on recule. */
const focus = { it: null, k: 0, cote: 1, camX: 0 };
const ZOOM = 2.4;   // téléobjectif quand on se penche
function approcher(it) {
  focus.it = it; fabric.classList.add("penche");
  focus.cote = it.mur === "ext" ? 1 : -1;            // mur extérieur à droite, intérieur à gauche
  // on reste à bonne distance du mur (de trop près, Chrome affiche mal les murs) et on « zoome » avec l'objectif :
  // à k = 1, la perspective est ZOOM fois plus longue → l'œuvre remplit ~70 % de la hauteur
  const dist = G.P * it.h / (fabric.clientHeight * 0.72 / ZOOM);
  focus.camX = it.mur === "ext" ? G.Ro - dist : G.Ri + dist;
  const w = -90 - it.angle;                            // angle de l'anneau qui met l'œuvre juste à côté
  const cible = w + Math.round((walk.pos - w) / 360) * 360;
  gsap.to(walk, { pos: cible, cible, duration: 1.4, ease: "power3.inOut", overwrite: true });   // l'anneau arrive en même temps que la caméra
  gsap.to(focus, { k: 1, duration: 1.4, ease: "power3.inOut", overwrite: true });
}
function reculer() {
  if (!focus.it) return;
  gsap.killTweensOf(walk); fabric.classList.remove("penche");
  focus.it = null;
  gsap.to(focus, { k: 0, duration: 1.1, ease: "power3.inOut", overwrite: true });
}
fabric.addEventListener("click", (e) => { if (!e.target.closest(".oeuvre, button")) reculer(); });
$("#legEntrer").addEventListener("click", (e) => { e.stopPropagation(); const it = items.find((i) => i.type === "oeuvre" && i.mur === "ext" && i.salle === salleCourante); if (it) approcher(it); });

const mouse = { x: -9999, y: -9999 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
const look = { x: 0, y: 0 };
let salleCourante = -1, fondClock = 0;

function updateGalerie(dt) {
  // aimantation douce sur l'œuvre la plus proche quand on ne scrolle plus
  if (!focus.it && focus.k < 0.01 && performance.now() - derniereMolette > 450 && Math.abs(walk.cible - walk.pos) < G.step * 0.6) {
    const snap = Math.round(walk.cible / G.step) * G.step;
    walk.cible += (snap - walk.cible) * Math.min(1, dt * 3);
  }
  if (!gsap.isTweening(walk)) walk.pos += (walk.cible - walk.pos) * Math.min(1, dt * 5);
  const nx = mouse.x > 0 ? clamp(mouse.x / innerWidth - 0.5, -0.5, 0.5) : 0, ny = mouse.y > 0 ? clamp(mouse.y / innerHeight - 0.5, -0.5, 0.5) : 0;
  look.x += (nx - look.x) * 0.05; look.y += (ny - look.y) * 0.05;
  const bob = Math.sin(fondClock * 1.2) * 0.25 * motion;                 // très léger balancement de marche
  const marche = clamp(Math.abs(walk.cible - walk.pos) / 8, 0, 1);
  const k = focus.k, camX = G.rc + ((focus.it ? focus.camX : focus.lastX || G.rc) - G.rc) * k;
  if (focus.it) focus.lastX = focus.camX;
  const yaw = focus.cote * 90 * k + look.x * (14 - k * 8);           // on se tourne vers l'œuvre ; la souris oriente toujours la vue
  const pitch = -look.y * (8 - k * 3) + bob * marche;
  const P = G.P * (1 + (ZOOM - 1) * k);
  if (P !== G.Pvue) { galerie.style.perspective = P + "px"; G.Pvue = P; }
  camera.style.transform = `translateZ(${P}px) rotateX(${pitch}deg) rotateY(${yaw}deg) translateX(${-camX}px)`;
  anneau.style.transform = `rotateY(${walk.pos}deg)`;
  // légende : la salle de l'œuvre la plus proche du centre de l'écran (vérifié 5 fois par seconde)
  legT += dt;
  if (legT > 0.2) {
    legT = 0;
    const cx = innerWidth / 2; let best = null, bd = 1e9;
    for (const it of items) { const r = it.el.getBoundingClientRect(); if (!r.width) continue; const d = Math.abs(r.left + r.width / 2 - cx); if (d < bd) { bd = d; best = it; } }
    if (best && best.salle !== salleCourante) {
      salleCourante = best.salle;
      gsap.fromTo(legTitre, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", onStart: () => (legTitre.textContent = SALLES[best.salle].titre) });
    }
  }
}
let legT = 1;

/* =========================================================
   4. LANCEMENT
   ========================================================= */
let started = false;
const motion = reduce ? 0.2 : 1;

(async function init() {
  const img = await loadImg(OBJET);
  frames = cylinderFrames(img);
  buildShelf();
  buildGalerie();
  await document.fonts.ready;
  document.body.classList.remove("is-loading");
  cases.forEach((c) => { c.scaleIn = 0; c.drop = 1.2; });
  gsap.from(cases.map((c) => c.box), { rotationX: -95, duration: 0.7, ease: "back.out(1.4)", stagger: 0.012 });
  cases.forEach((c, i) => gsap.to(c, { drop: 0, scaleIn: 1, duration: 0.8, ease: "power2.out", delay: 0.35 + i * 0.012 }));
  // entrée : on arrive dans le couloir en avançant
  walk.pos = -G.step * 3;
  gsap.fromTo(galerie, { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.3 });
  gsap.from([".legende", ".nav"], { opacity: 0, y: 20, duration: 0.8, delay: 1.6, stagger: 0.15 });
  started = true;
})();

addEventListener("resize", () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { buildShelf(); buildGalerie(); }, 200); });

/* boucle : pots du cadre à 30 i/s max ; la galerie = une seule rotation CSS */
let acc30 = 1;
gsap.ticker.add((time, dtMs) => {
  if (!started) return;
  const dt = Math.min(dtMs / 1000, 0.05);
  fondClock += dt; acc30 += dt;
  for (const c of cases) {
    c.boost *= 0.97;
    c.phase += c.speed * (1 + c.boost * 4) * dt * motion;
  }
  updateGalerie(dt);
  if (acc30 >= 1 / 31) { drawPots(); acc30 = 0; }
});
