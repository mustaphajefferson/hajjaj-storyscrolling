/* Partie IV. Larache → Londres : les cartes postales et les timbres épinglés au mur (clic = on la retourne),
   la valise ouverte (clic = elle se ferme et se rouvre), la barque bleue de Larache qui flotte dans
   le bassin, et le sound system londonien qui bat (clic = il joue un dub, les haut-parleurs poussent). */
import * as THREE from "three";
import { CARTES, VALISE, BARQUE, SONO, COULOIR } from "./data.js";
import { station, toile, usure, alea, souffle, note } from "./peint.js";
import { motif } from "./cloth.js";
import { audio, boucle } from "./musique.js";
import { ajouterLampe } from "./lights.js";

/* ---------- cartes postales ---------- */
const RECTO = [
  (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5fb3d9"); g.addColorStop(0.55, "#bfe3ee"); g.addColorStop(0.56, "#1f6fa8"); g.addColorStop(1, "#0f3f6a"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = 60 + i * 120, y = H * 0.66 + (i % 2) * 20; c.fillStyle = "#2c6fb7"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 100, y); c.lineTo(x + 84, y + 26); c.lineTo(x + 14, y + 26); c.fill(); c.fillStyle = "#f2c200"; c.fillRect(x + 6, y, 88, 5); c.fillStyle = "#c0262d"; c.fillRect(x + 6, y + 6, 88, 4); }
    c.fillStyle = "#f4f2ee"; for (let i = 0; i < 7; i++) c.fillRect(30 + i * 70, H * 0.38 - (i % 3) * 18, 54, 60 + (i % 3) * 18);
    c.font = '400 54px "Alfa Slab One"'; c.fillStyle = "#fff"; c.fillText("LARACHE", 30, 70); c.font = '400 52px "Rakkas"'; c.fillText("العرايش", W - 210, 70); },
  (c, W, H) => { c.fillStyle = "#9db7c9"; c.fillRect(0, 0, W, H); c.fillStyle = "#59606a"; c.fillRect(0, H * 0.75, W, H);
    c.fillStyle = "#c0262d"; c.fillRect(90, H * 0.3, 330, 150); c.fillRect(90, H * 0.3 - 110, 330, 100); c.fillStyle = "#2b3440"; for (let i = 0; i < 5; i++) { c.fillRect(110 + i * 62, H * 0.3 - 95, 48, 50); c.fillRect(110 + i * 62, H * 0.3 + 20, 48, 50); }
    c.fillStyle = "#111"; c.beginPath(); c.arc(160, H * 0.3 + 150, 28, 0, 7); c.arc(360, H * 0.3 + 150, 28, 0, 7); c.fill();
    c.font = '400 58px "Alfa Slab One"'; c.fillStyle = "#ffd400"; c.fillText("LONDON", 30, 66); },
  (c, W, H) => { c.fillStyle = "#e6007e"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffd400"; c.font = '400 120px "Rakkas"'; c.textAlign = "center"; c.fillText("مراكش", W / 2, H * 0.55); c.font = '400 40px "Alfa Slab One"'; c.fillStyle = "#fff"; c.fillText("GREETINGS FROM MARRAKECH", W / 2, H * 0.85); },
  (c, W, H) => { const p = c.createPattern(motif("kente").image, "repeat"); c.save(); c.scale(0.3, 0.3); c.fillStyle = p; c.fillRect(0, 0, W * 4, H * 4); c.restore(); c.fillStyle = "#111"; c.fillRect(30, H * 0.35, W - 60, 120); c.fillStyle = "#fff"; c.font = '400 60px "Alfa Slab One"'; c.fillText("ISLINGTON 1984", 52, H * 0.35 + 84); },
  (c, W, H) => { c.fillStyle = "#1e8c45"; c.fillRect(0, 0, W, H); c.fillStyle = "#f4f2ee"; c.beginPath(); c.arc(W / 2, H * 0.48, 120, 0, 7); c.fill(); c.fillStyle = "#c0262d"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 38 : 90; c.lineTo(W / 2 + Math.cos(a) * r, H * 0.48 + Math.sin(a) * r); } c.fill(); c.font = '400 44px "Alfa Slab One"'; c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText("TANGER → DOVER", W / 2, H * 0.92); },
];
const VERSO = ["Papa, je t'envoie la photo du studio. Je porte le chapeau de cow-boy.", "Londres il pleut tout le temps mais la musique est partout.", "Le sound system de samedi : reggae jusqu'au matin.", "La boutique avance. Je couds des logos sur des sacs de riz.", "Je rentre l'été. Garde-moi du thé."];
function carte(i) {
  const recto = toile(640, 420, (c, W, H) => { RECTO[i % RECTO.length](c, W, H); c.strokeStyle = "#f4efe3"; c.lineWidth = 22; c.strokeRect(0, 0, W, H); usure(c, W, H, 60, 0.12); });
  const verso = toile(640, 420, (c, W, H) => {
    c.fillStyle = "#efe7d4"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.55, 40); c.lineTo(W * 0.55, H - 40); c.stroke();
    for (let y = 200; y < H - 40; y += 50) { c.beginPath(); c.moveTo(W * 0.6, y); c.lineTo(W - 40, y); c.stroke(); }
    c.fillStyle = ["#c0262d", "#1d3fbb", "#1e8c45"][i % 3]; c.fillRect(W - 140, 30, 100, 120); c.strokeStyle = "#fff"; c.setLineDash([4, 4]); c.strokeRect(W - 136, 34, 92, 112); c.setLineDash([]);
    c.fillStyle = "#fff"; c.font = '400 30px "Rakkas"'; c.textAlign = "center"; c.fillText(i % 2 ? "المغرب" : "UK", W - 90, 100);
    c.strokeStyle = "rgba(30,30,60,.55)"; c.lineWidth = 3; c.beginPath(); c.arc(W - 150, 110, 46, 0, 7); c.stroke();
    c.textAlign = "left"; c.fillStyle = "#24305e"; c.font = 'italic 400 26px "Manrope"';
    const mots = VERSO[i % VERSO.length].split(" "); let l = "", y = 70; for (const m of mots) { if (c.measureText(l + m).width > W * 0.46) { c.fillText(l, 36, y); l = ""; y += 40; } l += m + " "; } c.fillText(l, 36, y);
    usure(c, W, H, 50, 0.1);
  });
  return { recto, verso };
}
export function creerCartes(scene) {
  const S = CARTES;
  const { g, it } = station(scene, S, { type: "cartes", titre: "Cartes postales", sous: "Larache · Londres · cliquez pour lire", hauteurVue: 2.3, cible: [0, 1.85, 0.2], force: 0.65 });
  const cartes = [];
  const pos = [[-0.95, 2.3, 0.08], [-0.25, 2.45, -0.05], [0.5, 2.3, 0.06], [-0.6, 1.62, -0.04], [0.15, 1.7, 0.03], [0.9, 1.6, -0.07], [-1.15, 1.0, 0.05]];
  const geo = new THREE.PlaneGeometry(0.6, 0.4);
  pos.forEach(([x, y, r], i) => {
    const { recto, verso } = carte(i);
    const piv = new THREE.Group(); piv.position.set(x, y, 0.03 + i * 0.002); piv.rotation.z = r; g.add(piv);
    const a = it.ajoute(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: recto, roughness: 0.6 })), "carte"); piv.add(a);
    const b = it.ajoute(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: verso, roughness: 0.8 })), "carte"); b.rotation.y = Math.PI; piv.add(b);
    const punaise = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: [0xe6007e, 0xffd400, 0x1d3fbb][i % 3], roughness: 0.3 })); punaise.position.set(0, 0.17, 0.02); piv.add(punaise);
    const C = { piv, cible: 0, a: 0 }; a.userData.carte = b.userData.carte = C; cartes.push(C);
  });
  // timbres en vrac
  for (let i = 0; i < 9; i++) {
    const t = toile(120, 150, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = ["#c0262d", "#1d3fbb", "#1e8c45", "#ff7a00", "#8e5ba8"][i % 5]; c.fillRect(10, 10, W - 20, H - 20); c.fillStyle = "#fff"; c.font = '400 26px "Rakkas"'; c.textAlign = "center"; c.fillText(i % 2 ? "المغرب" : "ROYAL", W / 2, H / 2); c.font = '400 20px "Alfa Slab One"'; c.fillText(i % 2 ? "1.20" : "12p", W / 2, H - 22); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.position.set(-1.2 + alea() * 2.5, 0.95 + alea() * 1.9, 0.02); m.rotation.z = (alea() - 0.5) * 0.6; g.add(m);
  }
  it.texte({ date: "1961 → 1973", titre: "Larache, Londres", technique: ["Cartes postales, timbres", "Cliquez pour les retourner"], paragraphes: ["Texte provisoire. Hajjaj naît à Larache, port du nord du Maroc. À 13 ans, il part rejoindre son père à Londres. Entre les deux : des lettres, des photos, des cartes postales."] }, 2.6, 1.8);
  it.saisir = (hit) => { const C = hit.object.userData.carte; if (C) { C.cible = C.cible ? 0 : 1; souffle(0.12, { freq: 3000, q: 0.6, gain: 0.08 }); } return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    for (const C of cartes) { C.a += (C.cible - C.a) * (1 - Math.exp(-dt * 5)); C.piv.rotation.y = C.a * Math.PI; C.piv.position.z = 0.03 + Math.sin(C.a * Math.PI) * 0.18; }
  };
  return it;
}

