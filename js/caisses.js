/* Andy Wahloo. Le tas de caisses de soda : quatre piles de hauteurs différentes contre le mur ; les
   caisses du dessus sont pleines de bouteilles remplies à des niveaux différents (l'orgue). On s'approche, et la souris qui passe sur les
   bouteilles joue une mélodie (gamme marocaine) ; un clic fait sauter la bouteille. */
import * as THREE from "three";
import { CAISSES } from "./data.js?v=62";
import { station, toile, usure, note } from "./peint.js?v=62";

// faces avant photographiées (fournies par goat) : caisses Coca rouges (latin / arabe) et verte
const PHOTOS = { "#c8202a": ["coca-1", "coca-2", "coca-3"], "#1e8c45": ["vert"] };
const chargeur = new THREE.TextureLoader();
const cachePhotos = {};
function texPhoto(nom) {
  if (!cachePhotos[nom]) { const t = chargeur.load(`assets/objets/caisse-${nom}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cachePhotos[nom] = t; }
  return cachePhotos[nom];
}
let nPhoto = 0;
function texCaisse(couleur, mot) {
  const ph = PHOTOS[couleur]; if (ph) return texPhoto(ph[nPhoto++ % ph.length]);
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
  const { g, it } = station(scene, S, { type: "caisses", titre: "L'orgue de bouteilles", sous: "Caisses de soda · passez la souris", hauteurVue: 2.6, cible: [0, 0.95, 0.4], lampe: [[0, 3.9, 2.4], [0, 0.75, 0.3]], force: 0.4 });
  const prof = [[0, 0], [0.032, 0], [0.034, 0.01], [0.03, 0.05], [0.034, 0.1], [0.03, 0.14], [0.016, 0.2], [0.012, 0.25], [0.014, 0.26], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
  const geoB = new THREE.LatheGeometry(prof, 20);
  const verre = new THREE.MeshStandardMaterial({ color: 0x9fd3b0, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const capsule = new THREE.MeshStandardMaterial({ color: 0xd72631, metalness: 0.8, roughness: 0.3 });
  const geoL = new THREE.CylinderGeometry(0.028, 0.028, 1, 14); geoL.translate(0, 0.5, 0);
  const geoC = new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12);
  const LIQ = [0x3a1408, 0xff7a00, 0xb8f02a, 0x3a1408];
  // quatre piles de hauteurs différentes ; seule la caisse du haut de chaque pile porte ses bouteilles
  const CH = 0.3, CW = 0.62, CD = 0.42;
  const piles = [[-0.98, 2, "#c8202a", "كوكا"], [-0.32, 4, "#f2c200", "فانتا"], [0.33, 3, "#c8202a", "كوكا"], [0.98, 1, "#1e8c45", "سبرايت"]];
  const couleurs = [["#c8202a", "كوكا"], ["#f2c200", "فانتا"], ["#1e8c45", "سبرايت"]];
  const bouteilles = [];
  let n = 0;
  const caisse = (x, y, z, rz, ry, C, M, pleine) => {
    const cg = new THREE.Group(); cg.position.set(x, y, z); cg.rotation.set(0, ry, rz); g.add(cg);
    const mat = new THREE.MeshStandardMaterial({ color: C, roughness: 0.55 });
    const flanc = new THREE.MeshStandardMaterial({ map: texCaisse(C, M), roughness: 0.55 });
    // fond, côtés, devant (logo), dos ; ajourée sur le dessus
    for (const [w, h, d, px, py, pz, m] of [[CW, 0.03, CD, 0, 0.015, 0, mat], [0.03, CH, CD, -CW / 2 + 0.015, CH / 2, 0, mat], [0.03, CH, CD, CW / 2 - 0.015, CH / 2, 0, mat], [CW, CH, 0.03, 0, CH / 2, CD / 2 - 0.015, null], [CW, CH, 0.03, 0, CH / 2, -CD / 2 + 0.015, mat]]) {
      const b = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || [mat, mat, mat, mat, flanc, mat]), "caisse"); b.position.set(px, py, pz); cg.add(b);
    }
    // croisillons intérieurs
    for (const px of [-CW / 6, CW / 6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.012, CH * 0.8, CD - 0.04), mat); c.position.set(px, CH * 0.4, 0); cg.add(c); }
    if (!pleine) {
      // caisse du dessous : on devine les capsules des bouteilles vides
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const c = new THREE.Mesh(geoC, capsule); c.position.set(-0.21 + i * 0.14, CH - 0.03, -0.09 + j * 0.18); cg.add(c); }
      return;
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const bg = new THREE.Group(); bg.position.set(-0.21 + i * 0.14, 0.03, -0.09 + j * 0.18); cg.add(bg);
      const niveau = 0.25 - ((n % GAMME.length) / GAMME.length) * 0.2;
      const b = it.ajoute(new THREE.Mesh(geoB, verre), "bouteille"); bg.add(b);
      const l = new THREE.Mesh(geoL, new THREE.MeshStandardMaterial({ color: LIQ[n % 4], roughness: 0.2, transparent: true, opacity: 0.85 })); l.scale.y = niveau * 0.75; bg.add(l);
      const cap = new THREE.Mesh(geoC, capsule); cap.position.y = 0.266; bg.add(cap);
      const B = { bg, b, note: GAMME[n % GAMME.length], v: 0, y: 0, joue: 0, y0: 0.03 };
      b.userData.bouteille = B; bouteilles.push(B); n++;
    }
  };
  piles.forEach(([x, h, C, M], p) => {
    for (let k = 0; k < h; k++) {
      const [cc, mm] = k === h - 1 ? [C, M] : couleurs[(p + k) % 3];
      caisse(x + Math.sin(p * 3 + k * 1.7) * 0.03, k * (CH + 0.002), CD / 2 + 0.03 + Math.cos(p + k * 2.1) * 0.025, 0, Math.sin(p * 2 + k) * 0.05, cc, mm, k === h - 1);
    }
  });
  it.noter([[-0.32, 1.3, 0.45, "Bouteilles : chaque goulot sonne sa note"], [0.98, 0.18, 0.62, "Caisses de soda en plastique : rouge, jaune, vert"]]);
  it.texte({ date: "Andy Wahloo", titre: "Les caisses", technique: ["Caisses de soda, bouteilles", "Passez la souris : ça joue"], paragraphes: ["Chez Hajjaj, la caisse de soda en plastique est partout : tabouret pour ses modèles, table, mur, scène. Dans FIQ!, il bâtit une pièce entière en caisses rouges.", "« Au début, il n'avait pas beaucoup d'argent. Il faisait des fêtes un peu underground, et c'était une manière de faire des espaces à petit budget. Après, c'est devenu un langage. » — Jenny Fremont", "« Hassan ne réfléchit pas énormément sur son boulot. C'est très viscéral, très instinctif. Souvent, il réalise les choses bien après. » — Jenny Fremont"] }, 2.7, 1.5);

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
      B.bg.position.y = B.y0 + Math.max(0, B.y) * 0.25; B.bg.rotation.z = B.y * 0.4;
    }
  };
  return it;
}
