/* L'accueil : un grand mur fait des rangées d'objets que Hajjaj empile dans ses cadres (boîtes de thé,
   canettes, conserves, boules…). Chaque rangée défile en sens inverse de ses voisines, à sa propre vitesse ;
   la molette les emballe. Le mur est éclairé « de nuit », comme une œuvre de la ruelle (halo chaud au
   centre, pénombre autour), pour que le passage vers la médina garde la même ambiance.
   Par-dessus : le titre de l'expo, qui se développe comme celui de la ruelle (même shader) et s'épaissit
   au survol. « Commencer l'expérience » : la lumière baisse, le titre brûle, les rangées filent chacune
   de son côté et le mur s'ouvre sur la ruelle. Tout en transform (une seule boucle).
   RANGEES : les bandes (une image par rangée, répétée à l'infini). Provisoire : les rangées d'objets des
   cadres des photos, en attendant celles de goat. */
import * as THREE from "three";
import { textureTitre, vertTitre, fragTitre } from "./titles.js";
import { TITRES } from "./data.js";

const R = (n, w, h) => ({ src: `assets/home/rangee-${n}.webp`, w, h });
const RANGEES = [
  R("harira", 1110, 252), R("billie-eilish", 473, 92), R("caravane", 502, 69), R("keziah-jones", 472, 93),
  R("souad-massi", 469, 92), R("tbel", 516, 59), R("lee-scratch-perry", 492, 82), R("maia-barouh", 486, 82),
  R("kente", 491, 78), R("tierra-whack", 722, 82), R("yakut", 472, 93),
];

