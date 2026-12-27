/* =========================================================================
   Hassan Hajjaj · My Rock Stars — couloir 3D (Three.js)
   États : LOADING → INTRO → WALKING ⇄ VIEWING_PAINTING → FINAL_SCENE
   Une seule boucle requestAnimationFrame pour tout.
   ========================================================================= */
import * as THREE from "three";
import { COULOIR, PARTIES, ACCUEIL, TITRE_FIN, LIEN_RESA } from "./data.js?v=67";
const Z_ACCUEIL = ACCUEIL === "eau" ? Z_EAU : Z_RIDEAU;
import { creerCouloir } from "./medina.js?v=67";
import { creerEau, goutte } from "./water.js?v=67";
import { creerOeuvres } from "./paintings.js?v=67";
import { creerParticules } from "./particles.js?v=67";
import { creerTitres } from "./titles.js?v=67";
import { creerFil } from "./cloth.js?v=67";
import { creerEtagere } from "./shelf.js?v=67";
import { creerSalon } from "./salon.js?v=67";
import { creerFlottants } from "./floating.js?v=67";
import { initLumieres, majLumieres } from "./lights.js?v=67";
import { LEGER, simplifierMatieres } from "./qualite.js?v=67";
import { listeLoin, cacherLoin } from "./fusion.js?v=67";
import { creerCameraCtrl, Z_DEPART } from "./camera.js?v=67";
import { creerCaisses } from "./caisses.js?v=67";
import { creerGraffiti } from "./graffiti.js?v=67";
import { creerStudio } from "./studio.js?v=67";
import { creerValise, creerSono } from "./larache.js?v=67";
import { creerKesh } from "./kesh.js?v=67";
import { creerCiel } from "./ciel.js?v=67";
import { creerBloom } from "./bloom.js?v=67";
import { monterAccueil } from "./home.js?v=67";
import { creerRideau, Z_ACCUEIL as Z_RIDEAU } from "./rideau.js?v=67";
import { creerArrivee, Z_ACCUEIL as Z_EAU } from "./arrivee.js?v=67";
import { couperSon, estMuet, audio } from "./musique.js?v=67";
import * as radio from "./radio.js?v=67";
import * as sons from "./sons.js?v=67";

const gsap = window.gsap;
const $ = (s) => document.querySelector(s);
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;

/* ---------- état central ---------- */
const ETAT = { ACCUEIL: "HOME", LOADING: "LOADING", INTRO: "INTRO", WALKING: "WALKING", VIEWING: "VIEWING_PAINTING", CIEL: "SKY", MUSIQUE: "MUSIC", FINAL: "FINAL_SCENE" };
let etat = ETAT.LOADING;
const setEtat = (e) => { etat = e; document.body.dataset.etat = e; };

/* ---------- rendu ---------- */
const canvas = $("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
let dprMax = LEGER ? 1 : mobile ? 1.5 : 1.75;   // tablette : netteté 1 (presque deux fois moins de pixels à calculer)
renderer.setPixelRatio(Math.min(devicePixelRatio, dprMax));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// si la carte graphique lâche (mémoire), on le dit au lieu de rester figé
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); console.error("WebGL : contexte perdu (mémoire graphique ?)"); document.body.classList.add("contexte-perdu"); });
canvas.addEventListener("webglcontextrestored", () => { location.reload(); });
const bloom = creerBloom(renderer, { force: 0.45, diffus: 0.025 });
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
// l'accueil (mur de rangées d'objets) s'affiche tout de suite, pendant le chargement de la ruelle ;
// #ruelle dans l'adresse = on entre directement (retour depuis la page des œuvres)
// (le # est retiré aussitôt : un rafraîchissement ramène toujours à l'accueil)
const hashDepart = location.hash;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });   // retour arrière depuis le cache : on repart de l'accueil
if (hashDepart) history.replaceState(null, "", location.pathname + location.search);
let accueil = hashDepart === "#ruelle" || hashDepart === "#musique" ? null : monterAccueil({ onMusique: (x, y) => ouvrirMusique(x, y), titre: ACCUEIL !== "eau", texte: ACCUEIL === "eau" ? "Entrer dans la médina" : "Lever le rideau" });
let rideau = null;         // le rideau de fer de l'accueil, créé avec la scène (plus bas)
if (accueil) document.body.classList.add("accueil-actif", "verrou");
manager.onProgress = (_u, n, total) => { pct.textContent = Math.round((n / total) * 100); accueil?.progression(n / total); };
const loader = new THREE.TextureLoader(manager);

const couloir = creerCouloir(scene, renderer);
const eau = creerEau(scene, mobile ? 0.6 : 1);
const particules = creerParticules(scene, mobile ? 450 : 900);
const cam = creerCameraCtrl(camera);
if (accueil) { rideau = (ACCUEIL === "eau" ? creerArrivee : creerRideau)(scene, renderer, { onOuvrir: () => accueil.lancer() }); cam.etat.zForce = Z_ACCUEIL; cam.etat.z = Z_ACCUEIL; }
const ciel = creerCiel(scene, camera);
// pendant le chargement : seulement le ciel étoilé de l'accueil (le même que celui qu'on verra ensuite)
const voile = { k: accueil ? 1 : 0 }, FOG_C = scene.fog.color.clone();
let cielSeul = !!accueil; const tCiel = performance.now();
if (accueil) (function cielDuChargement() {
  if (!cielSeul) return;
  requestAnimationFrame(cielDuChargement);
  const tt = performance.now() / 1000;
  cam.maj(1 / 60);
  rideau.etoiles.material.uniforms.uTemps.value = tt;
  const vis = scene.children.map((o) => o.visible);
  for (const o of scene.children) o.visible = o === rideau.etoiles || o === ciel.champ;
  try { bloom.rendre(scene, camera); } finally { scene.children.forEach((o, i) => (o.visible = vis[i])); }
})();
// les stations (œuvres, tissus, projecteur, platine, étagère) sont créées une fois les polices chargées
let stations = [], cibles = [], flottants = { maj() {} };
function creerStations() {
  stations = [...creerOeuvres(scene, loader, renderer),
    creerValise(scene),
    creerSono(scene), creerGraffiti(scene),
    creerEtagere(scene, loader), creerCaisses(scene), creerSalon(scene),
    creerFil(scene), creerStudio(scene, loader),
    ...creerKesh(scene)];
  flottants = creerFlottants(scene, loader, mobile ? 18 : 30);
  cibles = stations.flatMap((s) => s.cibles);
}
// tablette : les installations à plus de 60 m devant ne sont pas dessinées (elles sont dans le noir)
let installationsLoin = [];
function preparerLoin() {
  if (!LEGER) return;
  const garder = new Set([couloir.groupe, ...titres.groupes]);
  installationsLoin = listeLoin(scene.children.filter((o) => o.isGroup && !garder.has(o))).filter((L) => L.zMax < 0 && L.zMax - L.zMin < 30);
}
// la poussière n'est pas reflétée dans l'eau (de près, ses reflets faisaient de grosses taches)
{ const rendreReflet = eau.onBeforeRender;
  eau.onBeforeRender = function (...a) { const f = flottants.objet || {}; particules.points.visible = ciel.champ.visible = ciel.dome.visible = f.visible = false; rendreReflet.apply(this, a); particules.points.visible = ciel.champ.visible = ciel.dome.visible = f.visible = true; }; }
