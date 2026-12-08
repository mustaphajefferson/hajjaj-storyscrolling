/* Partie II. La machine à coudre : une vieille machine noire à décors dorés sur une table de tailleur.
   Au survol, elle coud : l'aiguille s'emballe, le tissu avance et un logo détourné apparaît point par point.
   Clic : elle coud plus vite ; quand le logo est fini, un nouveau tissu arrive. */
import * as THREE from "three";
import { COUTURE } from "./data.js";
import { station, toile, usure, souffle } from "./peint.js";

const LOGOS = [
  { fond: "#d72631", fil: "#f6e7c1", ar: "عندي والو", la: "ANDY WAHLOO" },
  { fond: "#1d3fbb", fil: "#ffd400", ar: "حجاج", la: "HH  MARRAKECH" },
  { fond: "#1e8c45", fil: "#ffffff", ar: "النجوم", la: "JUST WAHLOO" },
];
function logo(L, W, H) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = L.fil;
  x.font = '400 190px "Rakkas"'; x.fillText(L.ar, W / 2, H * 0.42);
  x.font = '400 64px "Alfa Slab One"'; x.fillText(L.la, W / 2, H * 0.8);
  // point lancé : hachures diagonales dans les lettres
  x.globalCompositeOperation = "source-atop";
  for (let i = -H; i < W; i += 5) { x.strokeStyle = i % 10 ? "rgba(0,0,0,.28)" : "rgba(255,255,255,.35)"; x.lineWidth = 2; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H * 0.4, H); x.stroke(); }
  return c;
}

