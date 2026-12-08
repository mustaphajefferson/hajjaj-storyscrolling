/* Partie I. Une star dans son cadre de canettes, comme Hajjaj encadre ses portraits.
   Les canettes sont de vraies petites canettes (étiquette peinte) qui tournent : au survol, une vague
   fait le tour du cadre ; au clic, elles tournent toutes et on entend les capsules. */
import * as THREE from "three";
import { STAR } from "./data.js";
import { station, toile, usure, souffle, note } from "./peint.js";
import { ombreContact } from "./paintings.js";

const ETIQ = [
  { fond: "#d72631", txt: "#fff6ea", ar: "كوكا", sous: "COCA" },
  { fond: "#f2c200", txt: "#c0262d", ar: "فانتا", sous: "FANTA" },
  { fond: "#1e8c45", txt: "#fff6ea", ar: "سبرايت", sous: "SPRITE" },
];
export function texCanette(i) {
  const e = ETIQ[i % ETIQ.length];
  return toile(512, 256, (c, W, H) => {
    c.fillStyle = e.fond; c.fillRect(0, 0, W, H);
    // vague blanche qui fait le tour
    c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, H * 0.62 + Math.sin((x / W) * Math.PI * 4) * 14);
    for (let x = W; x >= 0; x -= 8) c.lineTo(x, H * 0.7 + Math.sin((x / W) * Math.PI * 4 + 0.6) * 12);
    c.fill();
    c.fillStyle = e.txt; c.textAlign = "center"; c.textBaseline = "middle";
    for (const x of [W * 0.25, W * 0.75]) { c.font = '400 92px "Rakkas"'; c.fillText(e.ar, x, H * 0.38); c.font = '400 26px "Alfa Slab One"'; c.fillText(e.sous, x, H * 0.86); }
    // bords en métal
    const m = c.createLinearGradient(0, 0, 0, H); m.addColorStop(0, "#c9c9c9"); m.addColorStop(0.06, "rgba(0,0,0,0)"); m.addColorStop(0.94, "rgba(0,0,0,0)"); m.addColorStop(1, "#a9a9a9");
    c.fillStyle = m; c.fillRect(0, 0, W, H);
    usure(c, W, H, 40, 0.15);
  });
}

export function creerStar(scene, loader) {
  const S = STAR;
  const { g, it } = station(scene, S, { type: "star", titre: S.titre, sous: "Dans son cadre de canettes", hauteurVue: 2.7, cible: [0, 2.0, 0.3], force: 0.75 });
  // le portrait
  const H = 1.55, cellW = 0.135, cellH = 0.22;
  const tex = loader.load(`assets/oeuvres/${S.img}.jpg`, (t) => { const r = t.image.width / t.image.height; construire(r); });
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const photo = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(1, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, color: 0xd6d6d6 })), "photo");
  photo.position.set(0, 2.0, 0.06); g.add(photo);
  const fond = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.08), new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.6 }));
  g.add(fond);
  const ombre = ombreContact(1, 1); ombre.position.set(0.05, 1.9, 0.012); g.add(ombre);

  const geo = new THREE.CylinderGeometry(0.052, 0.052, 0.19, 24, 1, false);
  const metal = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, metalness: 0.9, roughness: 0.35 });
  const mats = [0, 1, 2].map((i) => [new THREE.MeshStandardMaterial({ map: texCanette(i), metalness: 0.35, roughness: 0.38 }), metal, metal]);
  const canettes = [];
  function construire(r) {
    const L = H * r;
    photo.scale.x = L;
    const nx = Math.ceil(L / cellW) + 2, ny = Math.ceil(H / cellH) + 2;
    const LT = nx * cellW, HT = ny * cellH;
    fond.scale.set(LT + 0.06, HT + 0.06, 1); fond.position.set(0, 2.0, 0.0);
    ombre.scale.set(LT * 1.2, HT * 1.2, 1);
    let k = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (i > 0 && i < nx - 1 && j > 0 && j < ny - 1) continue;
      const m = it.ajoute(new THREE.Mesh(geo, mats[(i + j) % 3]), "canette");
      m.position.set(-LT / 2 + cellW * (i + 0.5), 2.0 - HT / 2 + cellH * (j + 0.5), 0.1);
      m.rotation.y = -Math.PI / 2;
      g.add(m);
      // ordre le long du cadre (pour la vague) : angle autour du centre
      canettes.push({ m, a: Math.atan2(m.position.y - 2.0, m.position.x), v: 0, rot: 0, k: k++ });
    }
    it.texte({ date: S.date, titre: S.titre, technique: ["Hassan Hajjaj", "Cadre de canettes", "Visuel provisoire"], paragraphes: ["Texte provisoire. Hajjaj construit lui-même ses cadres avec des objets du quotidien : canettes, boîtes de thé, conserves. Répétés comme des carreaux de zellige, ou comme les soupes Campbell de Warhol."] }, LT, 2.0);
  }

  let vague = -10, tour = 0, survolPrec = 0;
  it.saisir = (hit) => {
    if (hit.object.userData.part === "canette") { const c = canettes.find((q) => q.m === hit.object); c.v += 22; souffle(0.18, { freq: 5200, q: 0.7, gain: 0.12 }); }
    else { tour = 1.4; canettes.forEach((c) => (c.v += 14 + Math.random() * 8)); for (let i = 0; i < 6; i++) souffle(0.12, { freq: 4000 + i * 500, gain: 0.05, quand: i * 0.07 }); note(880, { type: "triangle", duree: 0.3, gain: 0.04 }); }
    return true;
  };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 30) return;
    if (it.survol > 0.5 && survolPrec <= 0.5) vague = 0;
    survolPrec = it.survol;
    vague += dt * 4.5;
    for (const c of canettes) {
      const f = ((c.a + Math.PI) / (Math.PI * 2)) * 6.28;     // position sur le tour
      const d = vague - f;
      if (d > 0 && d < dt * 4.5 + 0.0001) c.v += 9;              // la vague passe : petite pichenette
      c.rot += c.v * dt; c.v *= Math.exp(-dt * 1.6);
      // retombe face avant
      if (Math.abs(c.v) < 1.2) { const cible = Math.round(c.rot / Math.PI) * Math.PI; c.rot += (cible - c.rot) * (1 - Math.exp(-dt * 6)); }
      c.m.rotation.y = -Math.PI / 2 + c.rot;
    }
  };
  return it;
}
