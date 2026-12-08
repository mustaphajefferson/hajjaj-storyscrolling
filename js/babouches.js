/* Le mur de babouches du souk : des dizaines de paires de toutes les couleurs accrochées au mur.
   Quand on s'est approché, elles s'agitent au passage de la souris ; un clic en fait sauter une qui tourne
   sur elle-même. Devant : deux petits socles tournants (chaussettes à pois, bob en wax). */
import * as THREE from "three";
import { BABOUCHES } from "./data.js";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js";
import { ajouterLampe } from "./lights.js";
import { motif } from "./cloth.js";

const COULEURS = [0xffd400, 0xd2232a, 0xe6007e, 0x49b33a, 0x1d3fbb, 0xf4f2ee, 0xff7a00, 0x8e5ba8, 0xe7c98a, 0x2c6fb7];
const COLS = 9, LIGNES = 5;

function geoBabouche() {
  // semelle en pointe (extrudée) + empeigne (demi-ellipsoïde sur l'avant)
  const s = new THREE.Shape();
  s.moveTo(0, 0.15); s.bezierCurveTo(0.045, 0.09, 0.05, -0.05, 0.04, -0.12); s.bezierCurveTo(0.03, -0.15, -0.03, -0.15, -0.04, -0.12); s.bezierCurveTo(-0.05, -0.05, -0.045, 0.09, 0, 0.15);
  const semelle = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  const dessus = new THREE.SphereGeometry(0.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  dessus.scale(0.95, 0.75, 1.9); dessus.rotateX(Math.PI / 2); dessus.translate(0, 0.05, 0.012);
  return { semelle, dessus };
}

export function creerBabouches(scene) {
  const B = BABOUCHES;
  const g = groupeMur(scene, B.cote, B.z);
  const it = { type: "babouches", ...B, groupe: g, survol: 0, k: 0, hauteurVue: 2.9, interactif: true, titre: "Babouches" };
  const { semelle, dessus } = geoBabouche();
  const N = COLS * LIGNES * 2;
  const imS = new THREE.InstancedMesh(semelle, new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.8 }), N);
  const imD = new THREE.InstancedMesh(dessus, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.05 }), N);
  imS.frustumCulled = imD.frustumCulled = false;
  const etats = [];
  const col = new THREE.Color();
  for (let l = 0; l < LIGNES; l++) for (let c = 0; c < COLS; c++) for (let p = 0; p < 2; p++) {
    const i = etats.length;
    const x = (c - (COLS - 1) / 2) * 0.27 + (p ? 0.055 : -0.055), y = 0.95 + l * 0.37 + (p ? 0.012 : 0);
    etats.push({ x, y, base: (p ? 0.06 : -0.06), saut: 0, rot: 0, agite: 0, ph: Math.random() * 6 });
    col.setHex(COULEURS[(c * 3 + l * 7) % COULEURS.length]); imD.setColorAt(i, col);
  }
  g.add(imS, imD);
  // le panneau (bois vert) derrière
  const panneau = new THREE.Mesh(new THREE.BoxGeometry(COLS * 0.27 + 0.2, LIGNES * 0.37 + 0.15, 0.03), new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.7 }));
  panneau.position.set(0, 0.95 + (LIGNES - 1) * 0.37 / 2, 0.015); g.add(panneau);

  // socles tournants
  const socle = (x, contenu) => {
    const s = new THREE.Group(); s.position.set(x, 0, 0.95); g.add(s);
    const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.75, 32), new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.5 })); colonne.position.y = 0.375; s.add(colonne);
    const tour = new THREE.Group(); tour.position.y = 0.75; s.add(tour); tour.add(contenu);
    contenu.traverse((o) => { if (o.isMesh) o.userData = { station: it, socle: tour }; });
    return { tour, v: 0.5, saut: 0, contenu };
  };
  // chaussettes à pois
  const texPois = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#e6007e"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#f4f2ee"; for (let y = 0; y < 256; y += 64) for (let i = (y / 64 % 2) * 32; i < 256; i += 64) { x.beginPath(); x.arc(i, y, 14, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); return t; })();
  const chaussettes = new THREE.Group();
  for (const dx of [-0.07, 0.07]) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(dx, 0.45, 0), new THREE.Vector3(dx, 0.12, 0), new THREE.Vector3(dx, 0.05, 0.05), new THREE.Vector3(dx, 0.045, 0.16)]), 24, 0.045, 14), new THREE.MeshStandardMaterial({ map: texPois, roughness: 0.9 }));
    chaussettes.add(tube);
  }
  // bob en wax
  const bob = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.2], [0.09, 0.195], [0.12, 0.16], [0.13, 0.08], [0.15, 0.04], [0.24, 0.0], [0.245, -0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 40), (() => { const t = motif("wax"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }); })());
  bob.position.y = 0.02;
  const socles = [socle(-0.75, chaussettes), socle(0.75, bob)];

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 1.55, 0); g.add(it.cible);
  it.cibles = [imD, imS];
  socles.forEach((s) => s.contenu.traverse((o) => o.isMesh && it.cibles.push(o)));
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, 4.6, 1.8), new THREE.Vector3(0, 1.4, 0), 1.05);
  texteMur(g, { date: "Souk", titre: "Babouches", technique: ["Passez la souris dessus,", "cliquez pour en faire sauter une"], paragraphes: ["Texte provisoire. Babouches, chaussettes à pois, bobs taillés dans le wax : la mode de Hajjaj vient des étals du souk, détournée, recousue, portée par ses stars."] }, COLS * 0.27 + 0.2, 1.6)
    .forEach((m) => (it.textes ||= []).push(m));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1);
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05), p = new THREE.Vector3();
  function dessiner(t) {
    etats.forEach((s, i) => {
      const bal = Math.sin(t * 9 + s.ph) * 0.35 * s.agite;
      e.set(-0.25 + s.saut * 0.4, s.rot, s.base + bal);       // légèrement penchées et écartées
      q.setFromEuler(e);
      v.set(s.x, s.y + Math.sin(s.saut * Math.PI) * 0.25, 0.03 + s.saut * 0.35);
      m4.compose(v, q, un); imS.setMatrixAt(i, m4); imD.setMatrixAt(i, m4);
    });
    imS.instanceMatrix.needsUpdate = imD.instanceMatrix.needsUpdate = true;
  }
  // la souris qui passe (seulement quand on s'est approché)
  it.survoler = (ray) => {
    g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv);
    if (!rl.intersectPlane(plan, p)) return;
    for (const s of etats) { const d = Math.hypot(s.x - p.x, (s.y - 0.08) - p.y); if (d < 0.16) s.agite = Math.min(1, s.agite + 0.5); }
  };
  it.saisir = (hit) => {
    if (hit.object === imD || hit.object === imS) { const s = etats[hit.instanceId]; if (s && s.saut === 0) s.sauter = 1; return true; }
    const tour = hit.object.userData.socle; if (tour) { const s = socles.find((o) => o.tour === tour); s.v = 9; s.saut = 1; return true; }
    return false;
  };
  it.glisser = () => {}; it.lacher = () => {};
  let dessinee = false;
  it.maj = (dt, t, camZ) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    if (Math.abs(camZ - B.z) > 26 && dessinee) return;
    for (const s of etats) {
      s.agite *= Math.exp(-dt * 1.8);
      if (s.sauter) { s.saut = Math.min(1, s.saut + dt * 1.1); s.rot = s.saut * Math.PI * 4; if (s.saut >= 1) { s.saut = 0; s.rot = 0; s.sauter = 0; } }
    }
    dessiner(t); dessinee = true;
    for (const s of socles) {
      s.v += (0.6 - s.v) * (1 - Math.exp(-dt * 1.2)); s.tour.rotation.y += s.v * dt;
      s.saut = Math.max(0, s.saut - dt * 2); s.tour.position.y = 0.75 + Math.sin(s.saut * Math.PI) * 0.15;
    }
  };
  return it;
}
