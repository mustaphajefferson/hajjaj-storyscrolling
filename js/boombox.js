/* Partie I. Le ghetto-blaster et la pile de cassettes, posés sur une caisse rouge.
   Clic : on ouvre la page « Sa musique » (les cassettes), sans quitter le couloir. */
import * as THREE from "three";
import { CASSETTES } from "./data.js?v=65";
import { station, toile, usure } from "./peint.js?v=65";

function faceBoombox() {
  return toile(1024, 512, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2b2b2e"); g.addColorStop(1, "#141416"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // chromes
    c.fillStyle = "#b9bcc2"; c.fillRect(0, 0, W, 18); c.fillRect(0, H - 14, W, 14);
    for (const x of [W * 0.2, W * 0.8]) {
      // haut-parleurs : grille + cône
      c.save(); c.translate(x, H * 0.56);
      c.fillStyle = "#0b0b0c"; c.beginPath(); c.arc(0, 0, 170, 0, 7); c.fill();
      c.strokeStyle = "#9aa0a8"; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 172, 0, 7); c.stroke();
      c.fillStyle = "#1c1c1f"; for (let a = 0; a < 400; a++) { const r = Math.sqrt(Math.random()) * 160, t = Math.random() * 7; c.fillRect(Math.cos(t) * r, Math.sin(t) * r, 3, 3); }
      const cg = c.createRadialGradient(0, 0, 4, 0, 0, 90); cg.addColorStop(0, "#5b5b60"); cg.addColorStop(1, "#18181a"); c.fillStyle = cg; c.beginPath(); c.arc(0, 0, 90, 0, 7); c.fill();
      c.fillStyle = "#c9ccd2"; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill();
      c.restore();
    }
    // lecteur de cassette au milieu
    c.fillStyle = "#0c0c0d"; c.fillRect(W * 0.36, H * 0.34, W * 0.28, H * 0.42);
    c.strokeStyle = "#8d9299"; c.lineWidth = 4; c.strokeRect(W * 0.36, H * 0.34, W * 0.28, H * 0.42);
    c.fillStyle = "#e6007e"; c.fillRect(W * 0.385, H * 0.42, W * 0.23, H * 0.2);
    c.fillStyle = "#fff4e2"; c.fillRect(W * 0.395, H * 0.45, W * 0.21, H * 0.07);
    c.fillStyle = "#222"; for (const x of [0.44, 0.56]) { c.beginPath(); c.arc(W * x, H * 0.57, 16, 0, 7); c.fill(); }
    // touches
    for (let i = 0; i < 6; i++) { c.fillStyle = i === 1 ? "#d72631" : "#c3c6cc"; c.fillRect(W * 0.37 + i * 46, H * 0.08, 38, 30); }
    // cadran radio
    c.fillStyle = "#e8d9a8"; c.fillRect(W * 0.37, H * 0.2, W * 0.26, 34);
    c.fillStyle = "#333"; for (let i = 0; i < 26; i++) c.fillRect(W * 0.38 + i * 10, H * 0.2 + 6, 2, i % 5 ? 10 : 18);
    c.fillStyle = "#d72631"; c.fillRect(W * 0.5, H * 0.2 + 2, 3, 30);
    c.font = '400 26px "Alfa Slab One"'; c.fillStyle = "#c3c6cc"; c.textAlign = "center"; c.fillText("WAHLOO  SOUND", W / 2, H * 0.86);
    usure(c, W, H, 80, 0.12);
  });
}
const COUL = ["#d72631", "#ffd400", "#1d3fbb", "#e6007e", "#49b33a", "#ff7a00", "#f4f2ee"];
function faceCassette(i) {
  return toile(256, 160, (c, W, H) => {
    c.fillStyle = "#1a1a1c"; c.fillRect(0, 0, W, H);
    c.fillStyle = COUL[i % COUL.length]; c.fillRect(14, 12, W - 28, H * 0.62);
    c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(22, 20, W - 44, 26);
    c.fillStyle = "#111"; c.fillRect(W * 0.3, H * 0.4, W * 0.4, H * 0.22);
    c.fillStyle = "#eee"; for (const x of [0.38, 0.62]) { c.beginPath(); c.arc(W * x, H * 0.51, 10, 0, 7); c.fill(); }
  }, { grainA: 0.08 });
}

