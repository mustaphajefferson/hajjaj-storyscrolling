/* Le couloir : murs à panneaux, plafond, parquet des deux côtés du bassin, plinthes,
   mur du fond percé d'une ouverture (où pend le rideau) et la pièce lumineuse derrière. */
import * as THREE from "three";
import { COULOIR } from "./data.js";
import { textureMur, textureParquet } from "./textures.js";

export function creerCouloir(scene, renderer) {
  const { largeur: W, eau: E, hauteur: H, debut, fin, rideau } = COULOIR;
  // le couloir s'arrête au mur du fond ; la pièce lumineuse est derrière
  const zFond = rideau - 0.8;
  const L = debut - zFond, zc = (debut + zFond) / 2;
  const g = new THREE.Group(); scene.add(g);

  // --- murs ---
  const tMur = textureMur(renderer);
  tMur.repeat.set(L / 5.6, 1);
  const matMur = new THREE.MeshStandardMaterial({ map: tMur, roughness: 0.92, metalness: 0 });
  const geoMur = new THREE.PlaneGeometry(L, H);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(geoMur, matMur);
    m.position.set(s * W / 2, H / 2, zc); m.rotation.y = -s * Math.PI / 2;
    g.add(m);
    // plinthe
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, L), new THREE.MeshStandardMaterial({ color: 0x151827, roughness: 0.6 }));
    p.position.set(s * (W / 2 - 0.025), 0.11, zc); g.add(p);
    // corniche
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, L), new THREE.MeshStandardMaterial({ color: 0x1b1f33, roughness: 0.8 }));
    c.position.set(s * (W / 2 - 0.08), H - 0.07, zc); g.add(c);
  }

  // --- plafond ---
  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ color: 0x1a1e33, roughness: 1 }));
  plafond.rotation.x = Math.PI / 2; plafond.position.set(0, H, zc); g.add(plafond);

  // --- parquet : deux bandes surélevées de part et d'autre du bassin ---
  const tPar = textureParquet(renderer);
  const bw = (W - E) / 2;
  tPar.repeat.set(1, L / 2.8);
  const matPar = new THREE.MeshStandardMaterial({ map: tPar, roughness: 0.55, metalness: 0.05 });
  const matBord = new THREE.MeshStandardMaterial({ color: 0x2a1a0e, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const top = new THREE.Mesh(new THREE.PlaneGeometry(bw, L), matPar);
    top.rotation.x = -Math.PI / 2; top.position.set(s * (E / 2 + bw / 2), 0, zc); g.add(top);
    // nez de marche côté eau
    const nez = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, L), matBord);
    nez.position.set(s * (E / 2 + 0.03), -0.15, zc); g.add(nez);
  }

  // --- mur du fond avec l'ouverture du rideau ---
  const ow = E + 0.2, oh = H - 1.1;
  const matFond = matMur.clone(); matFond.map = tMur.clone(); matFond.map.repeat.set(1, 1); matFond.map.needsUpdate = true;
  const cote = (W - ow) / 2;
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(cote, H, 0.4), matFond);
    m.position.set(s * (ow / 2 + cote / 2), H / 2, rideau - 0.6); g.add(m);
  }
  const linteau = new THREE.Mesh(new THREE.BoxGeometry(ow, H - oh, 0.4), matFond);
  linteau.position.set(0, oh + (H - oh) / 2, rideau - 0.6); g.add(linteau);
  // tringle
  const tringle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ow + 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.9, roughness: 0.3 }));
  tringle.rotation.z = Math.PI / 2; tringle.position.set(0, oh - 0.05, rideau + 0.05); g.add(tringle);

  // --- derrière le rideau : une pièce baignée de lumière chaude ---
  // dégradé chaud : plus clair au fond et en haut
  const cg = document.createElement("canvas"); cg.width = 8; cg.height = 256;
  const cx = cg.getContext("2d"), gr = cx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#fff3dc"); gr.addColorStop(0.6, "#f0d2a6"); gr.addColorStop(1, "#c99b6a");
  cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
  const tg = new THREE.CanvasTexture(cg); tg.colorSpace = THREE.SRGBColorSpace;
  const prof = zFond - fin;
  const sas = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, H + 0.6, prof), new THREE.MeshBasicMaterial({ map: tg, side: THREE.BackSide, fog: false }));
  sas.position.set(0, H / 2, zFond - prof / 2 - 0.2); g.add(sas);
  const lumiereFond = new THREE.PointLight(0xffd6a0, 60, 30, 1.6);
  lumiereFond.position.set(0, 3, rideau - 3); g.add(lumiereFond);

  return { groupe: g, lumiereFond };
}
