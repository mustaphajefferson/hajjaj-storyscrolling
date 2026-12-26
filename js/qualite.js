/* Tablettes (iPad…) : Safari y coupe la page si elle prend trop de mémoire. On y dessine donc les
   textures peintes en code (textes au mur, titres, murs de la médina, tissus) en plus petit.
   Ordinateur : rien ne change. ?leger dans l'adresse force ce mode (tests). */
import * as THREE from "three";

export const LEGER = matchMedia("(pointer: coarse)").matches
  || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))
  || /[?&]leger\b/.test(location.search);

// copie réduite d'un canvas déjà peint (l'original peut alors être libéré)
export function reduire(c, f = 0.5) {
  const r = document.createElement("canvas");
  r.width = Math.max(1, Math.round(c.width * f)); r.height = Math.max(1, Math.round(c.height * f));
  const x = r.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, r.width, r.height);
  c.width = c.height = 1;            // libère tout de suite la mémoire de l'original
  return r;
}

// tablette : une fois la texture envoyée à la carte graphique, on vide son canvas (il ne sert plus).
// Seulement pour les textures qui ne sont jamais redessinées ensuite.
export function liberer(t) {
  if (!LEGER) return t;
  t.onUpdate = () => { const im = t.image; if (im && im.getContext) im.width = im.height = 1; t.onUpdate = null; };
  return t;
}

// tablette : les matières « réalistes » (MeshStandard) deviennent des matières plus simples à calculer
// (MeshLambert : mêmes couleurs, images et reliefs, sans le calcul de brillance). L'ancienne matière
// renvoie ses réglages vers la nouvelle, pour que les animations qui la modifient marchent toujours.
const CLES = ["opacity", "transparent", "emissiveIntensity", "map", "emissiveMap", "normalMap", "alphaMap", "aoMap", "aoMapIntensity",
  "lightMap", "lightMapIntensity", "bumpMap", "bumpScale", "visible", "side", "depthWrite", "depthTest", "alphaTest", "blending", "toneMapped", "fog", "wireframe", "flatShading"];
const PARTAGES = ["color", "emissive", "normalScale"];
const remplacees = new Map();
function simple(m) {
  let n = remplacees.get(m);
  if (n) return n;
  n = new THREE.MeshLambertMaterial();
  n.name = m.name; n.userData = m.userData;
  for (const k of PARTAGES) if (m[k]) n[k] = m[k];               // mêmes objets : les changements de couleur suivent
  for (const k of CLES) if (m[k] !== undefined) n[k] = m[k];
  for (const k of CLES) Object.defineProperty(m, k, { configurable: true, get: () => n[k], set: (v) => { n[k] = v; } });
  Object.defineProperty(m, "needsUpdate", { configurable: true, set: (v) => { if (v) n.needsUpdate = true; } });
  remplacees.set(m, n);
  return n;
}
export function simplifierMatieres(racine) {
  if (!LEGER) return 0;
  let k = 0;
  racine.traverse((o) => {
    const m = o.material;
    if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.metalness > 0.5 || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
    o.material = simple(m); k++;
  });
  return k;
}
