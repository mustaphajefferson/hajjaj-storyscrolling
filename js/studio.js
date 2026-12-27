/* Le studio de Larache (années 60) : la genèse, au tout début de la ruelle. Hajjaj s'en souvient
   (Tate Etc. n°59, 2023) : « un sol en damier, un rideau derrière, et tous ces accessoires : une petite
   voiture de course en métal, un cheval en plastique, des tenues de cow-boy avec pistolet et chapeau ».
   Sa mère l'habillait et le parfumait, le portrait partait vers son père, en Angleterre.
   C'est le visiteur qui photographie : clic = le flash, et un tirage noir et blanc se révèle au mur. */
import * as THREE from "three";
import { STUDIO } from "./data.js?v=64";
import { station, toile, usure } from "./peint.js?v=64";
import { flash as sonFlash } from "./sons.js?v=64";
import { LEGER } from "./qualite.js?v=64";

// les tirages qui sortent au clic : ses portraits, en noir et blanc (Jenny Fremont : « Hassan adore le noir et blanc »)
const TIRAGES = ["gnawa-assis", "maia-barouh", "yakut", "tbel", "kente", "caravane", "billie-eilish"];

// le rideau de fond : velours lie-de-vin, plis verticaux
function texRideau() {
  return toile(512, 512, (x, W, H) => {
    for (let i = 0; i < W; i++) {
      const v = 0.5 + 0.5 * Math.sin(i / W * Math.PI * 2 * 9) * 0.8 + 0.2 * Math.sin(i / W * Math.PI * 2 * 23);
      const l = 28 + v * 40;
      x.fillStyle = `rgb(${l + 34},${l * 0.42},${l * 0.4})`; x.fillRect(i, 0, 1, H);
    }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(0.2, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.25)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    usure(x, W, H, 30, 0.06);
  }, { grainA: 0.05 });
}
// le sol en damier noir et blanc, un peu usé
function texDamier() {
  const t = toile(512, 256, (x, W, H) => {
    const n = 8, c = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) {
      x.fillStyle = (i + j) % 2 ? "#1b1a18" : "#e9e3d6"; x.fillRect(i * c, j * c, c + 1, c + 1);
    }
    usure(x, W, H, 80, 0.12);
  }, { grainA: 0.07 });
  return t;
}
// l'enveloppe par avion, adressée en Angleterre
function texEnveloppe() {
  return toile(512, 320, (x, W, H) => {
    x.fillStyle = "#efe7d6"; x.fillRect(0, 0, W, H);
    for (let i = -H; i < W + H; i += 36) {           // le liseré rouge et bleu des lettres par avion
      x.fillStyle = (i / 36) % 2 ? "#c8202a" : "#1d3fbb";
      for (const [y0, s] of [[0, 1], [H - 14, 1]]) { x.beginPath(); x.moveTo(i, y0); x.lineTo(i + 18, y0); x.lineTo(i + 18 + 14 * s, y0 + 14); x.lineTo(i + 14 * s, y0 + 14); x.fill(); }
    }
    x.fillStyle = "#1d3fbb"; x.font = "700 22px Manrope"; x.fillText("PAR AVION · BY AIR MAIL", 28, 54);
    x.fillStyle = "#c8202a"; x.fillRect(W - 112, 30, 80, 96); x.fillStyle = "#efe7d6"; x.fillRect(W - 106, 36, 68, 84);
    x.fillStyle = "#2f8f4a"; x.fillRect(W - 100, 42, 56, 60); x.fillStyle = "#efe7d6"; x.font = "700 13px Manrope"; x.fillText("MAROC", W - 95, 115);
    x.strokeStyle = "rgba(30,30,60,.55)"; x.lineWidth = 2; x.beginPath(); x.arc(W - 120, 92, 34, 0, 7); x.stroke();
    x.fillStyle = "#2a2a46"; x.font = "italic 500 30px Manrope";
    x.fillText("Mr Hajjaj", 150, 170); x.fillText("London", 150, 214); x.fillText("England", 150, 258);
    usure(x, W, H, 40, 0.08);
  }, { grainA: 0.04 });
}