let titres = { maj() {}, faces: [] };
let survolTitre = null;

/* ---------- interface ---------- */
const aide = $("#aide");
const piste = $("#piste");
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
// aller à un z précis : on cherche la progression correspondante (la table est monotone)
import { zDepuisProgression } from "./camera.js?v=67";
function allerA(z) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zDepuisProgression(m) > z) lo = m; else hi = m; }
  scrollTo({ top: lo * maxScroll(), behavior: "smooth" });
}
function progressionPourZ(z) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zDepuisProgression(m) > z) lo = m; else hi = m; }
  return lo;
}
$("#retour").addEventListener("click", () => { $("#fin").classList.remove("visible"); scrollTo({ top: 0, behavior: "instant" }); setEtat(ETAT.WALKING); });

/* ---------- étiquette au survol + barre de progression en pois ---------- */
const etiquette = document.createElement("div"); etiquette.className = "etiquette";
etiquette.innerHTML = '<b></b><span></span><i></i>'; document.body.appendChild(etiquette);
const [etTitre, etSous, etAction] = etiquette.children;
let curseur = { x: 0, y: 0 };
addEventListener("pointermove", (e) => { curseur = { x: e.clientX, y: e.clientY, bouge: true }; });
function montrerEtiquette(o) {
  if (!o) { etiquette.classList.remove("visible"); return; }
  etTitre.textContent = o.titre || ""; etSous.textContent = o.sous || "";
  etAction.textContent = o.interactif ? "Cliquez pour approcher et jouer" : "Cliquez pour approcher";
  etiquette.classList.add("visible");
}
const progression = document.createElement("div"); progression.className = "progression"; progression.setAttribute("aria-label", "Parties du parcours");
const NB_POIS = 56, PALETTE = ["#e41e26", "#ffd400", "#49b33a", "#1d3fbb", "#e6007e", "#ff7a00"];
const pois = Array.from({ length: NB_POIS }, (_, i) => { const p = document.createElement("i"); p.style.setProperty("--c", PALETTE[(i * 7) % PALETTE.length]); progression.appendChild(p); return p; });
const blocParties = document.createElement("div"); blocParties.className = "parties"; progression.appendChild(blocParties);
const boutonsParties = PARTIES.map((pa) => {
  const b = document.createElement("button"); b.type = "button"; b.textContent = pa.nom;
  b.addEventListener("click", (e) => { e.stopPropagation(); allerA(pa.z + (pa.z === COULOIR.porte ? -1 : 4)); });
  blocParties.appendChild(b); return b;
});
function placerParties() { PARTIES.forEach((pa, i) => { boutonsParties[i].style.left = (Math.min(0.995, progressionPourZ(pa.z)) * 100).toFixed(2) + "%"; }); }
placerParties();
// clic sur la barre : on saute à cet endroit du parcours
progression.addEventListener("click", (e) => { const r = progression.getBoundingClientRect(); scrollTo({ top: THREE.MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1) * maxScroll(), behavior: "smooth" }); });
document.body.appendChild(progression);
let partieActive = -1;
function majPartie(z) {
  let a = 0; PARTIES.forEach((pa, i) => { if (z <= pa.z + 6) a = i; });
  if (a !== partieActive) { partieActive = a; boutonsParties.forEach((b, i) => b.classList.toggle("actif", i === a)); }
}
let poisPleins = -1;
function majProgression(p) {
  const n = Math.round(p * NB_POIS);
  if (n === poisPleins) return;
  poisPleins = n; pois.forEach((el, i) => el.classList.toggle("plein", i < n));
}

