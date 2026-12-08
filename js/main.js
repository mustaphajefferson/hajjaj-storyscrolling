/* =========================================================================
   Hassan Hajjaj · My Rock Stars — couloir 3D (Three.js)
   États : LOADING → INTRO → WALKING ⇄ VIEWING_PAINTING → FINAL_SCENE
   Une seule boucle requestAnimationFrame pour tout.
   ========================================================================= */
import * as THREE from "three";
import { COULOIR, CHAPITRES } from "./data.js";
import { creerCouloir } from "./medina.js";
import { creerEau } from "./water.js";
import { creerOeuvres } from "./paintings.js";
import { creerParticules } from "./particles.js";
import { creerTitres } from "./titles.js";
import { creerFil } from "./cloth.js";
import { creerVinyle } from "./vinyl.js";
import { creerEtagere } from "./shelf.js";
import { creerSalon } from "./salon.js";
import { creerFlottants } from "./floating.js";
import { initLumieres, majLumieres } from "./lights.js";
import { creerCameraCtrl, Z_DEPART } from "./camera.js";

const gsap = window.gsap;
const $ = (s) => document.querySelector(s);
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;

/* ---------- état central ---------- */
const ETAT = { LOADING: "LOADING", INTRO: "INTRO", WALKING: "WALKING", VIEWING: "VIEWING_PAINTING", FINAL: "FINAL_SCENE" };
let etat = ETAT.LOADING;
const setEtat = (e) => { etat = e; document.body.dataset.etat = e; };

/* ---------- rendu ---------- */
const canvas = $("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
let dprMax = mobile ? 1.5 : 1.75;
renderer.setPixelRatio(Math.min(devicePixelRatio, dprMax));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020203);
scene.fog = new THREE.FogExp2(0x070a16, 0.03);
const fovPour = (a) => (a < 1 ? 82 : a < 1.4 ? 66 : 58);   // écran vertical : champ plus large pour voir les murs
const camera = new THREE.PerspectiveCamera(fovPour(innerWidth / innerHeight), innerWidth / innerHeight, 0.05, 160);

// lumière d'ambiance : très faible, bleutée ; + une « lanterne » chaude qui nous précède
// (très faible : les murs restent noirs entre les œuvres, seuls les halos des lampes éclairent)
scene.add(new THREE.HemisphereLight(0x6678b8, 0x2a1a0c, 0.05));
const lanterne = new THREE.PointLight(0xffd9a8, 0.9, 9, 1.6);
scene.add(lanterne);
initLumieres(scene);

/* ---------- chargement ---------- */
let finChargement;
const charge = new Promise((r) => (finChargement = r));
const manager = new THREE.LoadingManager(() => finChargement());
const pct = $("#pct");
manager.onProgress = (_u, n, total) => { pct.textContent = Math.round((n / total) * 100); };
const loader = new THREE.TextureLoader(manager);

const couloir = creerCouloir(scene, renderer);
const eau = creerEau(scene, mobile ? 0.6 : 1);
const particules = creerParticules(scene, mobile ? 450 : 900);
const cam = creerCameraCtrl(camera);
// les stations (œuvres, tissus, projecteur, platine, étagère) sont créées une fois les polices chargées
let stations = [], cibles = [], flottants = { maj() {} };
function creerStations() {
  stations = [...creerOeuvres(scene, loader, renderer), creerFil(scene),
    creerSalon(scene), creerVinyle(scene, loader), creerEtagere(scene, loader)];
  flottants = creerFlottants(scene, loader, mobile ? 18 : 30);
  cibles = stations.flatMap((s) => s.cibles);
}
// la poussière n'est pas reflétée dans l'eau (de près, ses reflets faisaient de grosses taches)
{ const rendreReflet = eau.onBeforeRender;
  eau.onBeforeRender = function (...a) { particules.points.visible = false; rendreReflet.apply(this, a); particules.points.visible = true; }; }
let titres = { maj() {} };

