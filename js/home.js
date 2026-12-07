/* =========================================================
   Hassan Hajjaj — My Rock Stars · HOME
   Tout vit en permanence ; tout réagit à la souris.
   ========================================================= */

/* ---------- RÉGLAGES (faciles à changer) ---------- */
// Objets des rangées : ajoute tes découpes dans assets/home/rangees/ et liste-les ici.
const ROW_OBJECTS = [
  "pot-bechar.webp:../",          // le pot rouge, aussi dans les rangées
  "provisoire-canette.webp", "provisoire-lunettes.webp", "provisoire-etoile.webp", "provisoire-fleur.webp",
  "provisoire-enceinte.webp", "provisoire-caisse.webp", "provisoire-logo.webp", "provisoire-vinyle.webp",
];
const ROWS = 6;
// « Éditions » : chaque clic sur le cadre donne une nouvelle version du portrait (comme ses séries)
const EDITIONS = [
  { frame: "#F4F2EE", hue: 0,   rows: ["#E6007E", "#FFD400", "#00986A", "#F24F00", "#1FB5B0", "#A10000"], bg: "#001FA3" },
  { frame: "#FFD400", hue: 140, rows: ["#001FA3", "#E41E26", "#FFD400", "#00986A", "#E6007E", "#FE8F00"], bg: "#E6007E" },
  { frame: "#00986A", hue: 220, rows: ["#FFD400", "#E6007E", "#001FA3", "#FE8F00", "#E41E26", "#1FB5B0"], bg: "#151515" },
  { frame: "#E6007E", hue: 60,  rows: ["#1FB5B0", "#FFD400", "#F24F00", "#001FA3", "#00986A", "#E6007E"], bg: "#00986A" },
  { frame: "#151515", hue: 300, rows: ["#E41E26", "#F4F2EE", "#FFD400", "#E6007E", "#001FA3", "#FE8F00"], bg: "#F24F00" },
  { frame: "#1FB5B0", hue: 180, rows: ["#F24F00", "#001FA3", "#E6007E", "#FFD400", "#A10000", "#00986A"], bg: "#FFD400" },
];
const TOTAL_EDITIONS = 12;

const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const touch = matchMedia("(hover: none)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const src = (n) => (n.endsWith(":../") ? "assets/home/" + n.slice(0, -4) : "assets/home/rangees/" + n);

/* ---------- état souris ---------- */
const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, vx: 0 };
const sm = { nx: 0, ny: 0 }; // lissé
let lastX = mouse.x, boost = 0, hintGone = false;
function onMove(x, y) {
  mouse.vx = x - lastX; lastX = x;
  mouse.x = x; mouse.y = y;
  mouse.nx = x / innerWidth - 0.5; mouse.ny = y / innerHeight - 0.5;
}
addEventListener("pointermove", (e) => onMove(e.clientX, e.clientY));
addEventListener("wheel", (e) => { boost = Math.min(boost + Math.abs(e.deltaY) * 0.02, 14); }, { passive: true });
const hideHint = () => { if (!hintGone) { hintGone = true; $("#hint").style.opacity = 0; } };

/* ================= 1. RANGÉES D'OBJETS ================= */
const rowsEl = $("#rows"), rows = [];
for (let r = 0; r < ROWS; r++) {
  const row = document.createElement("div"); row.className = "row";
  const track = document.createElement("div"); track.className = "track";
  // ordre différent par rangée, et répété pour couvrir 2 largeurs d'écran
  const order = [...ROW_OBJECTS].sort(() => Math.random() - 0.5);
  const n = Math.ceil((innerWidth * 2.4) / (innerHeight / ROWS * 0.7)) + 4;
  for (let i = 0; i < n; i++) {
    const it = document.createElement("div"); it.className = "item";
    const img = document.createElement("img"); img.src = src(order[i % order.length]); img.alt = ""; img.draggable = false;
    it.appendChild(img); track.appendChild(it);
  }
  // on double la piste pour une boucle sans couture
  track.innerHTML += track.innerHTML;
  row.appendChild(track); rowsEl.appendChild(row);
  rows.push({ row, track, dir: r % 2 ? 1 : -1, speed: rand(28, 55), offset: rand(0, 500), half: 0 });
}
function measureRows() { rows.forEach((R) => (R.half = R.track.scrollWidth / 2)); }