export function creerBoombox(scene, ouvrirMusique) {
  const S = CASSETTES;
  const { g, it } = station(scene, S, { type: "boombox", titre: "Sa musique", sous: "Les cassettes de Hajjaj", hauteurVue: 2.2, cible: [0, 1.1, 0.5], force: 0.6 });
  it.sous = "Cliquez pour approcher, puis sur le poste pour choisir la musique";
  // 1er clic : on s'approche et le texte s'écrit ; 2e clic sur le poste ou les cassettes : « Sa musique »
  it.saisir = (hit) => { if (hit.object.userData.part !== "caisse") ouvrirMusique(); return false; };
  it.texte({ date: "Londres · années 80", titre: "Le ghetto-blaster", technique: ["Cassettes, poste à piles,", "caisse de soda"], paragraphes: [
    "Le poste qu'on porte sur l'épaule : la musique de la rue, du hip-hop au reggae. Les compilations s'échangeaient sur cassette.",
    "Hajjaj photographie toujours en musique : « Je mets un morceau et je photographie en rythme. » — Hassan Hajjaj, catalogue Textuel, 2026",
    "C'est la Philharmonie qui a proposé qu'Acid Arab compose l'environnement sonore. « On a créé un groupe WhatsApp. Hassan jouait du berimbau et leur envoyait. Ils lui ont demandé de trouver un endroit pour l'enregistrer. Hélas, juste avant, Hassan a réussi à casser son berimbau. » — Jenny Fremont",
    "Cliquez sur le poste pour ouvrir ses cassettes et choisir la musique de la visite." ] }, 1.0, 1.2);
  it.noter([[0, 0.9, 0.55, "Le ghetto-blaster : le son nomade du hip-hop des années 80"], [0.5, 0.7, 0.72, "Cassettes : les mixtapes qu'on s'échangeait"], [-0.4, 0.3, 0.74, "Une caisse de soda, son tabouret préféré"]]);
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.55 });
  // caisse rouge debout (ajourée)
  const caisse = new THREE.Group(); caisse.position.set(0, 0, 0.45); g.add(caisse);
  for (const [w, h, d, x, y, z] of [[0.9, 0.04, 0.6, 0, 0.6, 0], [0.04, 0.6, 0.6, -0.43, 0.3, 0], [0.04, 0.6, 0.6, 0.43, 0.3, 0], [0.9, 0.12, 0.04, 0, 0.5, 0.28], [0.9, 0.12, 0.04, 0, 0.1, 0.28], [0.9, 0.12, 0.04, 0, 0.3, -0.28]]) {
    const b = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rouge), "caisse"); b.position.set(x, y, z); caisse.add(b);
  }
  // le ghetto-blaster
  const noir = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.5 });
  const face = new THREE.MeshStandardMaterial({ map: faceBoombox(), roughness: 0.45, metalness: 0.2 });
  const bb = it.ajoute(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.2), [noir, noir, noir, noir, face, noir]), "boombox");
  bb.position.set(0, 0.83, 0.42); bb.rotation.y = 0.12; g.add(bb);
  const poignee = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: 0.3 }));
  poignee.position.set(0, 1.04, 0.42); poignee.rotation.y = 0.12; g.add(poignee);
  // cassettes éparpillées (pas en pile droite)
  const geoK = new THREE.BoxGeometry(0.1, 0.016, 0.064);
  const cass = [];
  for (let i = 0; i < 9; i++) {
    const mat = new THREE.MeshStandardMaterial({ map: faceCassette(i), roughness: 0.4 });
    const m = it.ajoute(new THREE.Mesh(geoK, [noir, noir, mat, noir, noir, noir]), "cassette");
    const pile = i < 5;
    m.position.set(pile ? 0.5 + Math.sin(i) * 0.01 : -0.3 + (i - 5) * 0.14, pile ? 0.62 + i * 0.017 : 0.625 + ((i * 7) % 3) * 0.002, pile ? 0.7 : 0.66 + (i % 2) * 0.05);
    m.rotation.y = pile ? i * 0.35 : (i * 1.3) % 1 - 0.5; m.userData.y0 = m.position.y; g.add(m); cass.push(m);
  }
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    // le ghetto-blaster bat la mesure quand on le survole
    const b = it.survol * Math.max(0, Math.sin(t * 9.4)) ** 6;
    bb.scale.set(1 + b * 0.02, 1 + b * 0.03, 1);
    cass.forEach((m, i) => (m.position.y = m.userData.y0 + b * 0.006 * (1 + (i % 3))));
  };
  return it;
}
