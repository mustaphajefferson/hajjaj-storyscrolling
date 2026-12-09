/* Partie IV. Larache → Londres : les cartes postales et les timbres épinglés au mur (clic = on la retourne),
   la valise ouverte posée sur une malle (clic = elle se ferme et se rouvre), et le sound system londonien qui bat (clic = il joue un dub, les haut-parleurs poussent). */
import * as THREE from "three";
import { CARTES, VALISE, SONO } from "./data.js?v=38";
import { station, toile, usure, alea, souffle, note } from "./peint.js?v=38";
import { motif } from "./cloth.js?v=38";
import { audio, boucle } from "./musique.js?v=38";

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
// les cartes de goat (pochettes, affiches) : format de chaque image (largeur / hauteur)
const IMAGES_CARTES = [509 / 720, 699 / 720, 576 / 720, 540 / 720, 1, 1, 1, 720 / 702];
function carte(i) {
  const r = IMAGES_CARTES[i % IMAGES_CARTES.length];
  const W = r >= 1 ? 640 : Math.round(640 * r), H = r >= 1 ? Math.round(640 / r) : 640;
  const recto = toile(W, H, (c) => { c.fillStyle = "#f4efe3"; c.fillRect(0, 0, W, H); });
  const img = new Image();
  img.onload = () => { const c = recto.image.getContext("2d"); c.drawImage(img, 16, 16, W - 32, H - 32); usure(c, W, H, 50, 0.1); recto.needsUpdate = true; };
  img.src = `assets/cartes/carte-${(i % IMAGES_CARTES.length) + 1}.webp`;
  const verso = toile(W, H, (c, W, H) => {
    c.fillStyle = "#efe7d4"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.55, 40); c.lineTo(W * 0.55, H - 40); c.stroke();
    for (let y = 200; y < H - 40; y += 50) { c.beginPath(); c.moveTo(W * 0.6, y); c.lineTo(W - 40, y); c.stroke(); }
    c.fillStyle = ["#c0262d", "#1d3fbb", "#1e8c45"][i % 3]; c.fillRect(W - 140, 30, 100, 120); c.strokeStyle = "#fff"; c.setLineDash([4, 4]); c.strokeRect(W - 136, 34, 92, 112); c.setLineDash([]);
    c.fillStyle = "#fff"; c.font = '400 30px "Rakkas"'; c.textAlign = "center"; c.fillText(i % 2 ? "المغرب" : "UK", W - 90, 100);
    c.strokeStyle = "rgba(30,30,60,.55)"; c.lineWidth = 3; c.beginPath(); c.arc(W - 150, 110, 46, 0, 7); c.stroke();
    c.textAlign = "left"; c.fillStyle = "#24305e"; c.font = 'italic 400 26px "Manrope"';
    const mots = VERSO[i % VERSO.length].split(" "); let l = "", y = 70; for (const m of mots) { if (c.measureText(l + m).width > W * 0.46) { c.fillText(l, 36, y); l = ""; y += 40; } l += m + " "; } c.fillText(l, 36, y);
    usure(c, W, H, 50, 0.1);
  });
  // même surface que l'ancienne carte (0,6 × 0,4), au format de l'image
  const l = Math.sqrt(0.26 * r);
  return { recto, verso, l, h: l / r };
}
export function creerCartes(scene) {
  const S = CARTES;
  const { g, it } = station(scene, S, { type: "cartes", titre: "Cartes postales", sous: "Larache · Londres · cliquez pour lire", hauteurVue: 2.3, cible: [0, 1.85, 0.2], lampe: [[0, 4.9, 1.8], [0, 1.95, 0.05]], force: 0.42 });
  it.noter([[-0.95, 2.3, 0.1, "Larache : un port de pêche sur l'Atlantique, au nord du Maroc"], [0.9, 1.6, 0.1, "Londres, 1973 : il a 12 ans et ne parle pas anglais"], [-1.1, 1.05, 0.05, "Timbres marocains et britanniques"]]);
  const cartes = [];
  const pos = [[-0.95, 2.35, 0.08], [-0.25, 2.5, -0.05], [0.5, 2.35, 0.06], [1.15, 2.2, -0.04], [-0.6, 1.62, -0.04], [0.15, 1.68, 0.03], [0.9, 1.55, -0.07], [-1.15, 0.95, 0.05]];
  pos.forEach(([x, y, r], i) => {
    const { recto, verso, l, h } = carte(i);
    const geo = new THREE.PlaneGeometry(l, h);
    const piv = new THREE.Group(); piv.position.set(x, y, 0.03 + i * 0.002); piv.rotation.z = r; g.add(piv);
    const a = it.ajoute(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: recto, roughness: 0.6 })), "carte"); piv.add(a);
    const b = it.ajoute(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: verso, roughness: 0.8 })), "carte"); b.rotation.y = Math.PI; piv.add(b);
    const punaise = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: [0xe6007e, 0xffd400, 0x1d3fbb][i % 3], roughness: 0.3 })); punaise.position.set(0, h / 2 - 0.03, 0.02); piv.add(punaise);
    const C = { piv, cible: 0, a: 0 }; a.userData.carte = b.userData.carte = C; cartes.push(C);
  });
  // timbres en vrac
  for (let i = 0; i < 9; i++) {
    const t = toile(120, 150, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = ["#c0262d", "#1d3fbb", "#1e8c45", "#ff7a00", "#8e5ba8"][i % 5]; c.fillRect(10, 10, W - 20, H - 20); c.fillStyle = "#fff"; c.font = '400 26px "Rakkas"'; c.textAlign = "center"; c.fillText(i % 2 ? "المغرب" : "ROYAL", W / 2, H / 2); c.font = '400 20px "Alfa Slab One"'; c.fillText(i % 2 ? "1.20" : "12p", W / 2, H - 22); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.position.set(-1.2 + alea() * 2.5, 0.95 + alea() * 1.9, 0.02); m.rotation.z = (alea() - 0.5) * 0.6; g.add(m);
  }
  it.texte({ date: "1961 → 1973", titre: "Larache, Londres", technique: ["Cartes postales, timbres", "Cliquez pour les retourner"], paragraphes: ["Hajjaj naît en 1961 à Larache, port de pêche sur l'Atlantique, au nord du Maroc. Son père, parti travailler à Londres, ne sait ni lire ni écrire.", "En 1973, à 12 ans, il le rejoint avec sa famille. Londres lui paraît « difficile, étrange et triste »."] }, 2.6, 1.8);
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
  const { g, it } = station(scene, S, { type: "valise", titre: "La valise", sous: "Cliquez pour la fermer", hauteurVue: 1.6, plonge: 0.35, cible: [0, 0.75, 0.6], lampe: [[0, 3.4, 2.2], [0, 0.6, 0.6]], force: 0.6 });
  it.noter([[0.45, 0.32, 0.95, "Malle en bois cerclée de fer : le bagage des familles qui émigrent"], [-0.2, 0.62, 0.66, "Du wax plié : les tissus du pays, emportés"], [0.25, 0.66, 0.55, "Une photo de famille"], [-0.25, 1.0, 0.36, "Étiquettes : Larache, le ferry de Tanger, Londres"]]);
  const cuir = toile(512, 256, (c, W, H) => { c.fillStyle = "#7a3b1c"; c.fillRect(0, 0, W, H); usure(c, W, H, 300, 0.12); c.fillStyle = "#4a2410"; c.fillRect(0, H * 0.45, W, 14); });
  // la valise est recouverte du wax de goat (fleurs rouges sur bleu)
  const waxV = new THREE.TextureLoader().load("assets/objets/valise-wax.webp"); waxV.colorSpace = THREE.SRGBColorSpace; waxV.wrapS = waxV.wrapT = THREE.RepeatWrapping; waxV.repeat.set(1.3, 1.3); waxV.anisotropy = 8;
  const mc = new THREE.MeshStandardMaterial({ map: waxV, roughness: 0.75 });
  const W = 0.9, D = 0.55, Hb = 0.2, ep = 0.02;
  // la malle en bois cerclée de fer, sur laquelle la valise est posée
  const bois = toile(512, 256, (c, W2, H2) => { c.fillStyle = "#5a3a20"; c.fillRect(0, 0, W2, H2); for (let y = 0; y < H2; y += 32) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, y, W2, 2); } for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? "255,220,170" : "0,0,0"},.06)`; c.fillRect(Math.random() * W2, Math.random() * H2, 30 + Math.random() * 80, 1.5); } c.fillStyle = "#2a2622"; c.fillRect(0, 0, W2, 18); c.fillRect(0, H2 - 18, W2, 18); for (const x of [0.12, 0.88]) c.fillRect(W2 * x - 10, 0, 20, H2); c.fillStyle = "#b08a3a"; c.fillRect(W2 / 2 - 22, H2 * 0.3, 44, 54); usure(c, W2, H2, 80, 0.15); });
  const mb = new THREE.MeshStandardMaterial({ map: bois, roughness: 0.7 });
  const malle = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.46, 0.62), mb), "valise"); malle.position.set(0, 0.23, 0.62); malle.rotation.y = 0.05; g.add(malle);
  const val = new THREE.Group(); val.position.set(0, 0.46, 0.64); val.rotation.y = 0.16; g.add(val);
  for (const [w, h, d, x, y, z] of [[W, ep, D, 0, ep / 2, 0], [ep, Hb, D, -W / 2, Hb / 2, 0], [ep, Hb, D, W / 2, Hb / 2, 0], [W, Hb, ep, 0, Hb / 2, D / 2], [W, Hb, ep, 0, Hb / 2, -D / 2]]) { const b = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mc), "valise"); b.position.set(x, y, z); val.add(b); }
  // contenu : tissu wax plié, cassettes, photo
  const tw = motif("wax"); tw.wrapS = tw.wrapT = THREE.RepeatWrapping; tw.repeat.set(0.6, 0.6);
  const tissu = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.4), new THREE.MeshStandardMaterial({ map: tw, roughness: 0.9 })); tissu.position.set(-0.2, 0.15, 0); val.add(tissu);
  const tk = motif("kente"); const tissu2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.3), new THREE.MeshStandardMaterial({ map: tk, roughness: 0.9 })); tissu2.position.set(0.22, 0.15, 0.08); tissu2.rotation.y = 0.3; val.add(tissu2);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2), new THREE.MeshStandardMaterial({ map: toile(160, 200, (c, W2, H2) => { c.fillStyle = "#f3eee3"; c.fillRect(0, 0, W2, H2); c.fillStyle = "#6a5a48"; c.fillRect(10, 10, W2 - 20, H2 - 50); c.fillStyle = "#3b2f24"; c.beginPath(); c.arc(W2 / 2, 60, 22, 0, 7); c.fill(); c.fillRect(W2 / 2 - 28, 82, 56, 60); }), roughness: 0.7 }));
  photo.rotation.x = -Math.PI / 2; photo.rotation.z = 0.4; photo.position.set(0.25, 0.195, -0.12); val.add(photo);
  // couvercle à charnière, avec étiquettes de voyage
  const dessinEtiq = (c, W2, H2, im) => {
    c.fillStyle = "#1d2f7a"; c.fillRect(0, 0, W2, H2);
    if (im) for (let y = 0; y < H2; y += 260) for (let x = 0; x < W2; x += 195) c.drawImage(im, x, y, 195, 260);
    const ronde = (x, y, r, f, t1, t2) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `400 ${r * 0.42}px "Alfa Slab One"`; c.fillText(t1, x, y + 4); c.font = `400 ${r * 0.3}px "Rakkas"`; c.fillText(t2, x, y + r * 0.5); };
    ronde(120, 110, 80, "#c0262d", "LONDON", "لندن"); ronde(330, 200, 70, "#1d3fbb", "LARACHE", "العرايش"); ronde(420, 80, 56, "#1e8c45", "TANGER", "طنجة");
    c.save(); c.translate(150, 250); c.rotate(-0.2); c.fillStyle = "#ffd400"; c.fillRect(-90, -30, 180, 60); c.fillStyle = "#111"; c.font = '400 30px "Alfa Slab One"'; c.textAlign = "center"; c.fillText("FERRY 1973", 0, 10); c.restore();
  };
  const etiq = toile(512, 320, (c, W2, H2) => dessinEtiq(c, W2, H2, null));
  { const im = new Image(); im.onload = () => { dessinEtiq(etiq.image.getContext("2d"), 512, 320, im); etiq.needsUpdate = true; }; im.src = "assets/objets/valise-wax.webp"; }
  const couv = new THREE.Group(); couv.position.set(0, Hb, -D / 2); val.add(couv);
  const doublure = motif("kente"); doublure.wrapS = doublure.wrapT = THREE.RepeatWrapping;
  const plaque = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), [mc, mc, new THREE.MeshStandardMaterial({ map: etiq, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: doublure, roughness: 0.9 }), mc, mc]), "valise");
  plaque.position.set(0, 0.03, D / 2); couv.add(plaque);
  it.texte({ date: "1973", titre: "Le départ", technique: ["Valise et malle", "Cliquez pour la fermer"], paragraphes: ["1973 : la famille quitte Larache pour Londres, avec ce qu'elle peut emporter.", "Trente ans plus tard, c'est encore une valise, pleine de ses tirages, qu'il apporte en 2006 à la curatrice Rose Issa. Sa première exposition à Londres suit en 2008."] }, 1.4, 0.55);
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
  it.noter([[0.02, 1.93, 0.64, "Un « set » : des caisses de basses empilées, à la jamaïcaine"], [-0.5, 0.45, 0.66, "Les basses du dub : on les sent dans le ventre"]]);
  const noir = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 });
  const cone = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.8 });
  const pile = [[-0.5, 0, 0.9, 0.9, 0], [0.5, 0, 0.9, 0.9, 1], [-0.45, 0.9, 0.8, 0.7, 2], [0.45, 0.9, 0.8, 0.7, 3], [0.02, 1.6, 0.72, 0.66, 1]];   // caisse du haut : proportions d'une vraie enceinte (plus de face étirée)
  const hp = [];
  pile.forEach(([x, y, w, h, i], k) => {
    const caisse = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), [noir, noir, noir, noir, new THREE.MeshStandardMaterial({ map: faceBaffle(i), roughness: 0.7 }), noir]), "sono");
    caisse.position.set(x, y + h / 2, 0.32); caisse.rotation.y = (k % 2 ? -1 : 1) * 0.03; g.add(caisse);
    const n = 1;
    for (let j = 0; j < n; j++) {
      const r = Math.min(w, h) * 0.36;
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.5, 28, 1, true), cone); c.rotation.x = -Math.PI / 2; c.position.set(x + (n > 1 ? (j - 0.5) * 0.5 : 0), y + h / 2, 0.63); g.add(c);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.3 })); cap.rotation.x = Math.PI / 2; cap.position.copy(c.position); cap.position.z -= r * 0.18; g.add(cap);
      hp.push({ c, cap, z0: c.position.z });
    }
  });
  it.texte({ date: "Londres, années 80", titre: "Sound system", technique: ["Enceintes empilées", "Cliquez : dub"], paragraphes: ["Les sound systems, ces murs d'enceintes venus de Jamaïque, font vibrer le Londres caribéen de son adolescence : reggae, dub, puis hip-hop.", "La musique reste au cœur de son travail : ses modèles sont souvent des musiciens, et il photographie en rythme."] }, 1.6, 1.6);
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