/* ---------- interface ---------- */
const navChap = $("#chapitres");
CHAPITRES.forEach((c, i) => {
  const b = document.createElement("button"); b.type = "button"; b.textContent = c.nom; b.dataset.i = i;
  b.addEventListener("click", () => allerA(c.z - 2));
  navChap.appendChild(b);
});
const boutonsChap = [...navChap.children];
let chapActif = -1;
function majChapitre(z) {
  let a = 0; CHAPITRES.forEach((c, i) => { if (z <= c.z) a = i; });
  if (a !== chapActif) { chapActif = a; boutonsChap.forEach((b, i) => b.classList.toggle("actif", i === a)); }
}
const aide = $("#aide");
const piste = $("#piste");
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
// aller à un z précis : on cherche la progression correspondante (la table est monotone)
import { zDepuisProgression } from "./camera.js";
function allerA(z) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zDepuisProgression(m) > z) lo = m; else hi = m; }
  scrollTo({ top: lo * maxScroll(), behavior: "smooth" });
}
$("#logo").addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); });
$("#retour").addEventListener("click", () => { $("#fin").classList.remove("visible"); scrollTo({ top: 0, behavior: "instant" }); setEtat(ETAT.WALKING); });

/* ---------- étiquette au survol + barre de progression en pois ---------- */
const etiquette = document.createElement("div"); etiquette.className = "etiquette";
etiquette.innerHTML = '<b></b><span></span><i></i>'; document.body.appendChild(etiquette);
const [etTitre, etSous, etAction] = etiquette.children;
let curseur = { x: 0, y: 0 };
addEventListener("pointermove", (e) => { curseur = { x: e.clientX, y: e.clientY }; });
function montrerEtiquette(o) {
  if (!o) { etiquette.classList.remove("visible"); return; }
  etTitre.textContent = o.titre || ""; etSous.textContent = o.sous || "";
  etAction.textContent = o.interactif ? "Cliquez pour approcher et jouer" : "Cliquez pour approcher";
  etiquette.classList.add("visible");
}
const progression = document.createElement("div"); progression.className = "progression"; progression.setAttribute("aria-hidden", "true");
const NB_POIS = 56, PALETTE = ["#e41e26", "#ffd400", "#49b33a", "#1d3fbb", "#e6007e", "#ff7a00"];
const pois = Array.from({ length: NB_POIS }, (_, i) => { const p = document.createElement("i"); p.style.setProperty("--c", PALETTE[(i * 7) % PALETTE.length]); progression.appendChild(p); return p; });
document.body.appendChild(progression);
let poisPleins = -1;
function majProgression(p) {
  const n = Math.round(p * NB_POIS);
  if (n === poisPleins) return;
  poisPleins = n; pois.forEach((el, i) => el.classList.toggle("plein", i < n));
}

