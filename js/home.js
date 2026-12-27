/* L'accueil : par-dessus le rideau de fer 3D (rideau.js, dans la scène de la ruelle), le titre de l'expo,
   qui se développe comme celui de la ruelle (même shader) et dont les lettres se soulèvent au survol,
   et l'invitation. « Lever le rideau » (clic, molette ou clic sur le rideau) : le titre brûle, le rideau
   remonte, on entre. */
import * as THREE from "three";
import { textureTitre, vertTitre, fragTitre } from "./titles.js?v=64";
import { TITRES } from "./data.js?v=64";

export function monterAccueil({ onMusique, onEntretien, titre: avecTitre = true, texte = "Lever le rideau", reserver = false, sous = "ou faites défiler", icone = null } = {}) {
  const el = document.createElement("section");
  el.className = "accueil"; el.setAttribute("aria-label", "Accueil");
  el.innerHTML = `<canvas class="accueil-titre" aria-label="Hassan Hajjaj · My Rock Stars"></canvas>
    ${reserver ? `<div class="accueil-resa"><p class="accueil-resa-sur">Musée de la musique · Philharmonie de Paris</p><p class="accueil-resa-dates">22 septembre 2026 → 25 avril 2027</p><a class="fin-cta" href="https://philharmoniedeparis.fr/" target="_blank" rel="noopener">Réserver ses places<svg viewBox="0 0 28 14" width="28" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M0 7h26M20 1l6 6-6 6"/></svg></a></div>
    <p class="accueil-credits">Photographies © Hassan Hajjaj · Sources : <a href="https://philharmoniedeparis.fr/" target="_blank" rel="noopener">Philharmonie de Paris – Musée de la musique</a> et dossier de presse de l'exposition (2026) · Hassan Hajjaj. My Rock Stars, éd. Textuel, 2026 (entretien avec Taous Dahmani) · « Hassan Hajjaj's Hot Remix », AramcoWorld, 2020 · Tate Etc. n°59, 2023 · « In Photos: Moroccan Motorcycle Mash-Up », NPR, 2014 · K. Hadidian (dir.), By Hassan Hajjaj, Rose Issa Projects, 2014 · catalogue MEP, RVB Books, 2019 · S. Shilton, Art and Decolonial Worldviews, 2024 · Entretien : Jenny Fremont, directrice du studio de Hassan Hajjaj · Musique : Acid Arab · Site conçu par Achille Valleur</p>` : ""}
    <div class="accueil-centre">
      ${reserver ? `<p class="accueil-citation">« Laissez-vous submerger par les sons et les couleurs. Ça fait du bien. »<cite>Jenny Fremont, directrice du studio de Hassan Hajjaj</cite></p><button class="accueil-interview" type="button"><i></i>Écouter l'entretien avec Jenny</button>` : ""}
      <button class="accueil-go" type="button" disabled>${icone || `<svg class="accueil-fleche" viewBox="0 0 24 14" width="24" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12L12 2l10 10"/></svg>`}<span class="accueil-go-txt">Chargement <b>0</b> %</span><span class="accueil-go-sous">${sous}</span></button>
      <button class="accueil-musique" type="button"><svg viewBox="0 0 28 18" width="18" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1" y="1" width="26" height="16" rx="2"/><circle cx="9" cy="8" r="2.6"/><circle cx="19" cy="8" r="2.6"/><path d="M7 17l2-4h10l2 4"/></svg>Choisir la musique</button>
      ${reserver ? "" : `<p class="accueil-entretien">Cette expérience s'appuie sur un entretien inédit avec Jenny Fremont, directrice du studio de Hassan Hajjaj, mené en décembre 2026. Ses mots sont signés de son nom.</p>`}
    </div>`;
  document.body.appendChild(el);
  const go = el.querySelector(".accueil-go"), goTxt = el.querySelector(".accueil-go-txt");
  el.querySelector(".accueil-musique").addEventListener("click", (e) => onMusique?.(e.clientX, e.clientY));

  el.querySelector(".accueil-interview")?.addEventListener("click", () => onEntretien?.());

  // le mur d'étagères est en 3D, dans la scène de la ruelle (rayonnage.js) : ici, le titre et les boutons
  /* ---------- le titre (même shader que dans la ruelle) ---------- */
  const cv = el.querySelector(".accueil-titre");
  if (!avecTitre) cv.style.display = "none";
  const rendu = !avecTitre ? null : new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" });
  rendu?.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.z = 10;
  let titre = null, ratioT = 1.92, mats = [], app = 0, disp = 0, lettres = null, surTitre = null;
  const T = TITRES.find((t) => t.intro);
  if (avecTitre) Promise.all([document.fonts.load('400 100px "Rakkas"', T.ar), document.fonts.load('400 100px "Alfa Slab One"'), document.fonts.load('400 58px "Manrope"')]).then(() => {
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
    rendu?.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // le titre occupe ~70 % de la largeur (moins s'il manque de hauteur), un peu au-dessus du centre
    const hv = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 10, lv = hv * cam.aspect;
    if (titre) { const s = Math.min(lv * 0.72 / 6, hv * 0.55 / (6 / ratioT)); titre.scale.setScalar(s); titre.position.y = hv * 0.1; }
  }
  taille();
  addEventListener("resize", () => { if (actif) taille(); });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  addEventListener("pointermove", (e) => {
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
  function lancer() {
    if (depart || go.disabled) return;
    depart = 1; tDepart = (performance.now() - t0) / 1000; el.classList.add("ouvre");
    resoudre();
    setTimeout(() => { actif = false; cancelAnimationFrame(raf); rendu?.dispose(); el.remove(); }, 4300);
  }
  go.addEventListener("click", lancer);

  return {
    progression(p) { goTxt.innerHTML = `Chargement <b>${Math.round(p * 100)}</b> %`; },
    pret() { go.disabled = false; goTxt.textContent = texte; el.classList.add("pret"); },
    parti, lancer,
  };
}