/* ---------- valise ---------- */
export function creerValise(scene) {
  const S = VALISE;
  const { g, it } = station(scene, S, { type: "valise", titre: "La valise", sous: "Cliquez pour la fermer", hauteurVue: 1.7, cible: [0, 0.5, 0.6], force: 0.6 });
  const cuir = toile(512, 256, (c, W, H) => { c.fillStyle = "#7a3b1c"; c.fillRect(0, 0, W, H); usure(c, W, H, 300, 0.12); c.fillStyle = "#4a2410"; c.fillRect(0, H * 0.45, W, 14); });
  const mc = new THREE.MeshStandardMaterial({ map: cuir, roughness: 0.6 });
  const W = 0.9, D = 0.55, Hb = 0.2, ep = 0.02;
  const val = new THREE.Group(); val.position.set(0, 0, 0.75); val.rotation.y = 0.2; g.add(val);
  for (const [w, h, d, x, y, z] of [[W, ep, D, 0, ep / 2, 0], [ep, Hb, D, -W / 2, Hb / 2, 0], [ep, Hb, D, W / 2, Hb / 2, 0], [W, Hb, ep, 0, Hb / 2, D / 2], [W, Hb, ep, 0, Hb / 2, -D / 2]]) { const b = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mc), "valise"); b.position.set(x, y, z); val.add(b); }
  // contenu : tissu wax plié, cassettes, photo
  const tw = motif("wax"); tw.wrapS = tw.wrapT = THREE.RepeatWrapping; tw.repeat.set(0.6, 0.6);
  const tissu = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.4), new THREE.MeshStandardMaterial({ map: tw, roughness: 0.9 })); tissu.position.set(-0.2, 0.15, 0); val.add(tissu);
  const tk = motif("kente"); const tissu2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.3), new THREE.MeshStandardMaterial({ map: tk, roughness: 0.9 })); tissu2.position.set(0.22, 0.15, 0.08); tissu2.rotation.y = 0.3; val.add(tissu2);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2), new THREE.MeshStandardMaterial({ map: toile(160, 200, (c, W2, H2) => { c.fillStyle = "#f3eee3"; c.fillRect(0, 0, W2, H2); c.fillStyle = "#6a5a48"; c.fillRect(10, 10, W2 - 20, H2 - 50); c.fillStyle = "#3b2f24"; c.beginPath(); c.arc(W2 / 2, 60, 22, 0, 7); c.fill(); c.fillRect(W2 / 2 - 28, 82, 56, 60); }), roughness: 0.7 }));
  photo.rotation.x = -Math.PI / 2; photo.rotation.z = 0.4; photo.position.set(0.25, 0.195, -0.12); val.add(photo);
  // couvercle à charnière, avec étiquettes de voyage
  const etiq = toile(512, 320, (c, W2, H2) => {
    c.fillStyle = "#7a3b1c"; c.fillRect(0, 0, W2, H2); usure(c, W2, H2, 300, 0.12);
    const ronde = (x, y, r, f, t1, t2) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `400 ${r * 0.42}px "Alfa Slab One"`; c.fillText(t1, x, y + 4); c.font = `400 ${r * 0.3}px "Rakkas"`; c.fillText(t2, x, y + r * 0.5); };
    ronde(120, 110, 80, "#c0262d", "LONDON", "لندن"); ronde(330, 200, 70, "#1d3fbb", "LARACHE", "العرايش"); ronde(420, 80, 56, "#1e8c45", "TANGER", "طنجة");
    c.save(); c.translate(150, 250); c.rotate(-0.2); c.fillStyle = "#ffd400"; c.fillRect(-90, -30, 180, 60); c.fillStyle = "#111"; c.font = '400 30px "Alfa Slab One"'; c.textAlign = "center"; c.fillText("FERRY 1973", 0, 10); c.restore();
  });
  const couv = new THREE.Group(); couv.position.set(0, Hb, -D / 2); val.add(couv);
  const doublure = motif("kente"); doublure.wrapS = doublure.wrapT = THREE.RepeatWrapping;
  const plaque = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), [mc, mc, new THREE.MeshStandardMaterial({ map: etiq, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: doublure, roughness: 0.9 }), mc, mc]), "valise");
  plaque.position.set(0, 0.03, D / 2); couv.add(plaque);
  it.texte({ date: "1973", titre: "Le départ", technique: ["Valise en cuir", "Cliquez pour la fermer"], paragraphes: ["Texte provisoire. Le ferry, puis le train jusqu'à Londres. Dans la valise : du tissu, des photos, la musique de la radio."] }, 1.4, 1.3);
  let ferme = 0, cible = 0;
  it.saisir = () => { cible = cible ? 0 : 1; if (cible) setTimeout(() => { note(80, { duree: 0.2, gain: 0.3 }); souffle(0.08, { freq: 800, gain: 0.2 }); }, 650); return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    ferme += (cible - ferme) * (1 - Math.exp(-dt * 4));
    couv.rotation.x = -(1 - ferme) * 1.75;
  };
  return it;
}

