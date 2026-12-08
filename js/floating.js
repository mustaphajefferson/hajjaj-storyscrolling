/* Des pots rouges qui flottent dans le bassin, de plus en plus nombreux à mesure qu'on avance :
   ils dansent doucement sur l'eau, penchés, et tournent lentement. Un seul InstancedMesh. */
import * as THREE from "three";
import { COULOIR, BARQUE } from "./data.js";
import { pot } from "./objets.js";

export function creerFlottants(scene, loader, nombre = 26) {
  const { geo, mat } = pot(loader);
  const im = new THREE.InstancedMesh(geo, mat, nombre);
  const Y_EAU = -0.22;
  const etats = [];
  for (let i = 0; i < nombre; i++) {
    // plus denses vers le fond : z tiré avec une loi qui pousse vers -z
    const t = Math.pow(Math.random(), 0.7);
    const zp = COULOIR.debut - 10 - t * (COULOIR.debut - COULOIR.porte - 16);
    if (Math.abs(zp - BARQUE.z) < 3) continue;          // pas dans la barque
    etats.push({
      x: (Math.random() - 0.5) * (COULOIR.eau - 0.8),
      z: COULOIR.debut - 10 - t * (COULOIR.debut - COULOIR.porte - 16),
      couche: Math.random() < 0.45,                 // certains couchés, d'autres debout
      ph: Math.random() * 6.28, rot: Math.random() * 6.28, v: (Math.random() - 0.5) * 0.25,
      ech: 0.9 + Math.random() * 0.5,
    });
  }
  im.count = etats.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  function maj(t) {
    etats.forEach((o, i) => {
      const bob = Math.sin(t * 0.9 + o.ph) * 0.025;
      if (o.couche) { e.set(Math.PI / 2 + Math.sin(t * 0.7 + o.ph) * 0.12, o.rot + t * o.v, Math.sin(t * 0.5 + o.ph) * 0.1); p.set(o.x + Math.sin(t * 0.1 + o.ph) * 0.15, Y_EAU + 0.02 + bob, o.z); }
      else { e.set(Math.sin(t * 0.8 + o.ph) * 0.18, o.rot + t * o.v, Math.cos(t * 0.6 + o.ph) * 0.18); p.set(o.x + Math.sin(t * 0.1 + o.ph) * 0.15, Y_EAU + 0.05 + bob, o.z); }
      q.setFromEuler(e); s.setScalar(o.ech);
      m.compose(p, q, s); im.setMatrixAt(i, m);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  maj(0);
  scene.add(im);
  return { maj };
}