// petits objets du studio, en volumes simples (jouets en plastique et en métal)
function cheval() {
  const g = new THREE.Group();
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf0e8da, roughness: 0.35 });
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.35 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.5 });
  const bois = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 });
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.26, 4, 12), blanc); corps.rotation.z = Math.PI / 2; corps.position.y = 0.36; g.add(corps);
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 10), blanc); cou.position.set(0.19, 0.5, 0); cou.rotation.z = -0.55; g.add(cou);
  const tete = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 10), blanc); tete.position.set(0.29, 0.6, 0); tete.rotation.z = -1.2; g.add(tete);
  for (const z of [-0.03, 0.03]) { const o = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), blanc); o.position.set(0.25, 0.68, z); g.add(o); }
  const criniere = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.03), noir); criniere.position.set(0.16, 0.56, 0); criniere.rotation.z = -0.55; g.add(criniere);
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.18, 6), noir); queue.position.set(-0.24, 0.32, 0); queue.rotation.z = -0.5; g.add(queue);
  const selle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.21), rouge); selle.position.set(-0.01, 0.465, 0); g.add(selle);
  for (const [x, z] of [[0.13, 0.06], [0.13, -0.06], [-0.13, 0.06], [-0.13, -0.06]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 8), blanc); p.position.set(x, 0.18, z); g.add(p);
  }
  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.2), bois); socle.position.y = 0.06; g.add(socle);
  for (const [x, z] of [[0.15, 0.11], [0.15, -0.11], [-0.15, 0.11], [-0.15, -0.11]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), rouge); r.rotation.x = Math.PI / 2; r.position.set(x, 0.035, z); g.add(r);
  }
  return g;
}
function voiture() {
  const g = new THREE.Group();
  const rouge = new THREE.MeshStandardMaterial({ color: 0xb8161c, roughness: 0.3, metalness: 0.35 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.5 });
  const caisse = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 4, 10), rouge); caisse.rotation.z = Math.PI / 2; caisse.scale.set(1, 1, 0.8); caisse.position.y = 0.07; g.add(caisse);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), noir); cockpit.position.set(-0.02, 0.1, 0); g.add(cockpit);
  const rond = new THREE.Mesh(new THREE.CircleGeometry(0.025, 14), blanc); rond.position.set(0.06, 0.075, 0.037); g.add(rond);
  for (const [x, z] of [[0.11, 0.06], [0.11, -0.06], [-0.11, 0.065], [-0.11, -0.065]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), noir); r.rotation.x = Math.PI / 2; r.position.set(x, 0.035, z); g.add(r);
  }
  return g;
}
function tabouret() {
  const g = new THREE.Group();
  const bois = new THREE.MeshStandardMaterial({ color: 0x6e4526, roughness: 0.75 });
  const assise = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 18), bois); assise.position.y = 0.5; g.add(assise);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.5, 6), bois); p.position.set(Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12); p.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); g.add(p); }
  // le chapeau de cow-boy, le pistolet et le parfum de sa mère, posés dessus
  const feutre = new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.9 });
  const calotte = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.09, 14), feutre); calotte.position.set(-0.03, 0.6, -0.02); g.add(calotte);
  const bord = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.075, 0), new THREE.Vector2(0.13, 0.004), new THREE.Vector2(0.155, 0.025)], 20), feutre); bord.position.set(-0.03, 0.552, -0.02); g.add(bord);
  const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.08, 0.015, 14), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 })); ruban.position.set(-0.03, 0.565, -0.02); g.add(ruban);
  const acier = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.35, metalness: 0.7 });
  const pist = new THREE.Group();
  const canon = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.018), acier); canon.position.x = 0.04; pist.add(canon);
  const crosse = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.5 })); crosse.position.set(-0.02, -0.025, 0); crosse.rotation.z = 0.35; pist.add(crosse);
  pist.rotation.set(Math.PI / 2, 0, 0.6); pist.position.set(0.08, 0.53, 0.08); g.add(pist);
  const verre = new THREE.MeshStandardMaterial({ color: 0xd9a24a, roughness: 0.1, transparent: true, opacity: 0.7, depthWrite: false });
  const flacon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.07, 12), verre); flacon.position.set(0.1, 0.555, -0.07); flacon.renderOrder = 2; g.add(flacon);
  const bouchon = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9a54a, roughness: 0.3, metalness: 0.4 })); bouchon.position.set(0.1, 0.6, -0.07); g.add(bouchon);
  return g;
}