/* ---------- survol, clic, et manipulation des installations ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let survolee = null, surCiel = false, down = null, tenue = null;
const CIEL_ETIQ = { titre: "Le ciel", sous: "Cliquez pour lever la tête et voir les constellations", interactif: false };
const viser = (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); };
const toucher = (liste, max = 22) => { const h = ray.intersectObjects(liste, false)[0]; return h && h.distance < max ? h : null; };

addEventListener("pointermove", (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (etat === ETAT.ACCUEIL && rideau) {                       // le rideau tremble sous la souris : on peut cliquer dessus
    viser(e);
    if (rideau.survol) {
      document.body.classList.toggle("sur-rideau", rideau.survol(ray));
      // la souris sur le lac y laisse des ronds
      if (ray.ray.intersectPlane(planLac, souris3D) && (souris3D.distanceTo(derniereGoutte) > 0.6)) { goutte(rideau.lac, souris3D.x, souris3D.z, 0.6); derniereGoutte.copy(souris3D); sons.goutteSouris(); }
    } else { const h = ray.intersectObject(rideau.tole, false)[0]; if (h) rideau.secouer(); document.body.classList.toggle("sur-rideau", !!h); }
  }
  if (tenue) { viser(e); tenue.glisser(ray.ray); }
  else if (etat === ETAT.VIEWING && cam.etat.focus?.survoler && cam.etat.k > 0.8) { viser(e); cam.etat.focus.survoler(ray.ray); }
});
canvas.addEventListener("pointerdown", (e) => {
  down = { x: e.clientX, y: e.clientY };
  // on s'est approché d'une installation : on l'attrape (bras, disque, tissu, pot…)
  if (etat === ETAT.VIEWING && cam.etat.focus?.interactif && cam.etat.k > 0.8) {
    viser(e);
    const hit = toucher(cam.etat.focus.cibles, 12);
    if (hit && cam.etat.focus.saisir(hit, ray.ray)) { tenue = cam.etat.focus; down.pris = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} document.body.classList.add("tient"); }
  }
});
const relacher = () => { if (tenue) { tenue.lacher(); tenue = null; document.body.classList.remove("tient"); } };
canvas.addEventListener("pointerup", (e) => {
  const pris = down?.pris;
  relacher();
  if (!down || pris || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }   // glisser, pas un clic
  down = null;
  viser(e);
  if (etat === ETAT.ACCUEIL && rideau) {
    if (rideau.survol) { if (rideau.survol(ray)) { if (rideau.lien) window.open(rideau.lien, "_blank", "noopener"); else accueil.lancer(); } else if (ray.ray.intersectPlane(planLac, souris3D)) { goutte(rideau.lac, souris3D.x, souris3D.z, 1.6); plouf(); } }
    else if (ray.intersectObject(rideau.tole, false)[0]) accueil.lancer();
    return;
  }
  if (etat === ETAT.WALKING) {
    const hit = toucher(cibles);
    const st = hit && hit.object.userData.station;
    if (st?.lien) st.lien();
    else if (st) ouvrir(st);
    else if (!survolTitre && couloir.versLeCiel(ray.ray.origin, ray.ray.direction)) ouvrirCiel();           // clic vers le ciel : on lève la tête
    else if (ray.ray.intersectPlane(planEau, souris3D) && Math.abs(souris3D.x) < COULOIR.eau / 2) {
      goutte(eau, souris3D.x, souris3D.z, 1.6); plouf();                                                     // clic dans l'eau : un plouf
    }
  } else if (etat === ETAT.CIEL) {
    if (cam.etat.ciel > 0.9) fermerCiel();
  } else if (etat === ETAT.VIEWING) {
    const f = cam.etat.focus;
    const h = f && toucher(f.cibles, 12);
    // clic sur la photo : rien (plus de loupe, demande de goat) ; clic à côté = on recule
    if (f?.type === "oeuvre" && h) {}
    else if (!f?.interactif || !h) fermer();
  }
});
canvas.addEventListener("pointercancel", relacher);
addEventListener("keydown", (e) => { if (e.key === "Escape" && etat === ETAT.VIEWING) fermer(); if (e.key === "Escape" && etat === ETAT.CIEL) fermerCiel(); });
// au doigt (iPad) : glisser quand on regarde une œuvre ou le ciel = reculer, comme la molette
let doigt = null;
addEventListener("touchstart", (e) => { doigt = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
addEventListener("touchmove", (e) => {
  if (!doigt || e.touches.length !== 1) return;
  const d = Math.hypot(e.touches[0].clientX - doigt.x, e.touches[0].clientY - doigt.y);
  if (d < 40) return;
  if (etat === ETAT.VIEWING && !tenue && !cam.etat.focus?.interactif && cam.etat.k > 0.95) { doigt = null; fermer(); }
  else if (etat === ETAT.CIEL && cam.etat.ciel > 0.9) { doigt = null; fermerCiel(); }
}, { passive: true });
addEventListener("wheel", (e) => {
  if (etat === ETAT.VIEWING && !tenue && Math.abs(e.deltaY) > 4 && cam.etat.k > 0.95) fermer();
  if (etat === ETAT.CIEL && Math.abs(e.deltaY) > 4 && cam.etat.ciel > 0.9) fermerCiel();
}, { passive: true });

/* ---------- le ciel : on lève la tête ---------- */
function ouvrirCiel() {
  sons.scintille();
  setEtat(ETAT.CIEL); scrollGarde = scrollY;
  document.body.classList.add("verrou", "focus", "ciel");
  ciel.ouvrir();
  gsap.to(cam.etat, { ciel: 1, duration: reduit ? 0.01 : 2.8, ease: "sine.inOut", overwrite: true });
  gsap.to(ciel, { k: 1, duration: reduit ? 0.01 : 2.6, ease: "power2.inOut" });
}
function fermerCiel() {
  ciel.fermer();
  gsap.to(ciel, { k: 0, duration: reduit ? 0.01 : 0.8 });
  gsap.to(cam.etat, { ciel: 0, duration: reduit ? 0.01 : 2.4, ease: "sine.inOut", overwrite: true, onComplete: () => {
    document.body.classList.remove("verrou", "focus", "ciel", "survol");
    scrollTo({ top: scrollGarde, behavior: "instant" });
    setEtat(ETAT.WALKING);
  } });
}
$("#fermer").addEventListener("click", () => fermer());

const fiche = $("#fiche"), eclat = document.querySelector(".eclat");
let scrollGarde = 0;
/* ---------- annotations : quand on regarde une photo de près, des points sur ses détails ---------- */
const calqueNotes = document.createElement("div"); calqueNotes.className = "notes"; calqueNotes.setAttribute("aria-hidden", "true"); document.body.appendChild(calqueNotes);
// les points des annotations ne bloquent pas les clics : on les transmet à la scène (théière, valise…)
for (const ty of ["pointerdown", "pointerup"]) calqueNotes.addEventListener(ty, (e) => { if (e.target.closest(".note")) canvas.dispatchEvent(new PointerEvent(ty, e)); });
let notesDe = null, notesT = 0; const pNote = new THREE.Vector3();

/* ---------- le texte de la station : à l'écran, autour de l'élément (plus écrit en 3D sur le mur) ----------
   On arrive : d'abord l'élément seul un moment, puis le texte apparaît, puis les points jaunes.
   Il est posé dans la place libre à gauche / à droite (ou dessous si l'écran est étroit) et sa taille
   s'ajuste pour ne jamais être coupé. */
