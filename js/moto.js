/* La mobylette des Kesh Angels, construite en code, sur un socle tournant.
   Clic = klaxon (le phare clignote, la moto rebondit) ; glisser = on la fait tourner à la main. */
import * as THREE from "three";
import { MOTO } from "./data.js";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js";
import { ajouterLampe } from "./lights.js";
import { audio, jouer, klaxon } from "./musique.js";

function toile(S, dessin) { const c = document.createElement("canvas"); c.width = c.height = S; dessin(c.getContext("2d"), S); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// monogramme « HH » façon faux luxe, fait main
const texSelle = () => toile(256, (ctx, S) => {
  ctx.fillStyle = "#5a3a22"; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "#e7c98a"; ctx.font = '700 40px "Bodoni Moda"'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + (y % 2) * 32 + 16, cy = y * 64 + 32; if ((x + y) % 2) ctx.fillText("HH", cx, cy); else { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.fillRect(-7, -7, 14, 14); ctx.restore(); } }
});
const texSocle = () => toile(512, (ctx, S) => {
  ctx.fillStyle = "#c0262d"; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "#f4f2ee";
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(S / 2, S / 2); ctx.arc(S / 2, S / 2, S / 2, a, a + Math.PI / 16); ctx.fill(); }
  ctx.fillStyle = "#ffd400"; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.12, 0, 7); ctx.fill();
});

function mobylette() {
  const m = new THREE.Group();
  const bleu = new THREE.MeshStandardMaterial({ color: 0x2c6fb7, roughness: 0.35, metalness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.18, metalness: 1 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 });
  const gris = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.5, metalness: 0.6 });
  const R = 0.27;
  const roue = (x) => {
    const r = new THREE.Group(); r.position.set(x, R, 0);
    r.add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.035, 0.035, 12, 40), noir));
    r.add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.07, 0.01, 8, 40), chrome));
    const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 16), chrome); moyeu.rotation.x = Math.PI / 2; r.add(moyeu);
    for (let k = 0; k < 18; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, R - 0.08, 4), chrome); const a = (k / 18) * Math.PI * 2; s.position.set(Math.cos(a) * (R - 0.08) / 2, Math.sin(a) * (R - 0.08) / 2, (k % 2 ? 0.02 : -0.02)); s.rotation.z = a - Math.PI / 2; r.add(s); }
    m.add(r); return r;
  };
  const avant = roue(0.58), arriere = roue(-0.55);
  // garde-boue
  for (const [x, a0] of [[0.58, 0.2], [-0.55, 0.5]]) { const gb = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.035, 6, 24, Math.PI * 0.75), bleu); gb.position.set(x, R, 0); gb.rotation.z = a0; gb.scale.z = 1.6; m.add(gb); }
  // la grande poutre courbe du cadre
  const poutre = new THREE.CatmullRomCurve3([new THREE.Vector3(0.43, 0.88, 0), new THREE.Vector3(0.3, 0.55, 0), new THREE.Vector3(0.05, 0.33, 0), new THREE.Vector3(-0.2, 0.42, 0), new THREE.Vector3(-0.3, 0.72, 0)]);
  m.add(new THREE.Mesh(new THREE.TubeGeometry(poutre, 40, 0.05, 12), bleu));
  // réservoir sous la selle, moteur, cylindre à ailettes
  const reservoir = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.14), bleu); reservoir.position.set(-0.32, 0.66, 0); reservoir.rotation.z = 0.15; m.add(reservoir);
  const moteur = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), gris); moteur.position.set(0.02, 0.27, 0); m.add(moteur);
  for (let k = 0; k < 5; k++) { const ail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 16), gris); ail.position.set(0.13, 0.32 + k * 0.025, 0); ail.rotation.z = -0.6; m.add(ail); }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.55, 12), chrome); pot.rotation.z = Math.PI / 2 - 0.12; pot.position.set(-0.35, 0.2, 0.1); m.add(pot);
  // bras arrière, porte-bagage
  for (const z of [-0.06, 0.06]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8), bleu); b.position.set(-0.42, 0.52, z); b.rotation.z = 0.95; m.add(b); }
  const porte = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.16), chrome); porte.position.set(-0.62, 0.68, 0); m.add(porte);
  // selle au monogramme
  const selle = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 6, 14), new THREE.MeshStandardMaterial({ map: texSelle(), roughness: 0.55 }));
  selle.rotation.z = Math.PI / 2; selle.scale.set(0.75, 1, 1.15); selle.position.set(-0.3, 0.8, 0); m.add(selle);
  // fourche, guidon, phare, rétro
  for (const z of [-0.05, 0.05]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8), chrome); f.position.set(0.5, 0.6, z); f.rotation.z = 0.2; m.add(f); }
  const guidon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.36, 1.02, -0.3), new THREE.Vector3(0.43, 0.98, -0.12), new THREE.Vector3(0.45, 0.96, 0), new THREE.Vector3(0.43, 0.98, 0.12), new THREE.Vector3(0.36, 1.02, 0.3)]), 20, 0.014, 8), chrome);
  m.add(guidon);
  for (const z of [-0.3, 0.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10), noir); p.rotation.x = Math.PI / 2; p.position.set(0.35, 1.02, z * 1.05); m.add(p); }
  const phareC = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.1, 20), bleu); phareC.rotation.z = Math.PI / 2; phareC.position.set(0.53, 0.9, 0); m.add(phareC);
  const phareV = new THREE.Mesh(new THREE.CircleGeometry(0.065, 20), new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe6a8, emissiveIntensity: 0.4, toneMapped: false }));
  phareV.rotation.y = Math.PI / 2; phareV.position.set(0.585, 0.9, 0); m.add(phareV);
  const retro = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), chrome); retro.position.set(0.33, 1.22, -0.28); retro.rotation.y = Math.PI / 2; m.add(retro);
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), chrome); tige.position.set(0.34, 1.12, -0.29); m.add(tige);
  // pédales
  for (const z of [-0.12, 0.12]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.05), noir); p.position.set(0.02 + (z > 0 ? 0.08 : -0.08), 0.16 + (z > 0 ? -0.04 : 0.06), z); m.add(p); }
  m.position.x = 0.0; m.userData = { phareV, avant, arriere };
  return m;
}