export function creerStudio(scene) {
  const S = STUDIO;
  const { g, it } = station(scene, S, { type: "studio", titre: "Le studio de Larache", sous: "Cliquez : c'est vous le photographe", hauteurVue: 2.9, cible: [0.1, 1.4, 0.5], lampe: [[0.2, 6.6, 3.4], [0.2, 1.2, 0]], force: 0.45, angle: 0.68 });

  // le rideau derrière (de vrais plis, qui prennent la lumière) et sa tringle
  const geoR = new THREE.PlaneGeometry(2.2, 2.6, LEGER ? 24 : 48, 1), pr = geoR.attributes.position;
  for (let k = 0; k < pr.count; k++) pr.setZ(k, 0.05 + 0.035 * Math.sin(pr.getX(k) / 2.2 * Math.PI * 2 * 9));
  geoR.computeVertexNormals(); geoR.computeBoundingSphere();
  const rideau = it.ajoute(new THREE.Mesh(geoR, new THREE.MeshStandardMaterial({ map: texRideau(), roughness: 0.95 })), "fond"); rideau.position.set(-0.5, 1.33, 0); g.add(rideau);
  const laiton = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.4, metalness: 0.6 });
  const tringle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.4, 8), laiton); tringle.rotation.z = Math.PI / 2; tringle.position.set(-0.5, 2.65, 0.1); g.add(tringle);

  // le sol en damier, devant le rideau
  const sol = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshStandardMaterial({ map: texDamier(), roughness: 0.6 })), "fond");
  sol.rotation.x = -Math.PI / 2; sol.position.set(-0.5, 0.012, 0.6); g.add(sol);

  // les accessoires : le cheval en plastique, la petite voiture de course, le tabouret (chapeau, pistolet, parfum)
  const ch = cheval(); ch.position.set(-0.95, 0.012, 0.55); ch.rotation.y = 0.35; g.add(ch);
  const vo = voiture(); vo.position.set(-0.25, 0.012, 0.85); vo.rotation.y = -0.5; g.add(vo);
  const ta = tabouret(); ta.position.set(0.15, 0.012, 0.45); g.add(ta);
  for (const o of [ch, vo, ta]) o.traverse((m) => { if (m.isMesh) it.ajoute(m, "objet"); });

  // à droite : le tirage qui se révèle au mur, et l'enveloppe qui partira vers l'Angleterre
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.0, 0.025), new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.7 })); cadre.position.set(1.25, 1.75, 0.03); g.add(cadre);
  const matT = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
  const tirage = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.84), matT), "tirage"); tirage.position.set(1.25, 1.77, 0.045); g.add(tirage);
  const env = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), new THREE.MeshStandardMaterial({ map: texEnveloppe(), roughness: 0.85 })); env.position.set(1.22, 0.98, 0.035); env.rotation.z = -0.06; g.add(env);

  it.noter([
    [-1.35, 2.2, 0.1, "Un rideau derrière : le décor de tous les studios de quartier"],
    [-0.5, 0.05, 0.75, "Le sol en damier dont il se souvient (Tate Etc., 2023)"],
    [-0.85, 0.5, 0.6, "Un cheval en plastique, pour faire poser les enfants"],
    [-0.25, 0.12, 0.85, "Une petite voiture de course en métal"],
    [0.12, 0.62, 0.45, "La tenue de cow-boy : le chapeau et le pistolet"],
    [0.25, 0.57, 0.38, "Le parfum de sa mère, pour que son père le sente en recevant la photo"],
    [1.3, 0.98, 0.05, "Le portrait part par la poste, vers son père en Angleterre"],
  ]);
  it.texte({ date: "Larache · années 60", titre: "Le studio de Larache", technique: ["Rideau, damier, accessoires", "Cliquez : flash"], paragraphes: [
    "Dans le centre de Larache, un studio photo : un sol en damier, un rideau, une petite voiture de course en métal, un cheval en plastique, une tenue de cow-boy avec pistolet et chapeau. Sa famille y fait faire des portraits pour son père, parti travailler en Angleterre.",
    "Sources : Tate Etc. n°59, 2023.",
    "« Ce n'est pas sa maman qui a pris la photo, c'est un vrai studio photo. Sa maman le préparait pour ça. Il dit souvent : \"Elle me mettait même du parfum\", comme si son papa, en recevant la photo, allait sentir le parfum. » — Jenny Fremont, directrice du studio",
    "« C'est surtout l'expérience qu'il en a retirée : la joie qu'il avait, parce qu'on l'habillait. Habiller les personnes qui viennent poser rend la séance beaucoup plus playful, et ça enlève un peu le côté stressant d'une séance photo. » — Jenny Fremont",
  ] }, 3.6, 1.7);

  // le flash part de là où on se tient (c'est le visiteur qui photographie)
  const eclair = new THREE.PointLight(0xf4f6ff, 0, 8, 1.4); eclair.position.set(0.2, 1.7, 2.2); g.add(eclair);

  // tirages en noir et blanc, préparés seulement quand on les demande (mémoire de l'iPad)
  const prets = [];
  const preparer = (i) => prets[i] ||= new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 512 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let k = 0; k < p.length; k += 4) { const l = Math.min(255, (p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11) * 1.08); p[k] = p[k + 1] = p[k + 2] = l; }
      x.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; ok({ t, r: c.width / c.height });
    };
    im.onerror = () => ok(null);
    im.src = `assets/oeuvres/${TIRAGES[i]}.jpg`;
  });

  let flash = 0, revele = 0, iT = -1, secoue = 0;
  it.saisir = () => {
    flash = 1; secoue = 1; iT = (iT + 1) % TIRAGES.length;
    sonFlash();
    const i = iT;
    preparer(i).then((P) => { if (!P || i !== iT) return; revele = 0; matT.map = P.t; matT.needsUpdate = true; preparer((i + 1) % TIRAGES.length); });
    return true;
  };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    flash = Math.max(0, flash - dt * 3.5);
    eclair.intensity = (flash > 0.7 ? 1 : flash * flash) * 60;
    // le cheval à roulettes se balance un peu quand on le fait poser
    secoue = Math.max(0, secoue - dt * 1.2); ch.rotation.z = Math.sin(t * 9) * 0.04 * secoue;
    // le tirage se révèle : du noir au gris laiteux, puis à l'image
    if (matT.map) { revele = Math.min(1, revele + dt * 0.35); const r = revele; matT.color.setRGB(0.2 + r * 0.7, 0.2 + r * 0.7, 0.2 + r * 0.7); }
  };
  return it;
}