const calqueRecit = document.createElement("div"); calqueRecit.className = "recit"; calqueRecit.setAttribute("aria-live", "polite"); document.body.appendChild(calqueRecit);
let recitDe = null, tArrivee = 0, boitesRecit = [];
const RECIT_APRES = 1.1, NOTES_APRES = 1.9;                 // secondes après l'arrivée : la photo seule, puis le texte, puis les points
const echap = (t) => String(t ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
function rectEcran(f, R) {
  const w = f.cadreNotes?.w || R.largeur || 2, h = f.hauteurVue || 2, cy = f.cadreNotes?.cy ?? R.centreY ?? 1.8;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [sx, sy] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
    pNote.set(sx * w, cy + sy * h, 0); f.groupe.localToWorld(pNote); pNote.project(camera);
    const X = (pNote.x * 0.5 + 0.5) * innerWidth, Y = (-pNote.y * 0.5 + 0.5) * innerHeight;
    x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  return { x0: Math.max(0, x0), x1: Math.min(innerWidth, x1), y0: Math.max(0, y0), y1: Math.min(innerHeight, y1) };
}
function poserRecit(f, R) {
  calqueRecit.innerHTML = `<div class="recit-g">${R.date ? `<p class="recit-date">${echap(R.date)}</p>` : ""}<h3 class="recit-titre">${echap(R.titre)}</h3>${(R.technique || []).map((t) => `<p class="recit-tech">${echap(t)}</p>`).join("")}</div>`
    + `<div class="recit-d">${(R.paragraphes || []).map((p, i) => `<p${/^Sources\s?:/.test(p) ? ' class="source"' : i === 0 && /^[A-Za-zÀ-ÖØ-öø-ÿ]/.test(p) ? ' class="lettrine"' : ""}>${echap(p)}</p>`).join("")}</div>`;
  const G = calqueRecit.firstChild, D = calqueRecit.lastChild;
  for (const el of [G, D]) el.style.maxHeight = "";
  const W = innerWidth, H = innerHeight, M = W < 900 ? 22 : 36, HAUT_UI = 96, BAS_UI = 70;
  const r = rectEcran(f, R);
  const espG = r.x0 - 2 * M, espD = W - r.x1 - 2 * M;
  const place = (el, x, y, w) => { el.style.left = Math.round(x) + "px"; el.style.top = Math.round(y) + "px"; el.style.width = Math.round(w) + "px"; };
  let hMax, cotes;
  if (espG >= 170 && espD >= 220) {                          // comme sur le mur : le titre à gauche, le texte à droite
    const wG = Math.min(espG, 300), wD = Math.min(espD, 460), y = Math.max(HAUT_UI, r.y0);
    place(G, r.x0 - M - wG, y, wG); place(D, r.x1 + M, y, wD);
    G.style.textAlign = "right"; hMax = H - y - BAS_UI; cotes = "deux";
  } else if (Math.max(espG, espD) >= 250) {                   // un seul côté a de la place : tout de ce côté
    const droite = espD >= espG, w = Math.min(droite ? espD : espG, 460), x = droite ? r.x1 + M : r.x0 - M - w;
    const y = Math.max(HAUT_UI, r.y0);
    place(G, x, y, w); place(D, x, y, w); G.style.textAlign = "left"; hMax = H - y - BAS_UI; cotes = "pile";
  } else {                                                    // écran étroit (iPad à la verticale) : un panneau sombre en bas
    calqueRecit.dataset.cotes = "bas";
    const w = Math.min(W - 2 * M, 680), x = (W - w) / 2;
    const fond = document.createElement("i"); fond.className = "recit-fond"; calqueRecit.prepend(fond);
    calqueRecit.style.setProperty("--t", "15px");
    place(G, x, 0, w); place(D, x, 0, w); G.style.textAlign = "left";
    const hTexte = () => G.offsetHeight + D.offsetHeight + 14;
    let t = 15; while (hTexte() > H * 0.5 && t > 13) { t -= 0.5; calqueRecit.style.setProperty("--t", t + "px"); }
    const haut = Math.max(H * 0.42, H - BAS_UI - hTexte());
    G.style.top = Math.round(haut) + "px"; D.style.top = Math.round(haut + G.offsetHeight + 14) + "px";
    // trop long même en petit : le texte défile dans le panneau (jamais coupé)
    D.style.maxHeight = Math.max(80, H - BAS_UI + 30 - (haut + G.offsetHeight + 14)) + "px";
    fond.style.top = Math.round(haut - 36) + "px";
    boitesRecit = [[0, W, haut - 36, H]];
    return;
  }
  calqueRecit.dataset.cotes = cotes;
  // taille du texte : la plus grande qui tient en hauteur
  let t = W < 900 ? 15 : 17;
  const hauteur = () => (cotes === "deux" ? Math.max(G.offsetHeight, D.offsetHeight) : G.offsetHeight + D.offsetHeight + 18);
  const empiler = () => { if (cotes === "pile") D.style.top = (G.offsetTop + G.offsetHeight + 18) + "px"; };
  calqueRecit.style.setProperty("--t", t + "px"); empiler();
  while (hauteur() > hMax && t > 10.5) { t -= 0.5; calqueRecit.style.setProperty("--t", t + "px"); empiler(); }
  boitesRecit = [G, D].map((el) => [el.offsetLeft - 10, el.offsetLeft + el.offsetWidth + 10, el.offsetTop - 6, el.offsetTop + el.offsetHeight + 6]);
}
function majRecit() {
  const f = etat === ETAT.VIEWING ? cam.etat.focus : null;
  const arrive = f && cam.etat.k > 0.97 && cam.etat.zoom < 0.05;
  if (!arrive) { tArrivee = 0; recitDe = null; calqueRecit.classList.remove("visible"); return; }
  if (!tArrivee) tArrivee = performance.now();
  const R = f.groupe?.userData.recit, ecoule = (performance.now() - tArrivee) / 1000;
  if (!R || ecoule < RECIT_APRES) return;
  if (recitDe !== f) { recitDe = f; poserRecit(f, R); }
  calqueRecit.classList.add("visible");
}
addEventListener("resize", () => { recitDe = null; });
function majNotes() {
  const f = etat === ETAT.VIEWING ? cam.etat.focus : null;
  const montre = f?.notes?.length && cam.etat.k > 0.97 && cam.etat.zoom < 0.05 && tArrivee && performance.now() - tArrivee > NOTES_APRES * 1000;
  if (f !== notesDe) {
    notesDe = f; calqueNotes.innerHTML = "";
    (f?.notes || []).forEach((n, i) => { const d = document.createElement("div"); d.className = "note " + (n.u < 0.5 ? "g" : "d"); d.style.setProperty("--i", i); d.innerHTML = `<b></b><i></i><span>${n.t}</span>`; calqueNotes.appendChild(d); n.el = d; });
  }
  if (!!montre !== calqueNotes.classList.contains("visible") && montre) sons.pop();
  calqueNotes.classList.toggle("visible", !!montre);
  // à l'arrivée, toutes les explications ; puis il ne reste que les points (survol = l'explication)
  if (!montre) { notesT = 0; calqueNotes.classList.remove("repos"); return; }
  if (!notesT) notesT = performance.now();
  calqueNotes.classList.toggle("repos", performance.now() - notesT > 2600 + f.notes.length * 250);
  // obstacles : le texte de la station (jamais d'étiquette dessus) puis les étiquettes déjà posées
  const poses = recitDe === f ? boitesRecit.slice() : [];
  for (const n of f.notes) {
    pNote.copy(n.p); f.groupe.localToWorld(pNote); pNote.project(camera);
    const x = (pNote.x * 0.5 + 0.5) * innerWidth, y = (-pNote.y * 0.5 + 0.5) * innerHeight;
    n.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (!n.lw) { n.lw = n.el.lastChild.offsetWidth || 200; n.lh = n.el.lastChild.offsetHeight || 22; }
    // côté (et largeur) : le premier essai qui ne touche ni un texte ni une autre étiquette
    const essai = (cote, w, dy) => {
      const r = cote === "d" ? [x + 50, x + 50 + w] : [x - 50 - w, x - 50];
      const h = n.lh * (n.lw / w), t = y - 11 + dy;
      const ok = r[0] > 8 && r[1] < innerWidth - 8 && t > 8 && t + h < innerHeight - 8 && !poses.some((q) => r[0] < q[1] && r[1] > q[0] && t < q[3] + 4 && t + h > q[2] - 4);
      return { cote, w, r, h, t, dy, ok };
    };
    const pref = n.u < 0.5 ? "g" : "d", autre = pref === "d" ? "g" : "d";
    const w0 = Math.min(n.lw, 290);
    let c = null;
    // d'abord à hauteur du point, puis décalée en dessous / au-dessus (le trait suit en biais)
    for (const dy of [0, 1, -1, 2, -2, 3]) {
      for (const [co, w] of [[pref, w0], [autre, w0], [pref, Math.min(w0, 200)], [autre, Math.min(w0, 200)]]) {
        const e = essai(co, w, dy * (n.lh + 8)); if (e.ok) { c = e; break; }
      }
      if (c) break;
    }
    c ||= essai(pref, w0, 0);
    poses.push([c.r[0], c.r[1], c.t, c.t + c.h]);
    if (n.cote !== c.cote) { n.el.classList.toggle("d", c.cote === "d"); n.el.classList.toggle("g", c.cote === "g"); n.cote = c.cote; }
    if (n.mw !== c.w) { n.el.lastChild.style.maxWidth = Math.round(c.w) + "px"; n.mw = c.w; }
    if (n.dy !== c.dy) {
      n.dy = c.dy; n.el.lastChild.style.top = (c.dy - 11) + "px";
      const L = Math.hypot(50, c.dy), a = Math.atan2(c.dy, c.cote === "d" ? 50 : -50);
      n.el.firstChild.style.cssText = `width:${L.toFixed(1)}px;transform:rotate(${a.toFixed(3)}rad)`;
    }
  }
}
function majVoisines() { document.body.classList.toggle("focus-photo", cam.etat.focus?.type === "oeuvre"); }
function ouvrir(o) {
  sons.approche();
  setEtat(ETAT.VIEWING);
  cam.etat.zoomCible = 0; cam.etat.zoom = 0;
  scrollGarde = scrollY;
  document.body.classList.add("verrou", "focus"); document.body.classList.remove("survol");
  document.body.classList.toggle("manip", !!o.interactif);
  cam.etat.focus = o; majVoisines();
  gsap.to(cam.etat, { k: 1, duration: reduit ? 0.01 : 1.9, ease: "power3.inOut", overwrite: true });
  gsap.to(o, { k: 1, duration: reduit ? 0.01 : 2.2, ease: "power2.inOut", overwrite: true });
  gsap.delayedCall(reduit ? 0 : 1.2, () => { if (etat === ETAT.VIEWING) { fiche.classList.add("ouverte"); fiche.setAttribute("aria-hidden", "false"); } });
}
function fermer() {
  if (cam.etat.focus) sons.recul();
  relacher();
  cam.etat.zoomCible = 0; document.body.classList.remove("focus-photo");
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
  renderer.setSize(innerWidth, innerHeight, false); bloom.taille();
  const dpr = Math.min(devicePixelRatio, 2);
  eau.getRenderTarget().setSize(Math.round(innerWidth * dpr * 0.5 * qualiteEau), Math.round(innerHeight * dpr * 0.5 * qualiteEau));
});
let qualiteEau = mobile ? 0.6 : 1;