// survol / clic sur un objet des rangées
rowsEl.addEventListener("pointerover", (e) => {
  if (e.target.tagName !== "IMG") return;
  gsap.to(e.target, { scale: 1.35, rotation: rand(-14, 14), duration: 0.35, ease: "back.out(3)" });
});
rowsEl.addEventListener("pointerout", (e) => {
  if (e.target.tagName !== "IMG") return;
  gsap.to(e.target, { scale: 1, rotation: 0, duration: 0.6, ease: "elastic.out(1, .4)" });
});
rowsEl.addEventListener("click", (e) => {
  if (e.target.tagName !== "IMG") return;
  e.stopPropagation(); hideHint();
  gsap.timeline()
    .to(e.target, { y: "-=60", rotation: "+=360", duration: 0.45, ease: "power2.out" })
    .to(e.target, { y: 0, duration: 0.6, ease: "bounce.out" });
  burst(e.clientX, e.clientY, 8);
});

/* ================= 2. LE CADRE DE POTS ================= */
const portrait = $("#portrait"), frame = $("#frame"), panel = $("#panel"), texture = $("#texture"), acrobat = $("#acrobat");
let pots = [];
function buildFrame() {
  frame.innerHTML = ""; pots = [];
  const W = portrait.offsetWidth, H = portrait.offsetHeight;
  const ph = H * 0.155, pw = ph * (200 / 380); // proportions du pot
  const pad = ph * 0.08;
  const bg = document.createElement("div"); bg.className = "frame-bg";
  Object.assign(bg.style, { left: -pw - pad * 2 + "px", top: -ph - pad * 2 + "px", width: W + 2 * (pw + pad * 2) + "px", height: H + 2 * (ph + pad * 2) + "px" });
  frame.appendChild(bg);
  const add = (x, y, i) => {
    const d = document.createElement("div"); d.className = "pot";
    Object.assign(d.style, { left: x - pw / 2 + "px", top: y - ph / 2 + "px", width: pw + "px", height: ph + "px" });
    d.innerHTML = '<img src="assets/home/pot-bechar.webp" alt="">';
    frame.appendChild(d); pots.push({ el: d, x, y, i, lift: 0 });
  };
  // haut et bas : pots côte à côte
  const totalW = W + 2 * (pw + pad);
  const nx = Math.max(3, Math.round(totalW / (pw * 1.18)));
  for (let i = 0; i < nx; i++) {
    const x = -pw - pad + (totalW / nx) * (i + 0.5);
    add(x, -ph / 2 - pad, pots.length);
  }
  const ny = Math.max(2, Math.round(H / (ph * 1.08)));
  for (let j = 0; j < ny; j++) add(W + pw / 2 + pad, (H / ny) * (j + 0.5), pots.length);
  for (let i = nx - 1; i >= 0; i--) add(-pw - pad + (totalW / nx) * (i + 0.5), H + ph / 2 + pad, pots.length);
  for (let j = ny - 1; j >= 0; j--) add(-pw / 2 - pad, (H / ny) * (j + 0.5), pots.length);
}