/* ---------- barque de Larache ---------- */
export function creerBarque(scene) {
  const S = BARQUE;
  const g = new THREE.Group(); g.position.set(1.25, 0.05, S.z); g.rotation.y = 0.12; scene.add(g);
  const it = { type: "barque", ...S, cote: 1, groupe: g, survol: 0, k: 0, hauteurVue: 1.6, interactif: true, titre: "La barque", sous: "Le port de Larache · cliquez", cibles: [] };
  const L = 2.6, B = 0.5, P = 0.42, NU = 28, NV = 12;
  const geo = new THREE.PlaneGeometry(1, 1, NU, NV), p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const u = p.getX(k) + 0.5, v = p.getY(k) + 0.5;                      // u le long, v autour (-1 → 1)
    const larg = B * Math.pow(Math.sin(Math.PI * Math.min(0.999, u * 0.92 + 0.04)), 0.55) * (u < 0.15 ? 0.7 + u * 2 : 1);
    const th = (v - 0.5) * Math.PI;                                      // -90° → 90°
    p.setXYZ(k, Math.sin(th) * larg, -Math.cos(th) * P * (0.75 + 0.25 * Math.sin(Math.PI * u)) + (1 - Math.sin(Math.PI * u)) * 0.12 + 0.3, (u - 0.5) * L);
  }
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const coque = toile(1024, 256, (c, W, H) => {
    c.fillStyle = "#2c6fb7"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#f4f2ee"; c.fillRect(0, 0, W, 30); c.fillRect(0, H - 30, W, 30);
    c.fillStyle = "#c0262d"; c.fillRect(0, 30, W, 14); c.fillRect(0, H - 44, W, 14);
    c.fillStyle = "#f2c200"; c.fillRect(0, 44, W, 8); c.fillRect(0, H - 52, W, 8);
    c.fillStyle = "#fff"; c.font = '400 64px "Rakkas"'; c.textAlign = "center"; c.fillText("العرايش", W * 0.3, 120); c.fillText("العرايش", W * 0.7, H - 70);
    c.font = '400 34px "Alfa Slab One"'; c.fillText("LA 1961", W * 0.55, 116);
    usure(c, W, H, 160, 0.18);
  });
  const coqueMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: coque, roughness: 0.6, side: THREE.DoubleSide }));
  g.add(coqueMesh);
  coqueMesh.userData = { station: it }; it.cibles.push(coqueMesh);
  it.lampe = ajouterLampe(g, new THREE.Vector3(-1.2, 3.6, 0), new THREE.Vector3(0, 0.3, 0), 0.55);
  const bois = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.8 });
  for (const z of [-0.5, 0.35]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.18), bois); b.position.set(0, 0.24, z); g.add(b); }
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.7, 6), bois); r.rotation.z = s * 1.2; r.rotation.y = 0.2; r.position.set(s * 0.45, 0.32, -0.1); g.add(r); }
  const filet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, 1.4), new THREE.MeshStandardMaterial({ color: 0x1e8c45, roughness: 0.95, wireframe: true })); filet.position.set(0.05, 0.08, 0.8); filet.scale.y = 0.5; g.add(filet);
  it.cible = new THREE.Object3D(); it.cible.position.set(0, 0.6, 0); g.add(it.cible);
  let houle = 0;
  it.saisir = () => { houle = 1; souffle(0.6, { freq: 500, q: 0.4, gain: 0.2, type: "lowpass" }); souffle(0.4, { freq: 1800, q: 0.6, gain: 0.08, quand: 0.15 }); return true; };
  it.glisser = () => {}; it.lacher = () => {};
  it.maj = (dt, t, camZ) => {
    it.lampe.bonus = it.survol;
    if (Math.abs(camZ - S.z) > 30) return;
    houle = Math.max(0, houle - dt * 0.35);
    const a = 1 + houle * 5;
    g.position.y = 0.02 + Math.sin(t * 1.1) * 0.025 * a;
    g.rotation.z = Math.sin(t * 0.9) * 0.03 * a; g.rotation.x = Math.sin(t * 0.7 + 1) * 0.015 * a;
  };
  return it;
}

