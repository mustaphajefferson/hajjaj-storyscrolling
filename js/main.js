/* =========================================================
   Hassan Hajjaj — My Rock Stars · logique du storyscrolling
   GSAP + ScrollTrigger + Lenis (dans /vendor, pas de build)
   ========================================================= */

// Lien du bouton billetterie (à remplacer par la page exacte de l'expo quand elle est en ligne)
const BILLETTERIE = "https://philharmoniedeparis.fr/fr/musee-de-la-musique";

// Formats essayés, dans l'ordre, pour chaque emplacement data-asset
const EXTENSIONS = ["webp", "png", "svg", "jpg"];

// Nombre de portraits différents pour le mur (assets/mur/portrait-01 … portrait-14)
const NB_PORTRAITS_MUR = 14;

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1. Smooth scroll (Lenis) branché sur GSAP ---------- */
const lenis = new Lenis({ lerp: 0.09, smoothWheel: !reduceMotion });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- 2. Mur : génère les vignettes ---------- */
const wall = document.getElementById("wall");
const WALL_COLS = 7, WALL_ROWS = 5, WALL_CENTER = Math.floor((WALL_COLS * WALL_ROWS) / 2);
const tileColors = ["#E41E26", "#E6007E", "#49B33A", "#1D3FBB", "#FFD400", "#FF7A00", "#1FB5B0", "#8E5BA8"];
let n = 0;
for (let i = 0; i < WALL_COLS * WALL_ROWS; i++) {
  const tile = document.createElement("div");
  tile.className = "tile";
  if (i === WALL_CENTER) {
    tile.classList.add("center"); // place du portrait principal
  } else {
    const num = String((n % NB_PORTRAITS_MUR) + 1).padStart(2, "0");
    const c1 = tileColors[n % tileColors.length], c2 = tileColors[(n * 3 + 2) % tileColors.length];
    tile.dataset.asset = `assets/mur/portrait-${num}`;
    tile.innerHTML = `<div class="ph" style="background:radial-gradient(circle,${c2} 0 22%,transparent 23%) 0 0/28px 28px,${c1}"><span class="tag">mur / portrait-${num}</span></div>`;
    n++;
  }
  wall.appendChild(tile);
}

/* ---------- 3. Chargement automatique des assets ----------
   Si le fichier existe, il remplace le bloc provisoire. Sinon rien ne change. */
function tryLoad(el, base, i = 0) {
  if (i >= EXTENSIONS.length) return;
  const img = new Image();
  img.className = "asset";
  img.alt = "";
  img.decoding = "async";
  img.onload = () => { el.appendChild(img); el.classList.add("has-asset"); };
  img.onerror = () => tryLoad(el, base, i + 1);
  img.src = `${base}.${EXTENSIONS[i]}`;
}
document.querySelectorAll("[data-asset]").forEach((el) => tryLoad(el, el.dataset.asset));

/* ---------- 4. Réglages divers ---------- */
document.getElementById("cta").href = BILLETTERIE;
document.querySelectorAll(".dive").forEach((d) => d.querySelector(".scene").style.setProperty("--scene-color", d.dataset.color));
// touche T : afficher / masquer les étiquettes des blocs provisoires
window.addEventListener("keydown", (e) => { if (e.key === "t" || e.key === "T") document.body.classList.toggle("hide-tags"); });

/* ---------- 5. Parallaxe souris sur les calques du portrait ---------- */
const portrait = document.getElementById("portrait");
const layers = [...portrait.querySelectorAll(".layer")];
const layerByName = Object.fromEntries(layers.map((l) => [l.dataset.layer, l]));
if (!reduceMotion) {
  const mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  });
  gsap.ticker.add(() => {
    cur.x += (mouse.x - cur.x) * 0.06;
    cur.y += (mouse.y - cur.y) * 0.06;
    layers.forEach((l) => {
      const d = parseFloat(l.dataset.depth) * 28;
      for (const child of l.children) child.style.transform = `translate3d(${cur.x * d}px, ${cur.y * d}px, 0)`;
    });
  });
}