/* ---------- éditions de couleur ---------- */
let ed = 0;
function applyEdition(i, animate = true) {
  const E = EDITIONS[i % EDITIONS.length];
  const d = animate ? 0.7 : 0;
  gsap.to(".frame-bg", { backgroundColor: E.frame, duration: d });
  gsap.to(texture, { filter: `hue-rotate(${E.hue}deg) saturate(1.15)`, duration: d });
  gsap.to(pots.map((p) => p.el.firstChild), { filter: `hue-rotate(${(E.hue * 1.7) % 360}deg)`, duration: d, stagger: animate ? 0.015 : 0 });
  rows.forEach((R, k) => gsap.to(R.row, { backgroundColor: E.rows[k % E.rows.length], duration: d, delay: animate ? k * 0.05 : 0 }));
  gsap.to(document.documentElement, { backgroundColor: E.bg, duration: d });
  $("#edition").textContent = `Édition ${(i % TOTAL_EDITIONS) + 1}/${TOTAL_EDITIONS}`;
}
function nextEdition(e) {
  hideHint();
  ed++; applyEdition(ed);
  // les pots sautent en vague, depuis le point cliqué
  const r = portrait.getBoundingClientRect();
  const cx = e ? e.clientX - r.left : r.width / 2, cy = e ? e.clientY - r.top : r.height / 2;
  pots.forEach((p) => {
    const dist = Math.hypot(p.x - cx, p.y - cy);
    gsap.timeline({ delay: dist / 1400 })
      .to(p.el, { y: -26, rotation: rand(-25, 25), scale: 1.2, duration: 0.18, ease: "power2.out" })
      .to(p.el, { y: 0, rotation: 0, scale: 1, duration: 0.7, ease: "elastic.out(1, .35)" });
  });
  gsap.fromTo(texture, { scale: 1.12 }, { scale: 1, duration: 0.9, ease: "power3.out" });
  gsap.fromTo("#edition", { scale: 1.5, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(3)" });
}
frame.addEventListener("click", (e) => { e.stopPropagation(); nextEdition(e); });
panel.addEventListener("click", (e) => { e.stopPropagation(); nextEdition(e); });

/* ================= 3. L'ACROBATE EN ÉQUILIBRE ================= */
const bal = { a: 0, v: 0, hop: false };
acrobat.addEventListener("click", (e) => {
  e.stopPropagation(); hideHint();
  if (bal.hop) return; bal.hop = true;
  bal.v += pick([-1, 1]) * 2.5;
  gsap.timeline({ onComplete: () => (bal.hop = false) })
    .to(acrobat, { y: "-=8%", duration: 0.28, ease: "power2.out" })
    .to(acrobat, { y: 0, duration: 0.5, ease: "bounce.out" });
  burst(e.clientX, e.clientY, 10);
  pots.forEach((p, i) => gsap.fromTo(p.el, { y: 0 }, { y: -14, duration: 0.15, yoyo: true, repeat: 1, delay: (i % 12) * 0.03 }));
});

/* ================= 4. LE MOT ARABE (échos colorés) ================= */
const word = $("#word"), echoes = [...word.querySelectorAll(".echo")];
let wordHover = 0;
word.addEventListener("pointerenter", () => gsap.to(word, { "--wh": 1, duration: 0.4, onUpdate: () => (wordHover = gsap.getProperty(word, "--wh")) }));
word.addEventListener("pointerleave", () => gsap.to(word, { "--wh": 0, duration: 0.6, onUpdate: () => (wordHover = gsap.getProperty(word, "--wh")) }));
word.addEventListener("click", (e) => {
  e.stopPropagation(); hideHint();
  gsap.fromTo(word.querySelector(".main"), { scale: 1.12, rotation: -4 }, { scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1, .4)" });
  echoes.forEach((el, i) => gsap.fromTo(el, { rotation: (i + 1) * 6 }, { rotation: 0, duration: 1, ease: "elastic.out(1, .3)" }));
  burst(e.clientX, e.clientY, 12);
});

/* ================= 5. PARTICULES (clic dans le vide) ================= */
const fx = $("#fx");
const STAR = '<svg viewBox="0 0 100 100"><polygon points="50,2 61,36 98,36 68,58 79,94 50,72 21,94 32,58 2,36 39,36" fill="COL" stroke="#151515" stroke-width="6"/></svg>';
function burst(x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    let el;
    if (Math.random() < 0.55) {
      el = document.createElement("div"); el.className = "p-star";
      el.innerHTML = STAR.replace("COL", pick(["#FFD400", "#E6007E", "#00986A", "#F24F00", "#F4F2EE", "#1FB5B0"]));
    } else {
      el = document.createElement("img"); el.src = src(pick(ROW_OBJECTS)); el.style.height = rand(34, 60) + "px";
    }
    fx.appendChild(el);
    const a = rand(0, Math.PI * 2), sp = rand(160, 420);
    gsap.set(el, { x, y, xPercent: -50, yPercent: -50, rotation: rand(0, 360), scale: rand(0.6, 1.2) });
    gsap.to(el, { x: x + Math.cos(a) * sp, duration: 1.4, ease: "power2.out" });
    gsap.to(el, { y: y + Math.sin(a) * sp - 120, duration: 0.55, ease: "power2.out" });
    gsap.to(el, { y: `+=${rand(260, 420)}`, delay: 0.55, duration: 0.85, ease: "power2.in" });
    gsap.to(el, { rotation: `+=${rand(-540, 540)}`, opacity: 0, duration: 1.4, ease: "power1.in", onComplete: () => el.remove() });
  }
}
$("#home").addEventListener("click", (e) => { hideHint(); burst(e.clientX, e.clientY); });

/* ================= 6. CURSEUR ================= */
const cursor = $("#cursor");
let cursorScale = 1;
document.addEventListener("pointerover", (e) => {
  const hot = e.target.closest(".frame, .panel, .acrobat, .word, .item img, .cta");
  gsap.to(cursor, { scale: hot ? 1.8 : 1, duration: 0.3, ease: "back.out(3)" });
});

/* ================= 7. BOUCLE : idle + parallaxe ================= */
const layers = [...document.querySelectorAll(".layer")].map((el) => ({ el, d: parseFloat(el.dataset.depth) }));
let t = 0;
gsap.ticker.add((time, dtMs) => {
  const dt = Math.min(dtMs / 1000, 0.05); t += dt;
  sm.nx += (mouse.nx - sm.nx) * 0.06; sm.ny += (mouse.ny - sm.ny) * 0.06;
  boost *= 0.95;
  const m = reduce ? 0.2 : 1;

  // parallaxe en profondeur
  layers.forEach(({ el, d }) => {
    if (el === portrait) {
      gsap.set(el, { x: sm.nx * d * 2, y: sm.ny * d * 2, rotationY: sm.nx * 10 * m, rotationX: -sm.ny * 8 * m });
    } else gsap.set(el, { x: sm.nx * d * 2 * m, y: sm.ny * d * 2 * m });
  });

  // rangées : défilement permanent, la souris donne le sens et la vitesse, la molette = turbo
  rows.forEach((R, k) => {
    const v = R.dir * R.speed * (1 + boost) - sm.nx * 120;
    R.offset += v * dt * m;
    if (R.half) {
      const x = -(((R.offset % R.half) + R.half) % R.half);
      R.track.style.transform = `translate3d(${x}px,0,0)`;
    }
  });

  // pots : vague permanente + aimantés par la souris
  const pr = portrait.getBoundingClientRect();
  const sx = pr.width / portrait.offsetWidth || 1;
  pots.forEach((p) => {
    if (gsap.isTweening(p.el)) return;
    const px = pr.left + p.x * sx, py = pr.top + p.y * sx;
    const dist = Math.hypot(mouse.x - px, mouse.y - py);
    const target = touch ? 0 : Math.max(0, 1 - dist / 160);
    p.lift += (target - p.lift) * 0.15;
    const wave = Math.sin(t * 3 - p.i * 0.45) * 3 * m;
    p.el.style.transform = `translateY(${-p.lift * 18}px) rotate(${wave + p.lift * 10 * Math.sign(mouse.x - px || 1)}deg) scale(${1 + p.lift * 0.25})`;
  });

  // texture : respire et glisse doucement
  if (!gsap.isTweening(texture)) gsap.set(texture, { x: Math.sin(t * 0.4) * 10 - sm.nx * 30, y: Math.cos(t * 0.33) * 10 - sm.ny * 30, rotation: Math.sin(t * 0.2) * 1.2 });

  // acrobate : un ressort qui cherche l'équilibre ; la souris le pousse
  const push = touch ? 0 : sm.nx * 9 + mouse.vx * 0.08;
  mouse.vx *= 0.8;
  const target = push + Math.sin(t * 1.3) * 1.4 * m;
  bal.v += (target - bal.a) * 0.035; bal.v *= 0.9; bal.a += bal.v;
  gsap.set(acrobat, { xPercent: -50, rotation: bal.a });

  // mot arabe : les échos suivent la souris, s'écartent au survol et avec la molette
  const spread = (1 + wordHover * 1.2 + boost * 0.15) * m;
  echoes.forEach((el, i) => {
    const k = (3 - i) * 0.035 * spread; // e3 le plus loin
    if (!gsap.isTweening(el)) gsap.set(el, { x: (-sm.nx * 160 + Math.sin(t * 1.4 + i) * 6) * k * 10, y: (-sm.ny * 120 + Math.cos(t * 1.1 + i) * 6) * k * 10 });
  });

  // curseur
  gsap.set(cursor, { x: mouse.x, y: mouse.y, rotation: t * 90 + boost * 20 });
});

/* ================= 8. ENTRÉE ================= */
function layout() { buildFrame(); measureRows(); applyEdition(ed, false); }
addEventListener("resize", () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 200); });