export function creerCouture(scene) {
  const S = COUTURE;
  const { g, it } = station(scene, S, { type: "couture", titre: "La machine à coudre", sous: "Survolez : elle coud un logo", hauteurVue: 2.0, cible: [0, 1.1, 0.5], force: 0.65 });
  const brun = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.7 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.7), brun); table.position.set(0, 0.78, 0.5); g.add(table);
  for (const [x, z] of [[-0.68, 0.2], [0.68, 0.2], [-0.68, 0.8], [0.68, 0.8]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), brun); p.position.set(x, 0.39, z); g.add(p); }
  // pédale et grille en fonte
  const fonte = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5, metalness: 0.6 });
  const pedale = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.3), fonte); pedale.position.set(0, 0.08, 0.55); pedale.rotation.x = -0.15; g.add(pedale);

  // la machine : profil en C extrudé, décor doré peint
  const deco = toile(512, 256, (c, W, H) => {
    c.fillStyle = "#0d0d0e"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#c9a14a"; c.lineWidth = 3;
    for (let i = 0; i < 14; i++) { c.beginPath(); const x = 40 + i * 32; c.moveTo(x, H * 0.7); c.bezierCurveTo(x + 10, H * 0.5, x - 14, H * 0.4, x + 6, H * 0.25); c.stroke(); c.beginPath(); c.arc(x + 6, H * 0.23, 5, 0, 7); c.stroke(); }
    c.fillStyle = "#c9a14a"; c.font = '400 54px "Rakkas"'; c.textAlign = "center"; c.fillText("حجاج", W * 0.5, H * 0.92);
    usure(c, W, H, 50, 0.12);
  });
  deco.wrapS = deco.wrapT = THREE.RepeatWrapping; deco.repeat.set(1.6, 2.2);
  const noir = new THREE.MeshStandardMaterial({ map: deco, roughness: 0.25, metalness: 0.3 });
  const f = new THREE.Shape();
  f.moveTo(-0.3, 0); f.lineTo(0.3, 0); f.lineTo(0.3, 0.08); f.lineTo(-0.16, 0.08); f.quadraticCurveTo(-0.2, 0.08, -0.2, 0.14); f.lineTo(-0.2, 0.24);
  f.lineTo(0.22, 0.24); f.lineTo(0.22, 0.14); f.lineTo(0.3, 0.14); f.lineTo(0.3, 0.32); f.quadraticCurveTo(0.3, 0.36, 0.26, 0.36); f.lineTo(-0.26, 0.36); f.quadraticCurveTo(-0.3, 0.36, -0.3, 0.32); f.closePath();
  const geoM = new THREE.ExtrudeGeometry(f, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  geoM.translate(0, 0, -0.065);
  const machine = it.ajoute(new THREE.Mesh(geoM, noir), "machine"); machine.position.set(0.05, 0.805, 0.42); g.add(machine);
  // volant (roue à droite) qui tourne
  const volant = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 28), new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: 0.3 }));
  volant.position.set(0.37, 1.08, 0.42); volant.rotation.y = Math.PI / 2; g.add(volant);
  const rayon = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.14, 0.008), volant.material); volant.add(rayon);
  // aiguille (à gauche, sous la tête)
  const aiguille = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 6), volant.material); aiguille.position.set(-0.21, 0.92, 0.47); g.add(aiguille);
  const pied = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.05), volant.material); pied.position.set(-0.21, 0.87, 0.47); g.add(pied);
  // bobine de fil sur le dessus
  const bobine = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0xffd400, roughness: 0.6 })); bobine.position.set(0.15, 1.21, 0.42); g.add(bobine);

  // le tissu : passe sous l'aiguille et retombe à l'avant de la table
  const W = 1024, H = 512;
  const tex = toile(W, H, () => {}, { grainA: 0 });
  const ctx = tex.userData.ctx;
  let iLogo = 0, prog = 0, dessine = -1, motifL = logo(LOGOS[0], W, H);
  const dessinerTissu = () => {
    const L = LOGOS[iLogo % LOGOS.length];
    ctx.fillStyle = L.fond; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; ctx.fillRect(0, y, W, 1); }
    const x = prog * W;
    if (x > 0) ctx.drawImage(motifL, 0, 0, x, H, 0, 0, x, H);
    tex.needsUpdate = true;
  };
  dessinerTissu();
  const geoT = new THREE.PlaneGeometry(1.2, 0.6, 24, 12);
  const pT = geoT.attributes.position;
  // la partie avant retombe par-dessus le bord de la table
  for (let k = 0; k < pT.count; k++) { const y = pT.getY(k); if (y < -0.08) { const d = -0.08 - y; pT.setY(k, -0.08 - Math.sin(Math.min(d * 5, Math.PI / 2)) * d * 0.9); pT.setZ(k, -(1 - Math.cos(Math.min(d * 5, Math.PI / 2))) * d * 0.9); } }
  geoT.computeVertexNormals(); geoT.computeBoundingSphere();
  const tissu = it.ajoute(new THREE.Mesh(geoT, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide })), "tissu");
  tissu.rotation.x = -Math.PI / 2; tissu.position.set(0, 0.808, 0.62); g.add(tissu);
  it.texte({ date: "Mode", titre: "Fait main", technique: ["Machine à coudre", "Survolez pour coudre"], paragraphes: ["Texte provisoire. Hajjaj dessine et coud ses vêtements : costumes en wax, djellabas à logos, chaussettes à pois. Ses modèles posent dans des habits qu'il a faits pour eux."] }, 1.6, 1.7);

  let vitesse = 0, phase = 0, tic = 0, attente = 0;
  it.saisir = () => { vitesse = 2.2; return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    const cible = Math.max(it.survol > 0.4 ? 1 : 0, vitesse > 1.01 ? vitesse : 0);
    vitesse += (cible - vitesse) * (1 - Math.exp(-dt * 3));
    if (attente > 0) { attente -= dt; if (attente <= 0) { iLogo++; prog = 0; motifL = logo(LOGOS[iLogo % LOGOS.length], W, H); dessine = -1; } }
    else if (vitesse > 0.05) prog = Math.min(1, prog + dt * 0.09 * vitesse);
    if (prog >= 1 && attente <= 0) attente = 1.8;
    phase += dt * vitesse * 38;
    aiguille.position.y = 0.92 + Math.sin(phase) * 0.025;
    volant.rotation.x = phase;
    // le tissu avance : le bord cousu reste sous l'aiguille
    tissu.position.x = 0.39 - prog * 1.2;
    if (Math.abs(prog - dessine) > 0.004) { dessine = prog; dessinerTissu(); }
    // le bruit de la machine : petits clics réguliers
    tic -= dt * vitesse * 6;
    if (vitesse > 0.3 && tic <= 0) { tic = 1; souffle(0.03, { freq: 3500, q: 3, gain: 0.05 * Math.min(1, vitesse) }); }
  };
  return it;
}