/* ---------- survol, clic, et manipulation des installations ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let survolee = null, down = null, tenue = null;
const viser = (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); };
const toucher = (liste, max = 22) => { const h = ray.intersectObjects(liste, false)[0]; return h && h.distance < max ? h : null; };

addEventListener("pointermove", (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (tenue) { viser(e); tenue.glisser(ray.ray); }
  else if (etat === ETAT.VIEWING && cam.etat.focus?.survoler && cam.etat.k > 0.8) { viser(e); cam.etat.focus.survoler(ray.ray); }
});
canvas.addEventListener("pointerdown", (e) => {
  down = { x: e.clientX, y: e.clientY };
  // on s'est approché d'une installation : on l'attrape (bras, disque, tissu, pot…)
  if (etat === ETAT.VIEWING && cam.etat.focus?.interactif && cam.etat.k > 0.8) {
    viser(e);
    const hit = toucher(cam.etat.focus.cibles, 12);
    if (hit && cam.etat.focus.saisir(hit, ray.ray)) { tenue = cam.etat.focus; down.pris = true; canvas.setPointerCapture(e.pointerId); document.body.classList.add("tient"); }
  }
});
const relacher = () => { if (tenue) { tenue.lacher(); tenue = null; document.body.classList.remove("tient"); } };
canvas.addEventListener("pointerup", (e) => {
  const pris = down?.pris;
  relacher();
  if (!down || pris || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }   // glisser, pas un clic
  down = null;
  viser(e);
  if (etat === ETAT.WALKING) {
    const hit = toucher(cibles);
    if (hit && hit.object.userData.station) ouvrir(hit.object.userData.station);
  } else if (etat === ETAT.VIEWING) {
    const f = cam.etat.focus;
    // clic à côté (ou sur une œuvre simple) = on recule
    if (!f?.interactif || !toucher(f.cibles, 12)) fermer();
  }
});
canvas.addEventListener("pointercancel", relacher);
addEventListener("keydown", (e) => { if (e.key === "Escape" && etat === ETAT.VIEWING) fermer(); });
addEventListener("wheel", (e) => { if (etat === ETAT.VIEWING && !tenue && Math.abs(e.deltaY) > 4 && cam.etat.k > 0.95) fermer(); }, { passive: true });
$("#fermer").addEventListener("click", () => fermer());

const fiche = $("#fiche");
let scrollGarde = 0;
function ouvrir(o) {
  setEtat(ETAT.VIEWING);
  scrollGarde = scrollY;
  document.body.classList.add("verrou", "focus"); document.body.classList.remove("survol");
  document.body.classList.toggle("manip", !!o.interactif);
  cam.etat.focus = o;
  gsap.to(cam.etat, { k: 1, duration: reduit ? 0.01 : 1.9, ease: "power3.inOut", overwrite: true });
  gsap.to(o, { k: 1, duration: reduit ? 0.01 : 2.2, ease: "power2.inOut", overwrite: true });
  gsap.delayedCall(reduit ? 0 : 1.2, () => { if (etat === ETAT.VIEWING) { fiche.classList.add("ouverte"); fiche.setAttribute("aria-hidden", "false"); } });
}
function fermer() {
  relacher();
  fiche.classList.remove("ouverte"); fiche.setAttribute("aria-hidden", "true");
  const o = cam.etat.focus;
  if (o) gsap.to(o, { k: 0, duration: reduit ? 0.01 : 0.8, ease: "power2.out", overwrite: true });
  gsap.to(cam.etat, { k: 0, duration: reduit ? 0.01 : 1.6, ease: "power3.inOut", overwrite: true, onComplete: () => {
    cam.etat.focus = null;
    document.body.classList.remove("verrou", "focus", "manip");
    scrollTo({ top: scrollGarde, behavior: "instant" });     // on reprend exactement au même endroit
    setEtat(ETAT.WALKING);
  } });
}

/* ---------- redimensionnement ---------- */
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = fovPour(camera.aspect); camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  const dpr = Math.min(devicePixelRatio, 2);
  eau.getRenderTarget().setSize(Math.round(innerWidth * dpr * 0.5 * qualiteEau), Math.round(innerHeight * dpr * 0.5 * qualiteEau));
});
let qualiteEau = mobile ? 0.6 : 1;

/* ---------- boucle unique ---------- */
let tPrec = performance.now();
let t = 0, fps = { n: 0, somme: 0, fait: false };
const souris3D = new THREE.Vector3(), planEau = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.22);

function boucle() {
  const now = performance.now(); const dt = Math.min((now - tPrec) / 1000, 0.05); tPrec = now;
  t += dt;

  if (etat !== ETAT.VIEWING) cam.etat.progression = scrollY / maxScroll();
  cam.maj(dt);
  const z = cam.etat.z;

  // lanterne : un peu devant et au-dessus de nous → zones de lumière qui avancent avec le visiteur
  lanterne.position.set(0, 3.4, camera.position.z - 3.5);

  majLumieres(z, dt);
  for (const s of stations) s.maj(dt, t, z);
  titres.maj(z, t);
  couloir.maj(z, t);
  flottants.maj(reduit ? 0 : t);
  particules.maj(reduit ? 0 : t);
  eau.material.uniforms.uTemps.value = t;

  // survol (pas pendant qu'on regarde une œuvre)
  if (etat === ETAT.WALKING) {
    ray.setFromCamera(ndc, camera);
    const hit = toucher(cibles);
    const o = hit ? hit.object.userData.station || null : null;
    if (o !== survolee) { survolee = o; document.body.classList.toggle("survol", !!o); montrerEtiquette(mobile ? null : o); }
    // ronds dans l'eau sous la souris
    if (ray.ray.intersectPlane(planEau, souris3D)) eau.material.uniforms.uSouris.value.copy(souris3D);
  }
  else if (survolee) { survolee = null; document.body.classList.remove("survol"); montrerEtiquette(null); }
  if (survolee) etiquette.style.transform = `translate(${curseur.x + 18}px, ${curseur.y + 14}px)`;
  majProgression(etat === ETAT.VIEWING ? scrollGarde / maxScroll() : scrollY / maxScroll());
  for (const o of stations) o.survol += ((o === survolee || o === cam.etat.focus ? 1 : 0) - o.survol) * (1 - Math.exp(-dt * 6));
  const u = eau.material.uniforms.uForce; u.value += ((etat === ETAT.WALKING ? 1 : 0) - u.value) * dt;

  // aide en bas
  if (etat === ETAT.WALKING) aide.textContent = survolee ? (survolee.interactif ? "Cliquez pour vous approcher et jouer" : "Cliquez pour vous approcher") : (scrollY < 40 ? "Faites défiler pour entrer" : (mobile ? "Touchez une œuvre" : "Survolez une œuvre ou un objet"));
  majChapitre(z);

  // passage de la porte lumineuse → la fin
  if (etat === ETAT.WALKING && z < COULOIR.porte + 3.5 && scrollY / maxScroll() > 0.975) { setEtat(ETAT.FINAL); $("#fin").classList.add("visible"); }
  if (etat === ETAT.FINAL && scrollY / maxScroll() < 0.95) { setEtat(ETAT.WALKING); $("#fin").classList.remove("visible"); }

  renderer.render(scene, camera);

  // qualité adaptative : si les 90 premières images sont lentes, on baisse la résolution
  if (!fps.fait && etat !== ETAT.LOADING) {
    fps.n++; fps.somme += dt;
    if (fps.n === 90) {
      fps.fait = true;
      if (fps.somme / 90 > 1 / 40) {
        renderer.setPixelRatio(1); qualiteEau = 0.5;
        const dpr = Math.min(devicePixelRatio, 2);
        eau.getRenderTarget().setSize(Math.round(innerWidth * dpr * 0.5 * qualiteEau), Math.round(innerHeight * dpr * 0.5 * qualiteEau));
      }
    }
  }
  requestAnimationFrame(boucle);
}