Promise.race([
  Promise.all([document.fonts.load('400 100px "Lalezar"'), document.fonts.load('400 40px "Archivo Black"')]),
  new Promise((r) => setTimeout(r, 1500)),
]).then(() => {
  layout();
  document.body.classList.remove("is-loading");
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(".row", { xPercent: (i) => (i % 2 ? 100 : -100), duration: 1, stagger: 0.07 })
    .from(".frame-bg", { scale: 0, duration: 0.6, ease: "back.out(1.6)" }, 0.3)
    .from(".panel", { scale: 0, rotation: -8, duration: 0.6, ease: "back.out(1.6)" }, 0.4)
    .from(pots.map((p) => p.el), { scale: 0, y: -60, duration: 0.5, ease: "back.out(3)", stagger: { each: 0.025, from: "end" } }, 0.5)
    .from(acrobat, { y: "-120vh", duration: 0.9, ease: "bounce.out" }, 0.9)
    .from(".word .main", { scale: 2.4, opacity: 0, rotation: -10, duration: 0.7, ease: "back.out(2)" }, 1.1)
    .from(echoes, { opacity: 0, duration: 0.4, stagger: 0.08 }, 1.5)
    .from([".artist", ".expo", ".infos"], { x: -80, opacity: 0, duration: 0.5, stagger: 0.1 }, 1.4)
    .from([".topbar > *", "#hint"], { y: -30, opacity: 0, duration: 0.4, stagger: 0.1 }, 1.7);
});