/* ---------- 6. Entrée ---------- */
gsap.to(".s-intro h1", { yPercent: -60, ease: "none", scrollTrigger: { trigger: "#s0", start: "top top", end: "bottom top", scrub: true } });
gsap.to(".s-intro .ar, .intro-sub", { yPercent: -150, opacity: 0, ease: "none", scrollTrigger: { trigger: "#s0", start: "top top", end: "bottom top", scrub: true } });

/* ---------- 7 → 9. UNE SEULE timeline maître pour le portrait (scènes 1 à 7) ----------
   Chaque scène est une sous-timeline, placée à sa position de scroll (en vh).
   Une seule timeline = pas de conflit, même si on saute de chapitre. */
const vh = (px) => (px / innerHeight) * 100;
const s1 = document.getElementById("s1");
const s7 = document.getElementById("s7");
// position (en vh de scroll, depuis « haut de s1 en bas de l'écran ») où une section touche le haut de l'écran
const topAt = (sec) => vh(sec.offsetTop - s1.offsetTop) + 100;
const master = gsap.timeline({
  defaults: { immediateRender: false },
  scrollTrigger: { trigger: s1, start: "top bottom", endTrigger: s7, end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
});
// place une sous-timeline entre deux positions de scroll (vh)
function place(sub, from, to) {
  sub.timeScale(sub.duration() / (to - from));
  master.add(sub, from);
}

/* Scène 1 : le portrait se construit calque par calque */
const build = gsap.timeline();
layers.forEach((l, i) => {
  const depth = parseFloat(l.dataset.depth);
  build.fromTo(l,
    { opacity: 0, scale: 1.9 - depth, yPercent: (i % 2 ? -1 : 1) * 35, rotate: (i % 2 ? 6 : -6) },
    { opacity: 1, scale: 1, yPercent: 0, rotate: 0, ease: "power2.out", duration: 1 },
    i * 0.35);
});
build.fromTo(".s-portrait .caption", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.8 }, ">-0.3");
place(build, 10, vh(s1.offsetHeight) * 0.6);

/* Plongées 2 → 6 : zoom dans un élément, scène plein écran, retour sans l'élément */
const ZOOM = 6;
const removed = []; // calques déjà « perdus » au fil des scènes

