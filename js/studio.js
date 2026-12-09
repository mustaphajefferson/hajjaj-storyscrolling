/* Le studio dans la rue : un fond en natte tendu sur une barre, l'enseigne peinte du studio. C'est le
   visiteur qui photographie : clic = le flash crépite, et un tirage apparaît sur le mur
   (il se révèle comme un Polaroid). Chaque clic, une autre star. */
import * as THREE from "three";
import { STUDIO } from "./data.js?v=39";
import { station, toile, usure, souffle, note } from "./peint.js?v=39";
import { motif } from "./cloth.js?v=39";

const TIRAGES = ["billie-eilish", "caravane", "gnawa-assis", "maia-barouh", "yakut", "tbel", "kente"];

export function creerStudio(scene, loader) {
  const S = STUDIO;
  const { g, it } = station(scene, S, { type: "studio", titre: "Le studio", sous: "Cliquez : c'est vous qui prenez la photo", hauteurVue: 2.9, cible: [0.1, 1.5, 0.5], lampe: [[0.2, 6.6, 3.4], [0.2, 1.3, 0]], force: 0.42, angle: 0.68 });
  // fond en natte (rose framboise, comme Keziah Jones), qui descend jusqu'au sol et s'y déroule
  // le fond : le wax de goat (feuillage rouge et vert), tendu au mur et déroulé au sol
  const tn = new THREE.TextureLoader().load("assets/studio/fond-rue.webp"); tn.colorSpace = THREE.SRGBColorSpace; tn.anisotropy = 8; tn.wrapS = tn.wrapT = THREE.RepeatWrapping;
  const mn = new THREE.MeshStandardMaterial({ map: tn, roughness: 0.9, side: THREE.DoubleSide });
  const tSol = new THREE.TextureLoader().load("assets/studio/fond-rue.webp"); tSol.colorSpace = THREE.SRGBColorSpace; tSol.wrapS = tSol.wrapT = THREE.RepeatWrapping; tSol.repeat.set(1, 0.38); tSol.offset.set(0, 0.62);
  const mSol = new THREE.MeshStandardMaterial({ map: tSol, roughness: 0.9, side: THREE.DoubleSide });
  const fond = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), mn), "fond"); fond.position.set(-0.5, 1.3 + 0.02, 0.03); g.add(fond);
  const geoSol = new THREE.PlaneGeometry(2.2, 1.0, 1, 6), ps = geoSol.attributes.position;
  for (let k = 0; k < ps.count; k++) { const y = ps.getY(k) + 0.5; ps.setXYZ(k, ps.getX(k), Math.max(0, 0.18 - y * 0.6) * (y < 0.3 ? 1 : 0), y); }   // petit arrondi contre le mur
  geoSol.computeVertexNormals(); geoSol.computeBoundingSphere();
  const sol = it.ajoute(new THREE.Mesh(geoSol, mSol), "fond"); sol.position.set(-0.5, 0.012, 0.03); g.add(sol);
  // barre qui tient le fond, et l'enseigne peinte du studio
  const metal = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.6 });
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.4, 8), metal); barre.rotation.z = Math.PI / 2; barre.position.set(-0.5, 2.64, 0.06); g.add(barre);
  const ens = toile(1024, 256, (c, W, H) => { c.fillStyle = "#1d3fbb"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffd400"; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28); c.fillStyle = "#ffd400"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '400 120px "Rakkas"'; c.fillText("ستوديو", W * 0.26, H * 0.52); c.fillStyle = "#f4f2ee"; c.font = '400 70px "Alfa Slab One"'; c.fillText("STUDIO PHOTO", W * 0.66, H * 0.42); c.font = '600 34px "Manrope"'; c.fillText("Portraits · Marrakech", W * 0.66, H * 0.72); usure(c, W, H, 90, 0.18); });
  const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.47), new THREE.MeshStandardMaterial({ map: ens, roughness: 0.7 })); enseigne.position.set(0.1, 3.05, 0.03); g.add(enseigne);
  it.noter([[0.1, 3.05, 0.06, "Enseigne peinte à la main, comme celles des studios de quartier"], [-0.5, 1.6, 0.06, "Un wax du marché tendu sur une barre : tout son studio"], [1.25, 1.6, 0.07, "Il a commencé au Polaroid, à la fin des années 80"]]);
  // le flash part de là où on se tient (c'est le visiteur qui photographie)
  const eclair = new THREE.PointLight(0xf4f6ff, 0, 8, 1.4); eclair.position.set(0.2, 1.7, 2.2); g.add(eclair);

  // le tirage qui apparaît sur le mur (cadre blanc façon Polaroid)
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.04, 0.03), new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.7 })); cadre.position.set(1.25, 1.6, 0.03); g.add(cadre);
  const matT = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
  const tirage = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.8), matT), "tirage"); tirage.position.set(1.25, 1.65, 0.05); g.add(tirage);
  const textures = TIRAGES.map((n) => { const t = loader.load(`assets/oeuvres/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; });
  it.texte({ date: "Marrakech", titre: "Le studio", technique: ["Un tissu, une barre, la rue", "Cliquez : flash"], paragraphes: ["Ses portraits se font « toujours dans la rue, pas en studio » : une natte tendue au mur, des tissus du marché, et le passant devient une star.", "Il a appris la photo seul, en travaillant avec des réalisateurs."] }, 3.6, 1.7);

  let flash = 0, revele = 0, iT = -1;
  it.saisir = (hit) => {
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
    eclair.intensity = f * 60;
    // le Polaroid se révèle : du noir au blanc laiteux, puis à l'image
    if (matT.map) { revele = Math.min(1, revele + dt * 0.35); const r = revele; matT.color.setRGB(0.2 + r * 0.7, 0.18 + r * 0.72, 0.15 + r * 0.7); }
  };
  return it;
}
