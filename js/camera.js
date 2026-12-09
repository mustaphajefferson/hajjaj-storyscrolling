/* La caméra : une trajectoire (CatmullRomCurve3) le long du couloir.
   Le scroll donne une progression 0 → 1 ; on la convertit en position sur la trajectoire en
   RALENTISSANT devant les paires d'œuvres, les titres et la porte du fond. La caméra ne saute jamais à
   sa cible : elle la rattrape avec un amorti indépendant de la fréquence d'affichage.
   La souris oriente légèrement le regard. On peut aussi « se pencher » sur une œuvre (focus). */
import * as THREE from "three";
import { COULOIR, TITRES, OCCUPE } from "./data.js?v=46";

const Y_OEIL = 1.62;
export const Z_DEPART = COULOIR.debut - 3;
export const Z_ARRIVEE = COULOIR.porte - 4.5;   // on passe la porte : on finit DANS la lumière

// trajectoire : légers balancements pour que ça ne soit pas un rail parfaitement droit
const pts = [];
for (let i = 0; i <= 10; i++) {
  const z = Z_DEPART - (i / 10) * (Z_DEPART - Z_ARRIVEE);
  const fin = z < COULOIR.porte + 6;
  pts.push(new THREE.Vector3(fin ? 0 : Math.sin(i * 1.7) * 0.18, Y_OEIL + (fin ? 0.05 : Math.cos(i * 1.3) * 0.05), z));
}
const courbe = new THREE.CatmullRomCurve3(pts, false, "centripetal");

// vitesse le long du couloir : plus lente aux endroits importants
const ZONES = [
  ...[...new Set(OCCUPE.map((o) => o.z))].map((z) => ({ z: z + 1.5, f: 0.62, w: 3.2 })),
  ...TITRES.map((t) => ({ z: t.z + 9, f: 0.55, w: 4.5 })),
  { z: COULOIR.porte + 4, f: 0.45, w: 3 },
  { z: COULOIR.porte - 1, f: 0.35, w: 2.5 },        // le seuil : on le passe lentement
  { z: Z_DEPART - 3.5, f: 0.75, w: 3.5 },            // l'entrée : on avance lentement pendant que le titre apparaît
];
const vitesse = (z) => Math.max(0.18, 1 - ZONES.reduce((s, Z) => s + Z.f * Math.exp(-(((z - Z.z) / Z.w) ** 2)), 0));
// table progression → z (on intègre 1/vitesse)
const N = 2000, table = new Float32Array(N + 1);
{
  let acc = 0; const dz = (Z_DEPART - Z_ARRIVEE) / N; const cumul = [0];
  for (let i = 1; i <= N; i++) { acc += dz / vitesse(Z_DEPART - (i - 0.5) * dz); cumul.push(acc); }
  // inversion : pour chaque progression régulière, le z correspondant
  let j = 0;
  for (let k = 0; k <= N; k++) {
    const cible = (k / N) * acc;
    while (j < N && cumul[j + 1] < cible) j++;
    const f = (cible - cumul[j]) / Math.max(1e-6, cumul[j + 1] - cumul[j]);
    table[k] = Z_DEPART - (j + Math.min(1, f)) * dz;
  }
}
export function zDepuisProgression(p) {
  const x = THREE.MathUtils.clamp(p, 0, 1) * N, i = Math.floor(x), f = x - i;
  return i >= N ? table[N] : table[i] + (table[i + 1] - table[i]) * f;
}
function pointPourZ(z, out) {
  // avant l'entrée (l'accueil, devant le rideau de fer) : on prolonge la trajectoire tout droit
  if (z > Z_DEPART) { courbe.getPoint(0, out); out.z += z - Z_DEPART; return out; }
  const u = THREE.MathUtils.clamp((Z_DEPART - z) / (Z_DEPART - Z_ARRIVEE), 0, 1);
  return courbe.getPoint(u, out);
}