export function creerMoto(scene) {
  const M = MOTO;
  const g = groupeMur(scene, M.cote, M.z);
  const it = { type: "moto", ...M, groupe: g, survol: 0, k: 0, hauteurVue: 2.3, interactif: true, titre: "Kesh Angels", sous: "Motobécane · Marrakech" };
  const socle = new THREE.Group(); socle.position.set(0, 0, 1.15); g.add(socle);
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 64), [new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.5 }), new THREE.MeshStandardMaterial({ map: texSocle(), roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0x222222 })]);
  disque.position.y = 0.08; socle.add(disque);
  const plateau = new THREE.Group(); plateau.position.y = 0.16; socle.add(plateau);
  const moto = mobylette(); moto.scale.setScalar(1.15); plateau.add(moto);
  const cibles = [];
  moto.traverse((o) => { if (o.isMesh) { o.userData.station = it; cibles.push(o); } });
  disque.userData.station = it; cibles.push(disque);

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 0.9, 1.15); g.add(it.cible);
  it.cibles = cibles;
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, 4.6, 2.6), new THREE.Vector3(0, 0.6, 1.15), 1.05);
  texteMur(g, { date: "2010/1431", titre: "Kesh Angels", technique: ["Motobécane, djellabas, babouches", "Cliquez : klaxon", "Glissez : faites-la tourner"], paragraphes: ["Texte provisoire. À Marrakech, les femmes à mobylette des Kesh Angels posent en djellaba taillée dans des écharpes de foot, voiles à logos et chaussettes à pois."] }, 2.4, 2.1)
    .forEach((m) => (it.textes ||= []).push(m));

  let angle = 0.5, vitesse = 0.25, saisi = false, xPrec = 0, bouge = 0, t0 = 0, rebond = 0, flash = 0;
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.15), p = new THREE.Vector3();
  const xLocal = (ray) => { g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); return rl.intersectPlane(plan, p) ? p.x : null; };
  it.saisir = (hit, ray) => { const x = xLocal(ray); if (x === null) return false; saisi = true; xPrec = x; bouge = 0; t0 = performance.now(); audio(); return true; };
  it.glisser = (ray) => { const x = xLocal(ray); if (x === null || !saisi) return; const d = x - xPrec; xPrec = x; bouge += Math.abs(d); angle += d * 2.2; vitesse = d * 2.2 * 60; };
  it.lacher = () => {
    if (saisi && bouge < 0.03 && performance.now() - t0 < 400) { jouer(klaxon(audio().sampleRate), 0.7); rebond = 1; flash = 1; }
    saisi = false;
  };
  it.maj = (dt, t, camZ) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    if (Math.abs(camZ - M.z) > 25) return;
    if (!saisi) { vitesse += (0.25 - vitesse) * (1 - Math.exp(-dt * 1.5)); angle += vitesse * dt; }
    plateau.rotation.y = angle;
    rebond *= Math.exp(-dt * 3); flash *= Math.exp(-dt * 4);
    moto.position.y = Math.abs(Math.sin(t * 18)) * 0.04 * rebond;
    moto.rotation.z = Math.sin(t * 14) * 0.03 * rebond;
    moto.userData.phareV.material.emissiveIntensity = 0.4 + (Math.sin(t * 40) > 0 ? 3 : 0.5) * flash;
  };
  return it;
}