/* ---------- sound system ---------- */
function faceBaffle(i) {
  return toile(512, 512, (c, W, H) => {
    c.fillStyle = ["#151515", "#1e8c45", "#c0262d", "#f2c200"][i % 4]; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 10; c.strokeRect(10, 10, W - 20, H - 20);
    c.fillStyle = "#0b0b0b"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.4, 0, 7); c.fill();
    if (i === 0) { c.fillStyle = "#ffd400"; c.font = '400 36px "Alfa Slab One"'; c.textAlign = "center"; c.fillText("WAHLOO SOUND", W / 2, 50); }
    usure(c, W, H, 70, 0.15);
  });
}
export function creerSono(scene) {
  const S = SONO;
  const { g, it } = station(scene, S, { type: "sono", titre: "Sound system", sous: "Londres · cliquez pour lancer le dub", hauteurVue: 2.9, cible: [0, 1.4, 0.5], force: 0.6 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 });
  const cone = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.8 });
  const pile = [[-0.5, 0, 0.9, 0.9, 0], [0.5, 0, 0.9, 0.9, 1], [-0.45, 0.9, 0.8, 0.7, 2], [0.45, 0.9, 0.8, 0.7, 3], [0, 1.6, 1.4, 0.55, 0]];
  const hp = [];
  pile.forEach(([x, y, w, h, i], k) => {
    const caisse = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), [noir, noir, noir, noir, new THREE.MeshStandardMaterial({ map: faceBaffle(k === 4 ? 0 : i), roughness: 0.7 }), noir]), "sono");
    caisse.position.set(x, y + h / 2, 0.32); caisse.rotation.y = (k % 2 ? -1 : 1) * 0.03; g.add(caisse);
    const n = k === 4 ? 2 : 1;
    for (let j = 0; j < n; j++) {
      const r = (k === 4 ? h * 0.3 : Math.min(w, h) * 0.36);
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.5, 28, 1, true), cone); c.rotation.x = -Math.PI / 2; c.position.set(x + (n > 1 ? (j - 0.5) * 0.5 : 0), y + h / 2, 0.63); g.add(c);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.3 })); cap.rotation.x = Math.PI / 2; cap.position.copy(c.position); cap.position.z -= r * 0.18; g.add(cap);
      hp.push({ c, cap, z0: c.position.z });
    }
  });
  it.texte({ date: "Londres, années 80", titre: "Sound system", technique: ["Enceintes empilées", "Cliquez : dub"], paragraphes: ["Texte provisoire. Reggae, dub, hip-hop : Hajjaj organise des soirées et des sound systems à Londres. La musique est le cœur de son travail."] }, 1.6, 1.6);
  let joue = null, an = null, donnees = null, coup = 0;
  const lancer = () => {
    const a = audio();
    if (joue) { joue.g.gain.linearRampToValueAtTime(0, a.currentTime + 0.4); joue.s.stop(a.currentTime + 0.5); joue = null; return; }
    const buf = boucle(a.sampleRate, "dub"), b = a.createBuffer(1, buf.length, a.sampleRate); b.copyToChannel(buf, 0);
    const s = a.createBufferSource(); s.buffer = b; s.loop = true;
    const gg = a.createGain(); gg.gain.value = 0.7; an = a.createAnalyser(); an.fftSize = 256; donnees = new Uint8Array(an.frequencyBinCount);
    s.connect(gg).connect(an).connect(a.destination); s.start(); joue = { s, g: gg };
  };
  it.saisir = () => { coup = 1; lancer(); return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (joue && Math.abs(camZ - S.z) > 20) lancer();      // on s'éloigne : la musique s'arrête
    if (Math.abs(camZ - S.z) > 25) return;
    let e = 0;
    if (joue && an) { an.getByteFrequencyData(donnees); e = (donnees[1] + donnees[2] + donnees[3]) / (3 * 255); e = e * e; }
    else e = it.survol * 0.25 * Math.max(0, Math.sin(t * 7.8)) ** 8;
    coup = Math.max(0, coup - dt * 4);
    for (const h of hp) { const d = (e * 0.06 + coup * 0.04); h.c.position.z = h.z0 + d; h.cap.position.z = h.z0 - 0.02 + d; }
  };
  return it;
}
void COULOIR;