document.querySelectorAll(".dive").forEach((dive) => {
  const target = layerByName[dive.dataset.layer];
  const [fx, fy] = dive.dataset.focus.split(" ").map(Number);
  // décalage du point visé par rapport au centre du portrait
  const dx = () => (fx / 100 - 0.5) * portrait.offsetWidth;
  const dy = () => (fy / 100 - 0.5) * portrait.offsetHeight;
  const others = layers.filter((l) => l !== target && !removed.includes(l));
  const scene = dive.querySelector(".scene");
  const q = gsap.utils.selector(scene);

  const tl = gsap.timeline({ defaults: { immediateRender: false } });
  // a. plongée dans l'élément
  tl.fromTo(portrait, { scale: 1, x: 0, y: 0 }, { scale: ZOOM, x: () => -dx() * ZOOM, y: () => -dy() * ZOOM, duration: 2, ease: "power2.in" }, 0)
    .fromTo(others, { opacity: 1 }, { opacity: 0.25, duration: 1.5 }, 0.3)
  // b. la scène s'ouvre depuis le centre
    .fromTo(scene, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(100% at 50% 50%)", duration: 1, ease: "power2.inOut" }, 1.6)
  // c. parallaxe des plans à l'intérieur de la scène
    .fromTo(q(".p1"), { yPercent: 6, scale: 1.15 }, { yPercent: -6, scale: 1, duration: 6, ease: "none" }, 1.6)
    .fromTo(q(".p2"), { yPercent: 18 }, { yPercent: -14, duration: 6, ease: "none" }, 1.6)
    .fromTo(q(".p3"), { y: "45vh", rotate: -8 }, { y: "-35vh", rotate: 10, duration: 6, ease: "none" }, 1.6)
    .fromTo(q(".kicker, h2, .quote"), { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.25, ease: "power3.out" }, 2.4)
    .fromTo(q(".txt"), { opacity: 1, y: 0 }, { opacity: 0, y: -50, duration: 0.6 }, 6.6)
  // d. la scène se referme, on ressort, l'élément s'envole
    .fromTo(scene, { clipPath: "circle(100% at 50% 50%)" }, { clipPath: "circle(0% at 50% 50%)", duration: 1, ease: "power2.in" }, 7.4)
    .fromTo(portrait, { scale: ZOOM }, { scale: 1, x: 0, y: 0, duration: 1.8, ease: "power2.out" }, 7.6)
    .fromTo(others, { opacity: 0.25 }, { opacity: 1, duration: 1 }, 8)
    .fromTo(target, { opacity: 1, scale: 1, yPercent: 0 }, { opacity: 0, scale: 1.15, yPercent: -10, duration: 1, ease: "power2.in" }, 8.2)
    .set({}, {}, 10);

  const start = topAt(dive);
  place(tl, start, start + vh(dive.offsetHeight) - 100);
  removed.push(target);
});

/* Scène 7 : le portrait se réassemble et recule dans le mur */
const tiles = gsap.utils.toArray(".tile:not(.center)");
gsap.set("#wall", { xPercent: -50, yPercent: -50 });
gsap.set(tiles, { opacity: 0, scale: 0.3 });
gsap.set(".wall-title", { opacity: 0 });
const mur = gsap.timeline({ defaults: { immediateRender: false } });
mur.fromTo(removed, { opacity: 0, yPercent: (i) => (i % 2 ? -40 : 40), scale: 1.15 },
             { opacity: 1, yPercent: 0, scale: 1, duration: 1.2, stagger: 0.2, ease: "back.out(1.6)" }, 0)
   .fromTo(portrait, { scale: 1, x: 0 }, { scale: 0.3, duration: 2, ease: "power2.inOut" }, 2)
   .fromTo(tiles, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 1, ease: "back.out(1.4)",
            stagger: { each: 0.03, grid: [WALL_ROWS, WALL_COLS], from: "center" } }, 3.2)
   .fromTo(".wall-title", { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 0.8 }, 4.4)
   .fromTo("#wall", { x: 0 }, { x: () => -innerWidth * 0.12, duration: 2.5, ease: "none" }, 4.4)
   .fromTo(portrait, { x: 0 }, { x: () => -innerWidth * 0.12, duration: 2.5, ease: "none" }, 4.4);
place(mur, topAt(s7), topAt(s7) + vh(s7.offsetHeight) - 100);

/* ---------- 10. Final ---------- */
gsap.from(".empty-frame", { scale: 0.7, rotate: -6, opacity: 0, scrollTrigger: { trigger: "#s8", start: "top 80%", end: "top 20%", scrub: 0.6 } });
gsap.from(".infos > *", { y: 50, opacity: 0, stagger: 0.1, scrollTrigger: { trigger: "#s8", start: "top 60%", end: "top 10%", scrub: 0.6 } });

/* ---------- 11. Progression + chapitres ---------- */
gsap.to(".progress span", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
const links = document.querySelectorAll(".chapters a");
links.forEach((a) => {
  const sec = document.querySelector(a.getAttribute("href"));
  ScrollTrigger.create({
    trigger: sec, start: "top center", end: "bottom center",
    onToggle: (self) => self.isActive && links.forEach((x) => x.classList.toggle("active", x === a)),
  });
  a.addEventListener("click", (e) => { e.preventDefault(); lenis.scrollTo(sec, { duration: 2 }); });
});

// recalcul quand les images arrivent
window.addEventListener("load", () => ScrollTrigger.refresh());