export function creerCameraCtrl(camera) {
  const etat = {
    progression: 0, z: Z_DEPART, zForce: null,          // z amorti
    pos: new THREE.Vector3(), regard: new THREE.Vector3(),
    souris: new THREE.Vector2(), sourisL: new THREE.Vector2(),
    focus: null, k: 0,                    // œuvre regardée et mélange 0 → 1
    zoom: 0, zoomCible: 0, zoomPt: new THREE.Vector3(),   // loupe sur une photo (clic), vers le point cliqué
    ciel: 0,                              // 0 → 1 : on lève la tête vers les étoiles
    quatMarche: new THREE.Quaternion(), quatFocus: new THREE.Quaternion(),
  };
  pointPourZ(Z_DEPART, etat.pos); camera.position.copy(etat.pos);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, "YXZ");
  const posFocus = new THREE.Vector3(), cibleFocus = new THREE.Vector3();
  const posF = new THREE.Vector3(), cibF = new THREE.Vector3(); let focusVu = null;   // pose de focus amortie (passage d'une œuvre à l'autre)

  addEventListener("pointermove", (ev) => { etat.souris.set(ev.clientX / innerWidth - 0.5, ev.clientY / innerHeight - 0.5); });

  function maj(dt) {
    // 1. z cible depuis la progression du scroll, rattrapé en douceur
    // (zForce : z imposé, pour l'accueil et le passage sous le rideau)
    if (etat.zForce != null) etat.z = etat.zForce;
    else { const zCible = zDepuisProgression(etat.progression); etat.z += (zCible - etat.z) * (1 - Math.exp(-dt * 2.4)); }
    pointPourZ(etat.z, tmp);
    if (etat.zForce != null) etat.pos.copy(tmp); else etat.pos.lerp(tmp, 1 - Math.exp(-dt * 6));
    // 2. regard : un point devant sur la trajectoire + la souris
    etat.sourisL.lerp(etat.souris, 1 - Math.exp(-dt * 3));
    pointPourZ(etat.z - 7, tmp2); tmp2.y = etat.pos.y + 0.12;
    m.lookAt(etat.pos, tmp2, camera.up);
    etat.quatMarche.setFromRotationMatrix(m);
    const c = THREE.MathUtils.smoothstep(etat.ciel, 0, 1);
    e.set(-etat.sourisL.y * (0.16 + c * 0.2) + c * 1.12, -etat.sourisL.x * (0.32 + c * 0.25), 0);
    etat.quatMarche.multiply(new THREE.Quaternion().setFromEuler(e));
    // 3. focus sur une œuvre : on mélange la pose de marche et la pose face à l'œuvre
    if (etat.k > 0.0001 && etat.focus) {
      const o = etat.focus;
      o.cible.getWorldPosition(cibleFocus);
      etat.zoom += (etat.zoomCible - etat.zoom) * (1 - Math.exp(-dt * 3.5));
      const zm = THREE.MathUtils.smoothstep(etat.zoom, 0, 1);
      if (zm > 0.001) {       // loupe : on s'approche du point cliqué, la souris promène la loupe
        const pan = tmp.set(0, -etat.sourisL.y * 0.9, etat.sourisL.x * o.cote * 0.9);
        cibleFocus.lerp(tmp2.copy(etat.zoomPt).add(pan), zm);
      }
      const fov = THREE.MathUtils.degToRad(camera.fov);
      const dist = (o.hauteurVue / 0.6) / (2 * Math.tan(fov / 2)) * (1 - 0.58 * zm);
      const plonge = (o.plonge || 0) * (1 - zm);
      posFocus.copy(cibleFocus); posFocus.x += -o.cote * dist * (plonge ? 0.85 : 1); posFocus.y = cibleFocus.y + 0.05 + plonge;
      // d'une œuvre à l'autre (bouton « suivante ») : la pose glisse au lieu de sauter
      if (focusVu !== o && etat.k < 0.99) { posF.copy(posFocus); cibF.copy(cibleFocus); }
      focusVu = o;
      const a = 1 - Math.exp(-dt * 3.2);
      posF.lerp(posFocus, a); cibF.lerp(cibleFocus, a);
      posFocus.copy(posF); cibleFocus.copy(cibF);
      m.lookAt(posFocus, cibleFocus, camera.up);
      etat.quatFocus.setFromRotationMatrix(m);
      e.set(-etat.sourisL.y * 0.05 * (1 - zm), -etat.sourisL.x * 0.08 * (1 - zm), 0);
      etat.quatFocus.multiply(new THREE.Quaternion().setFromEuler(e));
      const kr = THREE.MathUtils.smoothstep(etat.k, 0, 0.7);     // on tourne d'abord la tête…
      const kp = THREE.MathUtils.smoothstep(etat.k, 0.15, 1);    // …puis on avance
      camera.position.copy(etat.pos).lerp(posFocus, kp);
      camera.quaternion.copy(etat.quatMarche).slerp(etat.quatFocus, kr);
    } else {
      camera.position.copy(etat.pos);
      camera.quaternion.copy(etat.quatMarche);
    }
  }
  return { etat, maj };
}
