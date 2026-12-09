/* L'accueil en 3D : le rayonnage qu'on traverse. Un mur d'étagères devant l'entrée de la ruelle, une
   rangée d'objets par étagère (les bandes de goat), chacune à une profondeur un peu différente et qui
   défile dans son sens, à sa vitesse (la molette les emballe). Éclairé comme une œuvre de la ruelle.
   « Commencer » : les étagères s'écartent autour de nous (celles du haut montent, celles du bas
   descendent, celles du milieu glissent contre les murs et pivotent), et la caméra passe au travers
   pour entrer dans la médina. Tout est dans la même scène que la ruelle : aucun calque, aucune coupure. */
import * as THREE from "three";

const R = (n, w, h) => ({ src: `assets/home/rangee-${n}.webp`, r: w / h });
const BANDES = [
  R("harira", 1110, 252), R("billie-eilish", 473, 92), R("caravane", 502, 69), R("keziah-jones", 472, 93),
  R("souad-massi", 469, 92), R("tbel", 516, 59), R("lee-scratch-perry", 492, 82), R("maia-barouh", 486, 82),
  R("kente", 491, 78), R("tierra-whack", 722, 82), R("yakut", 472, 93),
];

export const Z_ACCUEIL = 15.5;          // où se tient la caméra devant le mur
const Z_MUR = 11.6, NB = 19, HR = 0.25, PAS = 0.285, LARG = 11, Y0 = 1.72;

export function creerRayonnage(scene) {
  const g = new THREE.Group(); scene.add(g);
  const chargeur = new THREE.TextureLoader();
  const textures = BANDES.map((b) => { const t = chargeur.load(b.src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
  const fond = new THREE.MeshStandardMaterial({ color: 0x1b130d, roughness: 0.9 });
  const planche = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.6 });
  const geoFond = new THREE.PlaneGeometry(LARG, PAS + 0.02), geoPl = new THREE.BoxGeometry(LARG, 0.03, 0.16), geoObj = new THREE.PlaneGeometry(LARG, HR);

  const rangees = [];
  for (let i = 0; i < NB; i++) {
    const k = (i * 7) % BANDES.length;
    const tex = textures[k].clone(); tex.repeat.set(LARG / (HR * BANDES[k].r), 1);
    const r = new THREE.Group();
    const y = Y0 + (i - (NB - 1) / 2) * PAS;
    const z = Z_MUR - ((i * 5) % 3) * 0.22;                      // profondeurs différentes : parallaxe
    r.position.set(0, y, z); g.add(r);
    const f = new THREE.Mesh(geoFond, fond); f.position.z = -0.09; r.add(f);
    const o = new THREE.Mesh(geoObj, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.012 }));
    o.position.set(0, 0.0, 0); r.add(o);
    const p = new THREE.Mesh(geoPl, planche); p.position.set(0, -HR / 2 - 0.015, 0.0); r.add(p);
    // sortie : le haut monte, le bas descend, le milieu glisse contre les murs et pivote
    const m = i - (NB - 1) / 2;
    const type = Math.abs(m) > 4.5 ? (m > 0 ? "haut" : "bas") : "cote";
    const cote = i % 2 ? 1 : -1;
    rangees.push({ r, tex, src: textures[k], y, z, type, cote, sens: i % 2 ? 1 : -1, vitesse: 0.035 + ((i * 37) % 7) * 0.012, delai: Math.abs(m) * 0.05 + (type === "cote" ? 0 : 0.15), k: 0 });
  }
  // les clones de textures ne se mettent pas à jour seuls quand l'image arrive
  textures.forEach((t, k) => { const im = new Image(); im.onload = () => rangees.forEach((R) => { if (R.src === t) R.tex.needsUpdate = true; }); im.src = BANDES[k].src; });

  // la lumière : un projecteur chaud, comme sur les photos de la ruelle (halo au centre, pénombre autour)
  const spot = new THREE.SpotLight(0xffd2a0, 0, 0, 0.5, 0.9, 1.4);
  spot.position.set(0, 4.6, Z_ACCUEIL + 0.6); spot.target.position.set(0, Y0 - 0.9, Z_MUR); g.add(spot, spot.target);
  const remplissage = new THREE.PointLight(0xffb070, 0, 9, 1.6); remplissage.position.set(0, Y0, Z_ACCUEIL - 1); g.add(remplissage);

  let boost = 0, depart = -1, allume = 0, fini = false;
  addEventListener("wheel", (e) => { if (depart < 0) boost = Math.min(boost + Math.abs(e.deltaY) * 0.02, 14); }, { passive: true });
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // temps réel (pas le temps de la boucle, plafonné quand les images sont lentes)
  const maintenant = () => performance.now() / 1000;
  function maj(dt, t, camZ) {
    if (fini) return;
    t = maintenant();
    if (depart >= 0 && camZ < 7.5) { fini = true; g.visible = false; spot.intensity = remplissage.intensity = 0; return; }
    allume = Math.min(1, allume + dt * 0.6);
    const baisse = depart < 0 ? 1 : 1 - THREE.MathUtils.smoothstep(t - depart, 0.0, 3.2) * 0.85;
    spot.intensity = 24 * allume * baisse; remplissage.intensity = 0.8 * allume * baisse;
    boost *= Math.exp(-dt * 2.2);
    for (const R of rangees) {
      R.tex.offset.x += R.sens * R.vitesse * (1 + boost) * dt;
      if (depart < 0) { R.r.position.y = R.y + Math.sin(t * 0.6 + R.y * 3) * 0.004; continue; }
      R.k = THREE.MathUtils.clamp((t - depart - R.delai) / 2.4, 0, 1);
      const e = ease(R.k);
      if (R.type === "haut") R.r.position.y = R.y + e * 4.2;
      else if (R.type === "bas") R.r.position.y = R.y - e * 4.2;
      else {
        // glisse jusqu'au mur de son côté, puis pivote pour longer la ruelle
        R.r.position.x = R.cote * e * (LARG / 2 + 3.3);
        R.r.rotation.y = -R.cote * THREE.MathUtils.smoothstep(R.k, 0.35, 1) * Math.PI / 2;
        R.r.position.x -= R.cote * THREE.MathUtils.smoothstep(R.k, 0.35, 1) * (LARG / 2 - 0.1);
      }
    }
  }
  return {
    maj,
    partir() { depart = maintenant(); },
    get parti() { return depart >= 0; },
  };
}