/* ---------- boucle unique ---------- */
let tPrec = performance.now();
let t = 0, fps = { n: 0, somme: 0, fait: false, calme: 0 };
const derniereGoutte = new THREE.Vector3(); let tGoutte = 0;
// plouf : un petit bruit d'eau fabriqué (bruit filtré qui descend + « bloup » sinusoïdal)
// les objets qui tombent dans le bassin y font des ronds (coordonnées du monde)
window.__ronds = (x, zz, f = 1) => goutte(eau, x, zz, f);
function plouf() {
  if (estMuet()) return;
  const a = audio(), t0 = a.currentTime;
  const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(900, t0); o.frequency.exponentialRampToValueAtTime(240, t0 + 0.16);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 0.25);
}
let titreSurvole = false, zSonPrec = 0;
// le premier geste (clic, touche) réveille le son : la rue démarre (étouffée si le rideau est fermé)
for (const ty of ["pointerdown", "pointerup", "touchend", "keydown"]) addEventListener(ty, () => { if (!estMuet()) { audio(); sons.demarrerAmbiance({ derriereRideau: etat === ETAT.ACCUEIL }); radio.fond(); } }, { once: false, passive: true });
// boutons et liens : un petit tic au survol, un clic
addEventListener("pointerover", (e) => { const b = e.target.closest?.("button, a"); if (b && !b.contains(e.relatedTarget)) sons.survol(); });
addEventListener("click", (e) => { if (e.target.closest?.("button, a")) sons.clic(); });
const planLac = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.34);
const souris3D = new THREE.Vector3(), planEau = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.22);

