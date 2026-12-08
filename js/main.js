/* =========================================================================
   Hassan Hajjaj · My Rock Stars — couloir 3D (Three.js)
   États : LOADING → INTRO → WALKING ⇄ VIEWING_PAINTING → FINAL_SCENE
   Une seule boucle requestAnimationFrame pour tout.
   ========================================================================= */
import * as THREE from "three";
import { COULOIR, CHAPITRES, TEXTE_FICHE } from "./data.js";
import { creerCouloir } from "./corridor.js";
import { creerEau } from "./water.js";
import { creerOeuvres } from "./paintings.js";
import { creerParticules } from "./particles.js";
import { creerTitres } from "./titles.js";
import { creerRideau } from "./curtain.js";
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
scene.background = new THREE.Color(0x07080f);
scene.fog = new THREE.FogExp2(0x0a0c18, 0.032);
const fovPour = (a) => (a < 1 ? 82 : a < 1.4 ? 66 : 58);   // écran vertical : champ plus large pour voir les murs
const camera = new THREE.PerspectiveCamera(fovPour(innerWidth / innerHeight), innerWidth / innerHeight, 0.05, 160);

// lumière d'ambiance : très faible, bleutée ; + une « lanterne » chaude qui nous précède
scene.add(new THREE.HemisphereLight(0x6678b8, 0x2a1a0c, 1.5));
const lanterne = new THREE.PointLight(0xffd9a8, 22, 18, 1.5);
scene.add(lanterne);

/* ---------- chargement ---------- */
let finChargement;
const charge = new Promise((r) => (finChargement = r));
const manager = new THREE.LoadingManager(() => finChargement());
const pct = $("#pct");
manager.onProgress = (_u, n, total) => { pct.textContent = Math.round((n / total) * 100); };
const loader = new THREE.TextureLoader(manager);

const couloir = creerCouloir(scene, renderer);
const eau = creerEau(scene, mobile ? 0.6 : 1);
const oeuvres = creerOeuvres(scene, loader, renderer);
const particules = creerParticules(scene, mobile ? 450 : 900);
const rideau = creerRideau(scene);
const cam = creerCameraCtrl(camera);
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

/* ---------- survol et clic sur une œuvre ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let survolee = null, down = null;
addEventListener("pointermove", (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;   // c'était un glisser, pas un clic
  if (etat === ETAT.WALKING) {
    // au doigt il n'y a pas de survol : on vise directement là où on a touché
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(oeuvres.cibles, false)[0];
    if (hit && hit.distance < 22) ouvrir(hit.object.userData.oeuvre);
  }
  else if (etat === ETAT.VIEWING) fermer();
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && etat === ETAT.VIEWING) fermer(); });
$("#fermer").addEventListener("click", () => fermer());

const fiche = $("#fiche");
let scrollGarde = 0;
function ouvrir(o) {
  setEtat(ETAT.VIEWING);
  scrollGarde = scrollY;
  document.body.classList.add("verrou", "focus"); document.body.classList.remove("survol");
  cam.etat.focus = o;
  $("#ficheDate").textContent = o.date;
  $("#ficheTitre").textContent = o.titre;
  $("#ficheTexte").innerHTML = TEXTE_FICHE.map((p) => `<p>${p}</p>`).join("");
  gsap.to(cam.etat, { k: 1, duration: reduit ? 0.01 : 1.9, ease: "power3.inOut", overwrite: true });
  gsap.delayedCall(reduit ? 0 : 1.2, () => { if (etat === ETAT.VIEWING) { fiche.classList.add("ouverte"); fiche.setAttribute("aria-hidden", "false"); } });
}
function fermer() {
  fiche.classList.remove("ouverte"); fiche.setAttribute("aria-hidden", "true");
  gsap.to(cam.etat, { k: 0, duration: reduit ? 0.01 : 1.6, ease: "power3.inOut", overwrite: true, onComplete: () => {
    cam.etat.focus = null;
    document.body.classList.remove("verrou", "focus");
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

  oeuvres.maj(z, dt, 1, cam.etat.focus, cam.etat.k);
  titres.maj(z, t);
  const ouvert = rideau.maj(z, t);
  particules.maj(reduit ? 0 : t);
  eau.material.uniforms.uTemps.value = t;

  // survol (pas pendant qu'on regarde une œuvre)
  if (etat === ETAT.WALKING) {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(oeuvres.cibles, false)[0];
    const o = hit && hit.distance < 22 ? hit.object.userData.oeuvre : null;
    if (o !== survolee) { survolee = o; document.body.classList.toggle("survol", !!o); }
    // ronds dans l'eau sous la souris
    if (ray.ray.intersectPlane(planEau, souris3D)) eau.material.uniforms.uSouris.value.copy(souris3D);
  }
  for (const o of oeuvres.oeuvres) o.survol += ((o === survolee || o === cam.etat.focus ? 1 : 0) - o.survol) * (1 - Math.exp(-dt * 6));
  const u = eau.material.uniforms.uForce; u.value += ((etat === ETAT.WALKING ? 1 : 0) - u.value) * dt;

  // aide en bas
  if (etat === ETAT.WALKING) aide.textContent = survolee ? "Cliquez pour vous approcher" : (scrollY < 40 ? "Faites défiler pour entrer" : (mobile ? "Touchez une œuvre" : "Survolez une œuvre"));
  majChapitre(z);

  // traversée du rideau → la fin
  if (etat === ETAT.WALKING && z < COULOIR.rideau - 4 && scrollY / maxScroll() > 0.985) { setEtat(ETAT.FINAL); $("#fin").classList.add("visible"); }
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
  await Promise.all([document.fonts.load('400 64px "Manrope"'), document.fonts.load('400 64px "Bodoni Moda"')]);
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
window.__hajjaj = { ouvrir, fermer, oeuvres: oeuvres.oeuvres, cam };