export function monterAccueil({ onMusique } = {}) {
  const el = document.createElement("section");
  el.className = "accueil"; el.setAttribute("aria-label", "Accueil");
  el.innerHTML = `<div class="accueil-mur" aria-hidden="true"></div><div class="accueil-nuit" aria-hidden="true"></div>
    <canvas class="accueil-titre" aria-label="Hassan Hajjaj · My Rock Stars"></canvas>
    <div class="accueil-centre">
      <button class="accueil-go" type="button" disabled><span class="accueil-go-txt">Chargement <b>0</b> %</span></button>
      <button class="accueil-musique" type="button"><svg viewBox="0 0 28 18" width="22" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="1" width="26" height="16" rx="2"/><circle cx="9" cy="8" r="2.6"/><circle cx="19" cy="8" r="2.6"/><path d="M7 17l2-4h10l2 4"/></svg>Choisir la musique</button>
    </div>`;
  document.body.appendChild(el);
  const mur = el.querySelector(".accueil-mur"), go = el.querySelector(".accueil-go"), goTxt = el.querySelector(".accueil-go-txt");
  el.querySelector(".accueil-musique").addEventListener("click", (e) => onMusique?.(e.clientX, e.clientY));

  /* ---------- le mur ---------- */
  let rangees = [];
  function construire() {
    mur.innerHTML = "";
    const H = Math.round(Math.max(innerHeight / 16, 42));
    const n = Math.ceil(innerHeight / H) + 1;
    const anciennes = rangees;
    rangees = [];
    for (let i = 0; i < n; i++) {
      const src = RANGEES[(i * 7) % RANGEES.length];          // mélangées, pas dans l'ordre
      const tuile = H * src.w / src.h, copies = Math.ceil(innerWidth / tuile) + 2;
      const r = document.createElement("div"); r.className = "accueil-rangee"; r.style.height = H + "px";
      const b = document.createElement("div"); b.className = "accueil-bande";
      b.style.width = tuile * copies + "px"; b.style.backgroundImage = `url(${src.src})`; b.style.backgroundSize = `${tuile}px ${H}px`;
      r.appendChild(b); mur.appendChild(r);
      const sens = i % 2 ? 1 : -1;
      rangees.push({ b, r, sens, tuile, vitesse: 16 + ((i * 37) % 7) * 7, x: anciennes[i]?.x ?? -Math.random() * tuile, sortie: 0 });
    }
  }
  construire();
  rangees.forEach((Rg, i) => { Rg.r.animate([{ transform: `translateX(${-Rg.sens * 110}vw)` }, { transform: "none" }], { duration: 1500, delay: 80 + i * 45, easing: "cubic-bezier(.2,.75,.15,1)", fill: "backwards" }); });

  let boost = 0;
  el.addEventListener("wheel", (e) => { boost = Math.min(boost + Math.abs(e.deltaY) * 0.02, 14); }, { passive: true });

  /* ---------- le titre (même shader que dans la ruelle) ---------- */
  const cv = el.querySelector(".accueil-titre");
  const rendu = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.z = 10;
  let titre = null, ratioT = 1.92, mats = [], app = 0, disp = 0, lettres = null, surTitre = null;
  const T = TITRES.find((t) => t.intro);
  Promise.all([document.fonts.load('400 100px "Rakkas"', T.ar), document.fonts.load('400 100px "Alfa Slab One"'), document.fonts.load('400 58px "Manrope"')]).then(() => {
    const { tex, ratio, lettres: Lt } = textureTitre(T); ratioT = ratio; lettres = Lt;
    const geo = new THREE.PlaneGeometry(6, 6 / ratio);
    titre = new THREE.Group(); scene.add(titre);
    for (let k = 6; k >= 0; k--) {
      const m = new THREE.ShaderMaterial({ vertexShader: vertTitre, fragmentShader: fragTitre, transparent: true, depthWrite: false,
        uniforms: { map: { value: tex }, uApp: { value: 0 }, uDisp: { value: 0 }, uTemps: { value: 0 }, uSombre: { value: k === 0 ? 1.0 : 0.5 - k * 0.04 }, uGraine: { value: 3.1 }, uGras: { value: 0 }, uSouris: { value: new THREE.Vector2() } } });
      Object.assign(m.uniforms, Lt.uniforms);
      const mesh = new THREE.Mesh(geo, m); mesh.position.z = -k * 0.022; mesh.renderOrder = 10 - k; titre.add(mesh); mats.push(m);
    }
    taille();
  });
  function taille() {
    const w = innerWidth, h = innerHeight;
    rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // le titre occupe ~70 % de la largeur (moins s'il manque de hauteur), un peu au-dessus du centre
    const hv = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 10, lv = hv * cam.aspect;
    if (titre) { const s = Math.min(lv * 0.72 / 6, hv * 0.55 / (6 / ratioT)); titre.scale.setScalar(s); titre.position.y = hv * 0.1; }
  }
  taille();
  addEventListener("resize", () => { if (actif) { construire(); taille(); } });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  el.addEventListener("pointermove", (e) => {
    if (!titre) return;
    v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
    const h = !depart && ray.intersectObject(titre.children[6], false)[0];
    surTitre = h ? h.uv.clone() : null;
  });

  /* ---------- boucle ---------- */
  let actif = true, depart = 0, tDepart = 0, raf = 0, tPrec = performance.now();
  const t0 = performance.now();
  function boucle(t) {
    const dt = Math.min(0.05, (t - tPrec) / 1000); tPrec = t;
    const ts = (t - t0) / 1000;
    boost *= Math.exp(-dt * 2.2);
    for (const Rg of rangees) {
      const v = Rg.vitesse * (1 + boost) + (depart ? Rg.sortie * Rg.sortie * 2200 : 0);
      Rg.x += Rg.sens * v * dt;
      if (depart && ts - tDepart > 0.7) Rg.sortie = Math.min(1, Rg.sortie + dt * (0.45 + Rg.vitesse / 90));
      const x = depart ? Rg.x : ((Rg.x % Rg.tuile) + Rg.tuile) % Rg.tuile - Rg.tuile;
      Rg.b.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    }
    if (titre) {
      // apparition lente (comme dans la ruelle), lettres qui se soulèvent au survol, et ça brûle au départ
      if (ts > 1.4) app = Math.min(1, app + dt * 0.3);
      lettres.maj(dt, depart ? null : surTitre);
      if (depart) disp = Math.min(1, disp + dt * 0.75);
      titre.rotation.y = Math.sin(ts * 0.3) * 0.04; titre.rotation.x = Math.sin(ts * 0.23) * 0.02;
      for (const m of mats) { m.uniforms.uApp.value = app; m.uniforms.uDisp.value = disp; m.uniforms.uTemps.value = ts; }
      rendu.render(scene, cam);
    }
    if (actif) raf = requestAnimationFrame(boucle);
  }
  raf = requestAnimationFrame(boucle);

  let resoudre;
  const parti = new Promise((r) => (resoudre = r));
  go.addEventListener("click", () => {
    if (depart) return;
    for (const Rg of rangees) Rg.x = ((Rg.x % Rg.tuile) + Rg.tuile) % Rg.tuile - Rg.tuile;
    depart = 1; tDepart = (performance.now() - t0) / 1000; el.classList.add("ouvre");
    resoudre();
    setTimeout(() => { actif = false; cancelAnimationFrame(raf); rendu.dispose(); el.remove(); }, 4300);
  });

  return {
    progression(p) { goTxt.innerHTML = `Chargement <b>${Math.round(p * 100)}</b> %`; },
    pret() { go.disabled = false; goTxt.textContent = "Commencer l'expérience"; el.classList.add("pret"); },
    parti,
  };
}