function boucle() {
  const now = performance.now(); const dt = Math.min((now - tPrec) / 1000, 0.05); tPrec = now;
  t += dt;

  // la prochaine image est demandée tout de suite : une erreur dans une station ne fige plus tout le site
  requestAnimationFrame(boucle);
  if (enPause) { tPrec = performance.now(); return; }
  if (etat !== ETAT.VIEWING && etat !== ETAT.CIEL && etat !== ETAT.MUSIQUE) cam.etat.progression = scrollY / maxScroll();
  cam.maj(dt);
  majRecit(); majNotes();
  const z = cam.etat.z;

  // lanterne : un peu devant et au-dessus de nous → zones de lumière qui avancent avec le visiteur
  lanterne.position.set(0, 3.4, camera.position.z - 3.5);

  majLumieres(z, dt);
  rideau?.maj(dt, t, z);
  for (const s of stations) { try { s.maj(dt, t, z); } catch (err) { if (!s.erreur) { s.erreur = true; console.error("station", s.type, err); } } }
  titres.maj(z, t, dt, survolTitre);
  if (installationsLoin.length) cacherLoin(installationsLoin, z, 60);
  ciel.maj(dt, reduit ? 0 : t);
  { const c = THREE.MathUtils.smoothstep(cam.etat.ciel, 0.05, 0.95); scene.fog.density = 0.03 + Math.pow(c, 1.6) * 0.75 + voile.k * voile.k * 4; scene.fog.color.copy(FOG_C).lerp(scene.background, Math.min(1, voile.k * 1.5)); if (rideau?.fente && voile.k > 0) rideau.fente.material.opacity *= Math.pow(1 - voile.k, 3); couloir.fondu(c); }
  couloir.maj(z, t);
  flottants.maj(reduit ? 0 : t);
  particules.maj(reduit ? 0 : t);
  eau.material.uniforms.uTemps.value = t;

  // survol (pas pendant qu'on regarde une œuvre)
  if (etat !== ETAT.WALKING) survolTitre = null;
  if (etat === ETAT.WALKING) {
    ray.setFromCamera(ndc, camera);
    const hit = toucher(cibles);
    const o = hit ? hit.object.userData.station || null : null;
    survolTitre = o ? null : ray.intersectObjects(titres.faces, false).find((h) => h.object.parent.visible) || null;
    const versCiel = !o && !survolTitre && z > COULOIR.porte + 8 && couloir.versLeCiel(ray.ray.origin, ray.ray.direction);
    if (survolTitre && !titreSurvole) sons.survol("titre");
    titreSurvole = !!survolTitre;
    if (o !== survolee || versCiel !== surCiel) {
      if (o) sons.survol("objet");
      survolee = o; surCiel = versCiel;
      document.body.classList.toggle("survol", !!o || versCiel);
      montrerEtiquette(mobile ? null : (o || (versCiel ? CIEL_ETIQ : null)));
    }
    // ronds dans l'eau sous la souris
    if (ray.ray.intersectPlane(planEau, souris3D)) {
      eau.material.uniforms.uSouris.value.copy(souris3D);
      // la souris qui glisse sur le bassin laisse des gouttes derrière elle
      if (Math.abs(souris3D.x) < COULOIR.eau / 2 && !o && (souris3D.distanceTo(derniereGoutte) > 0.45 || t - tGoutte > 1.2) && curseur.bouge) {
        goutte(eau, souris3D.x, souris3D.z, 0.55); derniereGoutte.copy(souris3D); tGoutte = t; curseur.bouge = false; sons.goutteSouris();
      }
    }
  }
  else if (survolee || surCiel) { survolee = null; surCiel = false; document.body.classList.remove("survol"); montrerEtiquette(null); }
  if (survolee || surCiel) etiquette.style.transform = `translate(${curseur.x + 18}px, ${curseur.y + 14}px)`;
  majProgression(etat === ETAT.VIEWING || etat === ETAT.CIEL || etat === ETAT.MUSIQUE ? scrollGarde / maxScroll() : scrollY / maxScroll());
  for (const o of stations) o.survol += ((o === survolee || o === cam.etat.focus ? 1 : 0) - o.survol) * (1 - Math.exp(-dt * 6));
  const u = eau.material.uniforms.uForce; u.value += ((etat === ETAT.WALKING ? 1 : 0) - u.value) * dt;

  // aide en bas
  aide.classList.toggle("cache", scrollY > 40 || etat !== ETAT.WALKING);
  majPartie(z);
  sons.maj(dt, { z, marche: etat === ETAT.WALKING || etat === ETAT.INTRO || etat === ETAT.ACCUEIL, etat });
  // les grandes portes du fond s'ouvrent quand on approche
  if (zSonPrec > COULOIR.porte + 9 && z <= COULOIR.porte + 9) sons.portes();
  zSonPrec = z;

  // les portes sont ouvertes, on entre dans la lumière qui est derrière : passé le seuil, elle remplit
  // tout l'écran (fondu), puis devient le fond de la fin
  { const k = THREE.MathUtils.clamp((COULOIR.porte + 0.5 - z) / 4, 0, 1), e = k * k * (3 - 2 * k);
    const ef = Math.max(etat === ETAT.ACCUEIL ? 0 : e, eclatForce);
    eclat.style.visibility = ef > 0.001 ? "visible" : "hidden"; if (ef > 0.001) eclat.style.opacity = ef.toFixed(3); }
  // passage de la porte lumineuse → la fin
  if (etat === ETAT.WALKING && z < COULOIR.porte - 3 && scrollY / maxScroll() > 0.975) boucler();

  rideau?.avantRendu?.(renderer, scene, camera, [ciel.champ, ciel.dome]);
  bloom.rendre(scene, camera);
  rideau?.apresRendu?.();

  // qualité adaptative : si les 90 premières images sont lentes, on baisse la résolution
  // tablette : qualité réglée en continu. Si ça rame quelque part (moyenne sur ~1 s sous 40 images/s),
  // la netteté baisse d'un cran (jusqu'à 0,75) ; quand c'est de nouveau fluide un moment, elle remonte.
  if (LEGER && etat !== ETAT.LOADING) {
    fps.n++; fps.somme += Math.min(dt, 0.1);
    if (fps.n === 60) {
      const moy = fps.somme / 60, r = renderer.getPixelRatio();
      fps.n = 0; fps.somme = 0;
      if (moy > 1 / 40 && r > 0.76) { renderer.setPixelRatio(Math.max(0.75, r - 0.125)); bloom.taille(); fps.calme = 0; }
      else if (moy < 1 / 56 && r < 1) { if (++fps.calme >= 4) { renderer.setPixelRatio(Math.min(1, r + 0.125)); bloom.taille(); fps.calme = 0; } }
      else fps.calme = 0;
    }
  } else if (!fps.fait && etat !== ETAT.LOADING) {
    fps.n++; fps.somme += dt;
    if (fps.n === 90) {
      fps.fait = true;
      if (fps.somme / 90 > 1 / 40) {
        renderer.setPixelRatio(1); bloom.taille(); qualiteEau = 0.5;
        const dpr = Math.min(devicePixelRatio, 2);
        eau.getRenderTarget().setSize(Math.round(innerWidth * dpr * 0.5 * qualiteEau), Math.round(innerHeight * dpr * 0.5 * qualiteEau));
      }
    }
  }
}

