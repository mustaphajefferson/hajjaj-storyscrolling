/* Partie II. L'orgue de bouteilles : trois caisses de soda accrochées au mur en escalier, ouvertes vers nous,
   pleines de bouteilles remplies à des niveaux différents. On s'approche, et la souris qui passe sur les
   bouteilles joue une mélodie (gamme marocaine) ; un clic fait sauter la bouteille. */
import * as THREE from "three";
import { CAISSES } from "./data.js";
import { station, toile, usure, note } from "./peint.js";

function texCaisse(couleur, mot) {
  return toile(512, 160, (c, W, H) => {
    c.fillStyle = couleur; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, H - 18, W, 18);
    c.fillStyle = "#fff4e6"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = '400 80px "Rakkas"'; c.fillText(mot, W * 0.3, H * 0.48);
    c.font = '400 40px "Alfa Slab One"'; c.fillText("COLA", W * 0.74, H * 0.52);
    usure(c, W, H, 70, 0.2);
  });
}

// gamme : hijaz sur ré (ré mi♭ fa♯ sol la si♭ do ré)
const GAMME = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function creerCaisses(scene) {
  const S = CAISSES;
  const { g, it } = station(scene, S, { type: "caisses", titre: "L'orgue de bouteilles", sous: "Caisses de soda · passez la souris", hauteurVue: 2.6, cible: [0, 1.6, 0.3], force: 0.65 });
  const prof = [[0, 0], [0.032, 0], [0.034, 0.01], [0.03, 0.05], [0.034, 0.1], [0.03, 0.14], [0.016, 0.2], [0.012, 0.25], [0.014, 0.26], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
  const geoB = new THREE.LatheGeometry(prof, 20);
  const verre = new THREE.MeshStandardMaterial({ color: 0x9fd3b0, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const capsule = new THREE.MeshStandardMaterial({ color: 0xd72631, metalness: 0.8, roughness: 0.3 });
  const geoL = new THREE.CylinderGeometry(0.028, 0.028, 1, 14); geoL.translate(0, 0.5, 0);
  const geoC = new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12);
  const LIQ = [0x3a1408, 0xff7a00, 0xb8f02a, 0x3a1408];
  const caisses = [
    { x: -0.75, y: 0.75, rz: 0.06, c: "#c8202a", m: "كوكا" },
    { x: 0.0, y: 1.45, rz: -0.04, c: "#f2c200", m: "فانتا" },
    { x: 0.75, y: 2.15, rz: 0.05, c: "#1e8c45", m: "سبرايت" },
  ];
  const bouteilles = [];
  let n = 0;
  for (const C of caisses) {
    const cg = new THREE.Group(); cg.position.set(C.x, C.y, 0.2); cg.rotation.z = C.rz; g.add(cg);
    const mat = new THREE.MeshStandardMaterial({ color: C.c, roughness: 0.55 });
    const flanc = new THREE.MeshStandardMaterial({ map: texCaisse(C.c, C.m), roughness: 0.55 });
    // la caisse vue de face : fond, côtés, devant bas avec le logo (les bouteilles dépassent)
    for (const [w, h, d, x, y, z, m] of [[0.62, 0.03, 0.36, 0, 0, 0, mat], [0.03, 0.2, 0.36, -0.3, 0.1, 0, mat], [0.03, 0.2, 0.36, 0.3, 0.1, 0, mat], [0.62, 0.14, 0.03, 0, 0.07, 0.17, null], [0.62, 0.2, 0.02, 0, 0.1, -0.17, mat]]) {
      const b = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || [mat, mat, mat, mat, flanc, mat]), "caisse"); b.position.set(x, y, z); cg.add(b);
    }
    // support en fer
    const fer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: 0x222, roughness: 0.6 })); fer.position.set(0, -0.025, -0.08); cg.add(fer);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const bg = new THREE.Group(); bg.position.set(-0.21 + i * 0.14, 0.016, -0.07 + j * 0.14); cg.add(bg);
      const niveau = 0.25 - ((n % GAMME.length) / GAMME.length) * 0.2;
      const b = it.ajoute(new THREE.Mesh(geoB, verre), "bouteille"); bg.add(b);
      const l = new THREE.Mesh(geoL, new THREE.MeshStandardMaterial({ color: LIQ[n % 4], roughness: 0.2, transparent: true, opacity: 0.85 })); l.scale.y = niveau * 0.75; bg.add(l);
      const cap = new THREE.Mesh(geoC, capsule); cap.position.y = 0.266; bg.add(cap);
      const B = { bg, b, note: GAMME[n % GAMME.length], v: 0, y: 0, joue: 0 };
      b.userData.bouteille = B; bouteilles.push(B); n++;
    }
  }
  it.texte({ date: "Andy Wahloo", titre: "Les caisses", technique: ["Caisses de soda, bouteilles", "Passez la souris : ça joue"], paragraphes: ["Texte provisoire. Chez Hajjaj, la caisse de soda est partout : tabouret, table, mur, scène. Ici elle devient instrument."] }, 2.2, 1.6);

  const jouerB = (B, fort = 1) => {
    if (B.joue > 0) return; B.joue = 0.18;
    note(hz(B.note), { type: "sine", duree: 1.2, gain: 0.12 * fort });
    note(hz(B.note) * 2.76, { type: "sine", duree: 0.35, gain: 0.03 * fort });
    B.v = 1.2;
  };
  it.survoler = (ray) => {
    const hit = ray && new THREE.Raycaster(ray.origin, ray.direction).intersectObjects(bouteilles.map((B) => B.b), false)[0];
    if (hit) jouerB(hit.object.userData.bouteille, 0.8);
  };
  it.saisir = (hit) => { const B = hit.object.userData.bouteille; if (B) { B.joue = 0; jouerB(B, 1.4); B.v = 4; } return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    for (const B of bouteilles) {
      B.joue = Math.max(0, B.joue - dt);
      B.v -= B.y * 140 * dt; B.v *= Math.exp(-dt * 7); B.y += B.v * dt;
      B.bg.position.y = 0.016 + Math.max(0, B.y) * 0.25; B.bg.rotation.z = B.y * 0.4;
    }
  };
  return it;
}
