/* Le guembri (luth-basse gnawa) et deux paires de qraqeb accrochés au mur, à jouer.
   Glissez sur les cordes (ou cliquez) : chacune sonne, vibre. Cliquez les qraqeb : clac, et ils se balancent. */
import * as THREE from "three";
import { GUEMBRI } from "./data.js";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js";
import { ajouterLampe } from "./lights.js";
import { audio, jouer, corde, qraqeb } from "./musique.js";

const NOTES = [38, 45, 50];        // ré grave, la, ré : l'accord typique

function texPeau() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512; const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 300, 20, 128, 300, 300); g.addColorStop(0, "#e8d6ae"); g.addColorStop(1, "#b99862");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(90,60,30,${Math.random() * 0.12})`; ctx.fillRect(Math.random() * 256, Math.random() * 512, 2 + Math.random() * 6, 1 + Math.random() * 2); }
  ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.strokeRect(10, 10, 236, 492);   // couture
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function paireQraqeb(metal) {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(-0.06, 0, 0.05, Math.PI * 0.3, Math.PI * 1.7, false); s.absarc(0.06, 0, 0.05, Math.PI * 1.3, Math.PI * 0.7 + Math.PI * 2, false);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
  const a = new THREE.Mesh(geo, metal), b = new THREE.Mesh(geo, metal); b.position.z = 0.03; b.rotation.z = 0.08;
  g.add(a, b);
  const lien = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 6, 12), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); lien.position.set(0, 0.06, 0.015); g.add(lien);
  return g;
}

export function creerGuembri(scene) {
  const G = GUEMBRI;
  const g = groupeMur(scene, G.cote, G.z);
  const it = { type: "guembri", ...G, groupe: g, survol: 0, k: 0, hauteurVue: 2.4, interactif: true, titre: "Guembri" };
  const bois = new THREE.MeshStandardMaterial({ color: 0x5b3418, roughness: 0.55 });
  const instr = new THREE.Group(); instr.position.set(-0.35, 0.95, 0.12); instr.rotation.z = -0.08; instr.scale.setScalar(1.35); g.add(instr);
  // caisse (creusée dans un tronc) + peau de dromadaire cousue
  const caisse = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 16), bois); caisse.scale.set(1, 1, 0.55); caisse.position.y = 0.3; instr.add(caisse);
  const peau = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.62), new THREE.MeshStandardMaterial({ map: texPeau(), roughness: 0.8 })); peau.position.set(0, 0.3, 0.08); instr.add(peau);
  // manche rond qui traverse la peau
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.25, 14), bois); manche.position.y = 1.05; instr.add(manche);
  // sersera : la plaque de métal à anneaux au bout du manche (elle grésille)
  const metal = new THREE.MeshStandardMaterial({ color: 0x8d8d8d, metalness: 1, roughness: 0.35 });
  const sersera = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.004), metal); sersera.position.set(0, 1.62, 0.03); instr.add(sersera);
  for (let k = 0; k < 6; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 6, 12), metal); a.position.set(-0.035 + (k % 3) * 0.035, 1.56 + Math.floor(k / 3) * 0.1, 0.036); instr.add(a); }
  // cordes en boyau, nouées au manche par des anneaux de cuir
  const cordes = NOTES.map((note, i) => {
    const x = (i - 1) * 0.035, bas = 0.07, haut = 0.95 + i * 0.1, L = haut - bas;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0035 - i * 0.0007, 0.0035 - i * 0.0007, L, 6), new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 0.6 }));
    m.position.set(x, bas + L / 2, 0.095); instr.add(m);
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), new THREE.MeshStandardMaterial({ color: 0x3a2516 })); anneau.rotation.x = Math.PI / 2; anneau.position.set(0, haut, 0); instr.add(anneau);
    // zone de jeu (invisible, plus large que la corde)
    const zone = new THREE.Mesh(new THREE.BoxGeometry(0.03, L, 0.04), new THREE.MeshBasicMaterial({ visible: false })); zone.position.copy(m.position); instr.add(zone);
    zone.userData = { station: it, corde: i };
    return { m, zone, note, amp: 0, x };
  });
  const chevalet = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.03), bois); chevalet.position.set(0, 0.07, 0.09); instr.add(chevalet);

  // deux paires de qraqeb sur des crochets
  const qq = [0, 1].map((i) => {
    const pivot = new THREE.Group(); pivot.position.set(0.55 + i * 0.42, 2.3 - i * 0.25, 0.06); g.add(pivot);
    const crochet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), metal); crochet.rotation.x = Math.PI / 2; crochet.position.z = -0.03; pivot.add(crochet);
    const p = paireQraqeb(new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 0.8, roughness: 0.3 })); p.position.y = -0.2; p.scale.setScalar(2); pivot.add(p);
    p.traverse((o) => { if (o.isMesh) o.userData = { station: it, qraqeb: i }; });
    return { pivot, p, ang: 0, v: 0 };
  });

  it.cible = new THREE.Object3D(); it.cible.position.set(0.1, 1.85, 0); g.add(it.cible);
  it.cibles = [...cordes.map((c) => c.zone), caisse, peau];
  qq.forEach((q) => q.p.traverse((o) => o.isMesh && it.cibles.push(o)));
  caisse.userData.station = it; peau.userData.station = it;
  it.lampe = ajouterLampe(g, new THREE.Vector3(0.1, 4.3, 1.6), new THREE.Vector3(0.1, 1.7, 0), 1);
  texteMur(g, { date: "Gnawa", titre: "Guembri & qraqeb", technique: ["Glissez sur les cordes", "Cliquez les qraqeb"], paragraphes: ["Texte provisoire. Venue d'Afrique de l'Ouest avec l'esclavage, la musique gnawa (guembri, qraqeb, chants de transe) traverse les portraits de Hajjaj : Mehdi Nassouli, Ba Bohot, Khadija Ouarzazia…"] }, 1.6, 1.85)
    .forEach((m) => (it.textes ||= []).push(m));

  const sons = {};
  const pincer = (i, force = 1) => {
    const ctx = audio(), c = cordes[i];
    sons[i] ||= corde(ctx.sampleRate, c.note, 2.2, 1);
    jouer(sons[i], 0.8 * force, -0.2); c.amp = 1;
  };
  const claquer = (i) => { const ctx = audio(); sons["q" + i] ||= qraqeb(ctx.sampleRate); jouer(sons["q" + i], 0.6, 0.3); qq[i].v += 3; setTimeout(() => jouer(sons["q" + i], 0.35, 0.3), 120); };

  // glisser sur les cordes : chaque corde traversée sonne
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.095), p = new THREE.Vector3();
  let xPrec = null, actif = false;
  const xInstr = (ray) => { instr.updateMatrixWorld(); inv.copy(instr.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); return rl.intersectPlane(plan, p) ? p.x : null; };
  it.saisir = (hit, ray) => {
    const d = hit.object.userData;
    if (d.qraqeb !== undefined) { claquer(d.qraqeb); return true; }
    actif = true; xPrec = xInstr(ray);
    if (d.corde !== undefined) pincer(d.corde);
    return true;
  };
  it.glisser = (ray) => {
    if (!actif) return;
    const x = xInstr(ray); if (x === null || xPrec === null) { xPrec = x; return; }
    for (let i = 0; i < cordes.length; i++) { const cx = cordes[i].x; if ((xPrec - cx) * (x - cx) < 0 && p.y > 0.07 && p.y < 1.2) pincer(i, 0.8); }
    xPrec = x;
  };
  it.lacher = () => { actif = false; xPrec = null; };
  it.maj = (dt, t) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    for (const c of cordes) { c.amp *= Math.exp(-dt * 2.5); c.m.position.z = 0.095 + Math.sin(t * 90 + c.note) * 0.004 * c.amp; c.m.scale.x = 1 + c.amp * 1.5; }
    for (const q of qq) { q.v += -q.ang * 40 * dt; q.v *= Math.exp(-dt * 1.2); q.ang += q.v * dt; q.pivot.rotation.z = q.ang * 0.3; q.p.children[1].rotation.z = 0.08 + Math.max(0, Math.sin(t * 30)) * Math.min(0.2, Math.abs(q.v) * 0.05); }
  };
  return it;
}