/* ---------- démarrage ---------- */
(async () => {
  await Promise.all([document.fonts.load('400 64px "Manrope"'), document.fonts.load('700 64px "Manrope"'), document.fonts.load('800 64px "Manrope"'), document.fonts.load('400 64px "Bodoni Moda"'), document.fonts.load('400 64px "Alfa Slab One"'), document.fonts.load('400 64px "Rakkas"', "نجوم"), document.fonts.load('400 64px "Rakkas"', "A")]);
  creerStations();
  titres = await creerTitres(scene);
  preparerLoin();
  const nbSimples = simplifierMatieres(scene); if (LEGER) setTimeout(() => simplifierMatieres(scene), 8000);
  if (LEGER) console.info(`tablette : ${nbSimples} objets en matières simples`);
  await charge;
  renderer.compile(scene, camera);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  // le ciel du chargement (les vraies étoiles de l'accueil) : puis le lac, la porte et le titre sortent du noir
  if (accueil) {
    await new Promise((r) => setTimeout(r, Math.max(0, 3500 - (performance.now() - tCiel))));
    cielSeul = false;
    gsap.to(voile, { k: 0, duration: reduit ? 0.01 : 5.5, ease: "power2.inOut" });
  }
  if (accueil) { requestAnimationFrame(boucle); await sequenceAccueil(); }
  entrerDansLaRuelle();
})();

function entrerDansLaRuelle() {
  setEtat(ETAT.INTRO);
  document.body.classList.remove("chargement");
  // entrée (sans l'accueil) : on arrive en glissant depuis un peu plus loin
  if (!accueil) cam.etat.z = Z_DEPART + 4;
  gsap.from(".haut, .aide", { opacity: 0, y: -10, duration: 1.4, delay: 0.6, stagger: 0.15, clearProps: "opacity,transform" });
  setTimeout(() => setEtat(ETAT.WALKING), 600);
  if (!accueil) requestAnimationFrame(boucle);
}

/* L'accueil (au début ET à la fin : la boucle). On est au milieu de l'eau, devant la grande porte.
   En boucle, le texte qui flotte invite à réserver, et la porte nous refait entrer dans la médina. */
async function sequenceAccueil(boucleFin = false) {
  setEtat(ETAT.ACCUEIL); document.body.classList.remove("chargement");
  document.body.classList.add("accueil-actif", "verrou");
  accueil.pret();
  await accueil.parti;
  audio();
  document.body.classList.remove("accueil-actif");
  rideau.ouvrir(); sons.demarrerAmbiance({ derriereRideau: ACCUEIL !== "eau" }); sons.ouvrirAmbiance();
  await new Promise((r) => gsap.to(cam.etat, { zForce: Z_DEPART, duration: reduit ? 0.01 : (ACCUEIL === "eau" ? 7.5 : 4.2), delay: reduit ? 0 : (ACCUEIL === "eau" ? 0.6 : 1.1), ease: "power2.inOut", onComplete: r }));
  scrollTo(0, 0); cam.etat.progression = 0; cam.etat.zForce = null;
  document.body.classList.remove("verrou");
}
// au bout de la médina, on ressort… au milieu de l'eau, devant la porte : une boucle sans fin
let eclatForce = 0;
async function boucler() {
  setEtat(ETAT.ACCUEIL);
  eclatForce = 1;                                              // la lumière de la porte couvre le saut
  // blanc plein TOUT DE SUITE (la boucle ne l'appliquait qu'à l'image suivante : on était encore à ~80 %),
  // et on laisse le navigateur l'afficher avant le gros travail (accueil, lac) : sinon, sur iPad, une image
  // noire passait par-dessous pendant le chargement
  eclat.style.visibility = "visible"; eclat.style.opacity = "1";
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  document.body.classList.add("accueil-actif", "verrou");
  accueil = monterAccueil({ onMusique: (x, y) => ouvrirMusique(x, y), onEntretien: ouvrirEntretien, titre: false, texte: "Recommencer la visite", reserver: true, sous: "Retour au début de la médina",
    icone: `<svg class="accueil-recommencer" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>` });
  document.body.classList.add("fin-boucle");
  accueil.progression(1);
  rideau = creerArrivee(scene, renderer, { onOuvrir: () => accueil.lancer(), titre: TITRE_FIN, lien: LIEN_RESA, molette: false });   // à la fin : on ne repart qu'avec le bouton
  scrollTo(0, 0); cam.etat.progression = 0;
  gsap.killTweensOf(cam.etat); cam.etat.zForce = Z_ACCUEIL; cam.etat.z = Z_ACCUEIL;
  // on garde l'écran blanc tant que l'accueil n'est pas prêt à être dessiné (sinon, sur iPad, une image noire passait)
  try { await renderer.compileAsync?.(scene, camera); } catch (e) {}
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  gsap.to({ k: 1 }, { k: 0, duration: 2.6, delay: 0.3, ease: "sine.inOut", onUpdate() { eclatForce = this.targets()[0].k; } });
  await sequenceAccueil(true);
  document.body.classList.remove("fin-boucle");
  entrerDansLaRuelle();
}

