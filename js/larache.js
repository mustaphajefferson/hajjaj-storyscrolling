/* Londres : la valise ouverte posée sur une malle (clic = elle se ferme et se rouvre)
   et le sound system londonien (sans animation au clic). Les cartes postales ont été retirées (27 déc.). */
import * as THREE from "three";
import { VALISE, SONO } from "./data.js?v=65";
import { station, toile, usure, alea, souffle, note } from "./peint.js?v=65";
import { motif } from "./cloth.js?v=65";
import { audio, boucle } from "./musique.js?v=65";

/* ---------- valise ---------- */
export function creerValise(scene) {
  const S = VALISE;
  const { g, it } = station(scene, S, { type: "valise", titre: "La valise", sous: "Cliquez pour la fermer", hauteurVue: 1.6, plonge: 0.35, cible: [0, 0.75, 0.6], lampe: [[0, 3.4, 2.2], [0, 0.6, 0.6]], force: 0.6 });
  it.noter([[0.45, 0.32, 0.95, "Malle en bois cerclée de fer : le bagage des familles qui émigrent"], [-0.2, 0.62, 0.66, "Du wax plié : les tissus du pays, emportés"], [0.25, 0.66, 0.55, "Le portrait du studio de Larache, celui qu'on envoyait au père"], [-0.25, 1.0, 0.36, "Couvercle et doublure en wax : le tissu africain qui voyage avec la famille"]]);
  const cuir = toile(512, 256, (c, W, H) => { c.fillStyle = "#7a3b1c"; c.fillRect(0, 0, W, H); usure(c, W, H, 300, 0.12); c.fillStyle = "#4a2410"; c.fillRect(0, H * 0.45, W, 14); });
  // la valise est recouverte du wax de goat (fleurs rouges sur bleu)
  const mc = new THREE.MeshStandardMaterial({ map: cuir, roughness: 0.6 });
  // le dessus du couvercle : le wax de goat (fleurs rouges sur bleu)
  const waxV = new THREE.TextureLoader().load("assets/objets/valise-wax.webp"); waxV.colorSpace = THREE.SRGBColorSpace; waxV.anisotropy = 8;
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
  const couv = new THREE.Group(); couv.position.set(0, Hb, -D / 2); val.add(couv);
  const plaque = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), [mc, mc, new THREE.MeshStandardMaterial({ map: waxV, roughness: 0.75 }), new THREE.MeshStandardMaterial({ map: waxV, color: 0xd8d2c8, roughness: 0.9 }), mc, mc]), "valise");
  plaque.position.set(0, 0.03, D / 2); couv.add(plaque);
  it.texte({ date: "1973", titre: "Le départ", technique: ["Valise et malle", "Cliquez pour la fermer"], paragraphes: ["En 1973, la famille quitte Larache pour rejoindre le père à Londres, avec ce qu'elle peut emporter. Il a 12 ans.", "Sources : AramcoWorld, 2020.", "« Il est arrivé à l'âge de 12-13 ans, et Londres lui a apporté énormément. Ses copains venaient du monde entier : il a vu les mêmes batailles que les Pakistanais, que les Jamaïcains. » — Jenny Fremont, directrice du studio", "« Beaucoup de jeunes connaissent son histoire : il a grandi au Maroc, il est arrivé à Londres, mais il parle toujours du Maroc. Il faut juste être fier d'où on vient, d'où que ce soit. » — Jenny Fremont", "Trente ans plus tard, il arrive chez la galeriste Rose Issa avec une valise cabossée, pleine de tirages qu'il gardait secrets depuis des années. Sa première exposition personnelle au Royaume-Uni suit en 2008.", "Sources : AramcoWorld, 2020."] }, 1.4, 1.75);       // à hauteur des yeux, hors du halo qui éclaire la valise au sol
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
  const { g, it } = station(scene, S, { type: "sono", titre: "Sound system", sous: "Londres · années 80", hauteurVue: 2.9, cible: [0, 1.4, 0.5], force: 0.6 });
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
  it.texte({ date: "Londres, années 80", titre: "Sound system", technique: ["Enceintes empilées"], paragraphes: ["Les sound systems, ces murs d'enceintes venus de Jamaïque, font vibrer le Londres caribéen de son adolescence : reggae, dub, puis hip-hop.", "La musique reste au cœur de son travail : ses modèles sont souvent des musiciens, et il photographie en rythme.", "Sources : dossier de presse."] }, 1.6, 1.6);
  // (plus d'animation ni de boucle de dub au clic : goat, 27 déc.)
  it.saisir = () => false;
  it.maj = (dt) => { it.base(dt); };
  return it;
}