/* ---------- démarrage ---------- */
(async () => {
  await Promise.all([document.fonts.load('400 64px "Manrope"'), document.fonts.load('700 64px "Manrope"'), document.fonts.load('400 64px "Bodoni Moda"'), document.fonts.load('400 64px "Rakkas"', "نجوم"), document.fonts.load('400 64px "Rakkas"', "A")]);
  creerStations();
  titres = await creerTitres(scene);
  await charge;
  renderer.compile(scene, camera);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  setEtat(ETAT.INTRO);
  document.body.classList.remove("chargement");
  // entrée : on arrive en glissant depuis un peu plus loin
  cam.etat.z = Z_DEPART + 4;
  gsap.from(".haut, .aide", { opacity: 0, y: -10, duration: 1.4, delay: 0.6, stagger: 0.15, clearProps: "opacity,transform" });
  setTimeout(() => setEtat(ETAT.WALKING), 600);
  requestAnimationFrame(boucle);
})();

// pour les tests automatiques
function allerDirect(z) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zDepuisProgression(m) > z) lo = m; else hi = m; }
  scrollTo({ top: lo * maxScroll(), behavior: "instant" });
}
window.__hajjaj = { aller: allerDirect, ouvrir, fermer, get stations() { return stations; }, cam, camera, get etat() { return etat; } };

// PROVISOIRE : vers la page cassettes. La cassette part de l'icône et grandit au centre,
// puis le couloir s'efface derrière elle ; la page cassettes reprend la même cassette au même endroit.
document.querySelector(".cassette-lien")?.addEventListener("click", (e) => {
  e.preventDefault();
  const a = e.currentTarget, r = a.getBoundingClientRect();
  const v = document.createElement("div"); v.className = "transition-k";
  const svg = a.querySelector("svg").cloneNode(true); v.appendChild(svg); document.body.appendChild(v);
  svg.querySelectorAll("*").forEach((n) => n.setAttribute("vector-effect", "non-scaling-stroke"));
  svg.setAttribute("stroke-width", "2");
  svg.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;color:#f1e7d6;transform-origin:center;`;
  const W = Math.min(innerWidth * 0.3, 360);
  svg.animate([{ transform: "none" }, { transform: `translate(${innerWidth / 2 - r.left - r.width / 2}px, ${innerHeight / 2 - r.top - r.height / 2}px) scale(${W / r.width})` }], { duration: 950, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
  v.animate([{ backgroundColor: "rgba(7,10,22,0)" }, { backgroundColor: "rgba(7,10,22,1)" }], { duration: 700, delay: 450, easing: "ease-in", fill: "forwards" });
  setTimeout(() => (location.href = "cassettes.html?depuis=couloir"), 1250);
});