/* L'icône « faites défiler » : le sens dépend de l'appareil. On ne peut pas lire le réglage avant le
   premier geste ; on part de l'habitude (Mac et tactile : défilement « naturel », on pousse vers le haut),
   puis on corrige au premier coup de molette (Safari dit si le sens est inversé). */
{
  const aide = $("#aide"), txt = aide.querySelector(".aide-txt");
  const regler = (pave, inverse) => { aide.classList.toggle("pave-mode", inverse); txt.textContent = matchMedia("(pointer: coarse)").matches ? "Glissez vers le haut" : inverse ? (pave ? "Deux doigts vers le haut" : "Molette vers le haut") : "Molette vers le bas"; };
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  regler(mac, mac || matchMedia("(pointer: coarse)").matches);
  addEventListener("wheel", (e) => {
    const pave = e.deltaMode === 0 && Math.abs(e.deltaY) < 50 && !Number.isInteger(e.deltaY * 1) || Math.abs(e.deltaX) > 0;
    if (typeof e.webkitDirectionInvertedFromDevice === "boolean") regler(pave, e.webkitDirectionInvertedFromDevice);
    else if (!mac) regler(pave, false);
  }, { passive: true, once: true });
}

// pour les tests automatiques
function allerDirect(z) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zDepuisProgression(m) > z) lo = m; else hi = m; }
  scrollTo({ top: lo * maxScroll(), behavior: "instant" });
}
window.__hajjaj = { renderer, bloom, aller: allerDirect, ouvrir, fermer, scene, ciel, particules, eau, couloir, get stations() { return stations; }, cam, camera, get etat() { return etat; } };

/* ---------- « Sa musique » : les cassettes en calque, sans quitter le couloir ---------- */
let musique = null, enPause = false;
let musiqueDepuisAccueil = false;
// depuis le ghetto-blaster (on s'en est approché) : on quitte le focus sans animation, le calque le cache
function musiqueDepuisFocus() {
  if (etat !== ETAT.VIEWING) return;
  relacher(); gsap.killTweensOf(cam.etat);
  const o = cam.etat.focus; if (o) { gsap.killTweensOf(o); o.k = 0; }
  fiche.classList.remove("ouverte"); cam.etat.k = 0; cam.etat.focus = null;
  document.body.classList.remove("focus", "manip", "focus-photo");
  setEtat(ETAT.WALKING);
  ouvrirMusique();
}
async function ouvrirMusique(x = curseur.x || innerWidth / 2, y = curseur.y || innerHeight / 2) {
  if (etat !== ETAT.WALKING && etat !== ETAT.ACCUEIL) return;
  musiqueDepuisAccueil = etat === ETAT.ACCUEIL;
  setEtat(ETAT.MUSIQUE); if (!musiqueDepuisAccueil) scrollGarde = scrollY;
  document.body.classList.add("verrou", "musique");
  if (!musique) { const { monterCassettes } = await import("./cassettes.js?v=67"); musique = await monterCassettes({ auFermer: fermerMusique }); }
  document.querySelector(".kas-retour span").textContent = musiqueDepuisAccueil ? "Revenir à l'accueil" : "Revenir dans la ruelle";
  musique.ouvrir(x, y);
  setTimeout(() => { if (etat === ETAT.MUSIQUE) enPause = true; }, 1300);    // le couloir est caché : on arrête de le dessiner
}
function fermerMusique() {
  if (musiqueDepuisAccueil) { enPause = false; setEtat(ETAT.ACCUEIL); document.body.classList.remove("musique"); return; }
  enPause = false;
  document.body.classList.remove("verrou", "musique");
  scrollTo({ top: scrollGarde, behavior: "instant" });
  setEtat(ETAT.WALKING);
}
/* ---------- l'entretien avec Jenny, depuis l'écran de fin (js/entretien.js) : même canvas, la médina est en pause ---------- */
let entretien = null, entretienCharge = false;
async function ouvrirEntretien() {
  if (etat !== ETAT.ACCUEIL || entretienCharge) return;
  entretienCharge = true;
  try {
    if (!entretien) { const { monterEntretien } = await import("./entretien.js?v=67"); entretien = await monterEntretien({ renderer, bloom, auFermer: () => { enPause = false; setEtat(ETAT.ACCUEIL); }, surEcoute: (oui) => radio.silence?.(oui) }); }
    if (etat !== ETAT.ACCUEIL) return;
    setEtat(ETAT.MUSIQUE);
    await entretien.ouvrir({ auNoir: () => { enPause = true; } });
  } catch (err) { console.error("entretien", err); enPause = false; setEtat(ETAT.ACCUEIL); }
  finally { entretienCharge = false; }
}
document.querySelector(".cassette-lien")?.addEventListener("click", (e) => { e.preventDefault(); ouvrirMusique(e.clientX, e.clientY); });
if (hashDepart === "#musique") charge.then(() => setTimeout(() => ouvrirMusique(), 900));

// le son : on peut le couper à tout moment, partout (couloir et « Sa musique »)
document.querySelector(".son").addEventListener("click", (e) => {
  const b = e.currentTarget, m = !estMuet(); couperSon(m);
  b.classList.toggle("muet", m); b.setAttribute("aria-pressed", String(m)); b.setAttribute("aria-label", m ? "Remettre le son" : "Couper le son");
});
