/* Partie III. Le studio dans la rue : fond en natte, caisse rouge pour s'asseoir, parapluie réflecteur,
   appareil sur trépied. Clic sur l'appareil : le flash crépite, et un tirage apparaît sur le mur
   (il se révèle comme un Polaroid). Chaque clic, une autre star. */
import * as THREE from "three";
import { STUDIO } from "./data.js";
import { station, toile, usure, souffle, note } from "./peint.js";
import { motif } from "./cloth.js";

const TIRAGES = ["billie-eilish", "caravane", "gnawa-assis", "maia-barouh", "yakut", "tbel", "kente"];

export function creerStudio(scene, loader) {
  const S = STUDIO;
  const { g, it } = station(scene, S, { type: "studio", titre: "Le studio", sous: "Cliquez l'appareil : flash", hauteurVue: 2.8, cible: [0.3, 1.4, 0.6], force: 0.55 });
  // fond en natte (rose framboise, comme Keziah Jones)
  const tn = motif("natte"); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(2.2, 2.4);
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.7, 1, 8), new THREE.MeshStandardMaterial({ map: tn, color: 0xe0708e, roughness: 0.9 }));
  fond.position.set(-0.4, 1.35, 0.03); g.add(fond);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: tn, color: 0xe0708e, roughness: 0.9 })); sol.rotation.x = -Math.PI / 2; sol.position.set(-0.4, 0.012, 0.6); g.add(sol);
  // caisse rouge = tabouret
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.55 });
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.36), rouge); caisse.position.set(-0.45, 0.17, 0.55); g.add(caisse);
  // parapluie réflecteur argenté sur pied
  const metal = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.6 });
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 6), metal); pied.position.set(-1.45, 0.9, 1.1); g.add(pied);
  const parapluie = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 8, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }));
  parapluie.position.set(-1.45, 1.8, 1.1); parapluie.rotation.set(0.3, 0, -1.1); g.add(parapluie);
  // trépied + appareil
  const app = new THREE.Group(); app.position.set(0.85, 0, 1.15); app.rotation.y = -2.1; g.add(app);
  for (let i = 0; i < 3; i++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.35, 6), metal); const a = (i / 3) * Math.PI * 2; j.position.set(Math.cos(a) * 0.18, 0.62, Math.sin(a) * 0.18); j.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); app.add(j); }
  const face = toile(256, 160, (c, W, H) => { c.fillStyle = "#1b1b1c"; c.fillRect(0, 0, W, H); c.fillStyle = "#b9bcc2"; c.fillRect(0, 0, W, 34); c.fillStyle = "#d72631"; c.fillRect(W * 0.08, 8, 20, 18); c.fillStyle = "#111"; c.font = '400 18px "Alfa Slab One"'; c.fillText("HAJJAJ 6×6", W * 0.4, 27); for (let y = 40; y < H; y += 4) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; c.fillRect(0, y, W, 2); } usure(c, W, H, 30, 0.15); });
  const noir = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.5 });
  const corps = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.14), [noir, noir, noir, noir, new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), noir]), "appareil"); corps.position.y = 1.36; app.add(corps);
  const objectif = it.ajoute(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 20), noir), "appareil"); objectif.rotation.x = Math.PI / 2; objectif.position.set(0, 1.35, 0.12); app.add(objectif);
  const verreO = new THREE.Mesh(new THREE.CircleGeometry(0.042, 20), new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.9, roughness: 0.05 })); verreO.position.set(0, 1.35, 0.181); app.add(verreO);
  const torche = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.06), noir), "appareil"); torche.position.set(0, 1.5, 0.02); app.add(torche);
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.05), new THREE.MeshBasicMaterial({ color: 0xbfc4c9, toneMapped: false })); vitre.position.set(0, 1.5, 0.051); app.add(vitre);
  const eclair = new THREE.PointLight(0xf4f6ff, 0, 7, 1.4); eclair.position.set(0, 1.5, 0.3); app.add(eclair);

  // le tirage qui apparaît sur le mur (cadre blanc façon Polaroid)
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.04, 0.03), new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.7 })); cadre.position.set(1.45, 1.75, 0.03); g.add(cadre);
  const matT = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
  const tirage = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.8), matT), "tirage"); tirage.position.set(1.45, 1.8, 0.05); g.add(tirage);
  const textures = TIRAGES.map((n) => { const t = loader.load(`assets/oeuvres/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; });
  it.texte({ date: "Marrakech", titre: "Le studio", technique: ["Natte, caisse, réflecteur", "Cliquez l'appareil"], paragraphes: ["Texte provisoire. Hajjaj installe son studio n'importe où : une natte en plastique au mur, une caisse pour s'asseoir, un réflecteur. La rue devient studio, le passant devient une star."] }, 3.6, 1.7);

  let flash = 0, revele = 0, iT = -1;
  it.saisir = (hit) => {
    if (hit.object.userData.part !== "appareil" && hit.object.userData.part !== "tirage") return false;
    flash = 1; revele = 0; iT = (iT + 1) % textures.length;
    // crépitement : le condensateur qui charge puis le claquement
    note(2400, { type: "sawtooth", duree: 0.5, gain: 0.015, filtre: 6000 });
    souffle(0.08, { freq: 2500, q: 0.5, gain: 0.35, quand: 0.02 });
    for (let i = 0; i < 5; i++) souffle(0.02, { freq: 6000, q: 2, gain: 0.08, quand: 0.05 + i * 0.03 + Math.random() * 0.02 });
    note(3200, { type: "sine", duree: 1.6, gain: 0.02, quand: 0.15 });
    setTimeout(() => { matT.map = textures[iT]; matT.needsUpdate = true; }, 250);
    return true;
  };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    flash = Math.max(0, flash - dt * 3.5);
    const f = flash > 0.7 ? 1 : flash * flash;
    eclair.intensity = f * 60; vitre.material.color.setScalar(0.75 + f * 4);
    // le Polaroid se révèle : du noir au blanc laiteux, puis à l'image
    if (matT.map) { revele = Math.min(1, revele + dt * 0.35); const r = revele; matT.color.setRGB(0.2 + r * 0.7, 0.18 + r * 0.72, 0.15 + r * 0.7); }
  };
  return it;
}
