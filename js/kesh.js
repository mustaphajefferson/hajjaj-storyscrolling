/* Partie V. Kesh Angels : deux photos de la série, face à face (photos fournies par goat). Survol = une mobylette passe dans la ruelle (son fabriqué en code). */
import * as THREE from "three";
import { KESH } from "./data.js?v=64";
import { station, toile, usure } from "./peint.js?v=64";
import { audio } from "./musique.js?v=64";
import { HAUT, CENTRE_Y, lampeTableau, ombreContact } from "./paintings.js?v=64";

// les photos de la série fournies par goat
const chargeurK = new THREE.TextureLoader();
function photo(n) { const t = chargeurK.load(`assets/oeuvres/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function provisoire(i) {
  return toile(768, 1024, (c, W, H) => {
    c.fillStyle = i ? "#e6007e" : "#1d3fbb"; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < W; x += 60) { c.fillStyle = i ? "#ffd400" : "#f4f2ee"; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
    // la mobylette (silhouette) et la motarde voilée
    c.fillStyle = "#151515"; c.strokeStyle = "#151515"; c.lineWidth = 22;
    for (const x of [W * 0.25, W * 0.75]) { c.beginPath(); c.arc(x, H * 0.78, 95, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(W * 0.25, H * 0.78); c.lineTo(W * 0.45, H * 0.62); c.lineTo(W * 0.68, H * 0.62); c.lineTo(W * 0.75, H * 0.78); c.stroke();
    c.beginPath(); c.moveTo(W * 0.68, H * 0.62); c.lineTo(W * 0.72, H * 0.42); c.lineTo(W * 0.8, H * 0.4); c.stroke();
    c.fillStyle = i ? "#1e8c45" : "#c0262d"; c.beginPath(); c.moveTo(W * 0.4, H * 0.62); c.lineTo(W * 0.46, H * 0.32); c.quadraticCurveTo(W * 0.5, H * 0.18, W * 0.56, H * 0.32); c.lineTo(W * 0.66, H * 0.62); c.closePath(); c.fill();
    c.fillStyle = i ? "#ffd400" : "#f4f2ee"; c.beginPath(); c.arc(W * 0.51, H * 0.22, 46, 0, 7); c.fill();
    c.fillStyle = "#151515"; c.fillRect(W * 0.47, H * 0.2, 80, 22);
    c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(0, H - 90, W, 90); c.fillStyle = "#fff"; c.font = '400 34px "Alfa Slab One"'; c.textAlign = "center"; c.fillText("KESH ANGELS · VISUEL À FOURNIR", W / 2, H - 34);
    usure(c, W, H, 80, 0.1);
  });
}

// mobylette : moteur deux-temps (dents de scie + modulation rapide), qui passe de gauche à droite
function mob(sens = 1) {
  const a = audio(), t0 = a.currentTime, D = 2.6;
  const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(48, t0); o.frequency.linearRampToValueAtTime(92, t0 + 0.9); o.frequency.linearRampToValueAtTime(80, t0 + D);
  const lfo = a.createOscillator(); lfo.type = "square"; lfo.frequency.setValueAtTime(24, t0); lfo.frequency.linearRampToValueAtTime(46, t0 + 0.9);
  const lg = a.createGain(); lg.gain.value = 0.5; const am = a.createGain(); am.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
  const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; f.Q.value = 3;
  const g = a.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.16, t0 + 0.6); g.gain.linearRampToValueAtTime(0, t0 + D);
  const p = a.createStereoPanner(); p.pan.setValueAtTime(-0.9 * sens, t0); p.pan.linearRampToValueAtTime(0.9 * sens, t0 + D);
  o.connect(am).connect(f).connect(g).connect(p).connect(a.destination);
  o.start(t0); lfo.start(t0); o.stop(t0 + D + 0.1); lfo.stop(t0 + D + 0.1);
}

const TEXTES = [
  ["« Kesh », c'est Marrakech ; « Angels », un clin d'œil aux Hell's Angels. Ce ne sont pas des motardes de gang mais des amies de son quartier, qui roulent en mobylette tous les jours.", "Sources : NPR, 2014."],
  ["Djellabas et voiles aux faux logos, babouches marquées Nike ou Adidas : « Je mets simplement en valeur ma culture à travers la culture de la moto. » — Hassan Hajjaj, NPR, 2014"],
  ["« Je voulais montrer au monde ce que je voyais de ce pays et de ses gens : l'énergie, l'attitude, l'inventivité et le glamour de la mode de rue. » — Hassan Hajjaj, By Hassan Hajjaj, Rose Issa Projects, 2014"],
  ["Autour, le cadre d'objets du quotidien marocain, répétés comme un motif de zellige."],
];
export function creerKesh(scene) {
  const items = [];
  KESH.photos.forEach((P, i) => {
    const cote = P.cote, L = HAUT * P.r;
    const S = { z: P.z, cote };
    const { g, it } = station(scene, S, { type: "kesh", titre: "Kesh Angels", sous: "2010/1431", hauteurVue: HAUT, interactif: false, cible: [0, CENTRE_Y, 0.05], lampe: [[0, CENTRE_Y + HAUT / 2 + 1.9, 1.7], [0, CENTRE_Y - 0.1, 0]], force: 0.7 });
    const tirage = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(L, HAUT, 0.07), [null, null, null, null, null, null].map((_, k) => k === 4 ? new THREE.MeshStandardMaterial({ map: photo(P.img), roughness: 0.82, color: 0xc4c4c4 }) : new THREE.MeshStandardMaterial({ color: 0xe4ded3, roughness: 0.6 }))), "photo");
    tirage.position.set(0, CENTRE_Y, 0.05); g.add(tirage); it.cible = tirage;
    const ombre = ombreContact(L, HAUT); ombre.position.set(0.05, CENTRE_Y - 0.1, 0.012); g.add(ombre);
    const lampe = lampeTableau(0.62); lampe.position.set(0, CENTRE_Y + HAUT / 2 + 0.3, 0.4); g.add(lampe);
    it.texte({ date: "2010/1431", titre: "Kesh Angels", technique: ["Hassan Hajjaj", "Série Kesh Angels"], paragraphes: TEXTES[i % TEXTES.length] }, L, CENTRE_Y);
    let prec = 0, repos = 0;
    it.maj = (dt) => {
      it.base(dt);
      repos = Math.max(0, repos - dt);
      if (it.survol > 0.5 && prec <= 0.5 && repos <= 0) { mob(cote); repos = 3; }
      prec = it.survol;
    };
    items.push(it);
  });
  return items;
}
