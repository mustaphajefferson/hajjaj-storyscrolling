/* Tablette : la médina compte des centaines de petits objets fixes (morceaux de façade, fenêtres,
   portes, fils, affiches…). Chacun coûte un « dessin » à chaque image, et Safari sur iPad paie cher
   chaque dessin. On fusionne donc les objets fixes et opaques qui partagent la même matière, par
   tronçons de rue : l'image est identique, mais il y a beaucoup moins de dessins.
   Les tronçons trop loin devant (cachés dans le noir) ne sont pas dessinés du tout. */
import * as THREE from "three";

const TRONCON = 16;        // m de rue par tronçon

export function fusionner(groupe, exclus = []) {
  const bannis = new Set(exclus);
  groupe.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(groupe.matrixWorld).invert();
  const paquets = new Map();
  const estBanni = (o) => { for (let q = o; q && q !== groupe; q = q.parent) if (bannis.has(q) || !q.visible) return true; return false; };
  const boite = new THREE.Box3(), centre = new THREE.Vector3();
  groupe.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material)) return;
    const m = o.material, geo = o.geometry;
    if (o.matrixWorld.determinant() < 0 && m.side !== THREE.DoubleSide) return;   // miroir : on le laisse tel quel
    if (m.transparent || o.renderOrder !== 0 || !geo.attributes.position || geo.morphAttributes.position || estBanni(o)) return;
    const noms = Object.keys(geo.attributes).sort();
    if (noms.some((n) => geo.attributes[n].isInterleavedBufferAttribute || !(geo.attributes[n].array instanceof Float32Array))) return;
    boite.setFromObject(o); boite.getCenter(centre);
    const cle = m.uuid + "|" + noms.join(",") + "|" + Math.floor(centre.z / TRONCON);
    if (!paquets.has(cle)) paquets.set(cle, []);
    paquets.get(cle).push(o);
  });
  const troncons = [];   // (gardé pour info)
  let avant = 0, apres = 0;
  for (const liste of paquets.values()) {
    avant += liste.length;
    if (liste.length < 2) { apres += 1; continue; }
    const geos = liste.map((o) => { const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return g; });
    const fus = assembler(geos);
    geos.forEach((g) => g.dispose());
    if (!fus) { apres += liste.length; continue; }
    const mesh = new THREE.Mesh(fus, liste[0].material);
    mesh.name = "fusion";
    groupe.add(mesh);
    for (const o of liste) o.parent.remove(o);
    fus.computeBoundingBox(); fus.computeBoundingSphere();
    troncons.push({ mesh, zMax: fus.boundingBox.max.z + groupe.position.z });
    apres += 1;
  }
  console.info(`médina : ${avant} objets fixes → ${apres} dessins`);
  // tout ce qui reste (fusionné ou non) : on note jusqu'où il s'étend vers nous
  const loin = [];
  for (const o of groupe.children) {
    if (o.isLight || o.userData.toujours) continue;     // aussi les objets non fusionnés (porte du fond, lumière derrière) : sinon, de loin, la lumière du fond brillait sans le mur ni la porte devant
    boite.setFromObject(o); if (boite.isEmpty()) continue;
    loin.push({ o, zMax: boite.max.z });
  }
  return {
    // ce qui commence à plus de `portee` m devant la caméra n'est pas dessiné (c'est déjà dans le noir)
    cacherLoin(camZ, portee = 60) { cacherLoin(loin, camZ, portee); },
  };
}

// géométries de même structure → une seule (indexée)
function assembler(geos) {
  const noms = Object.keys(geos[0].attributes);
  let nV = 0, nI = 0;
  for (const g of geos) { nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  for (const n of noms) {
    const t = geos[0].attributes[n].itemSize;
    if (geos.some((g) => !g.attributes[n] || g.attributes[n].itemSize !== t)) return null;
    const arr = new Float32Array(nV * t); let o = 0;
    for (const g of geos) { arr.set(g.attributes[n].array.subarray(0, g.attributes[n].count * t), o); o += g.attributes[n].count * t; }
    out.setAttribute(n, new THREE.BufferAttribute(arr, t, geos[0].attributes[n].normalized));
  }
  const idx = nV > 65535 ? new Uint32Array(nI) : new Uint16Array(nI);
  let o = 0, base = 0;
  for (const g of geos) {
    const c = g.attributes.position.count;
    if (g.index) { const s = g.index.array; for (let i = 0; i < g.index.count; i++) idx[o++] = s[i] + base; }
    else for (let i = 0; i < c; i++) idx[o++] = i + base;
    base += c;
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

// cache (et remet) seulement ce que ce code a caché : les autres réglages de visibilité ne sont pas touchés
export function cacherLoin(liste, camZ, portee) {
  for (const L of liste) {
    const loinDevant = L.zMax < camZ - portee;
    if (loinDevant && L.o.visible) { L.o.visible = false; L.cache = true; }
    else if (!loinDevant && L.cache) { L.o.visible = true; L.cache = false; }
  }
}
// les installations (groupes posés dans la ruelle) : même règle
export function listeLoin(objets) {
  const b = new THREE.Box3();
  return objets.map((o) => { b.setFromObject(o); return b.isEmpty() ? null : { o, zMax: b.max.z, zMin: b.min.z }; }).filter(Boolean);
}
