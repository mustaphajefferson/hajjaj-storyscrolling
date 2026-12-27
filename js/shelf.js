/* L'étagère d'épicerie : des pots rouges empilés sur des planches, avec une vraie physique (cannon-es).
   Quand on s'est approché : on attrape un pot et on le déplace ou on le lance ; un clic sec = on tape
   dedans. Tout s'écroule pour de vrai. La physique ne tourne que quand quelque chose bouge. */
import * as THREE from "three";
import * as CANNON from "cannon-es";
import { ETAGERE, COULOIR } from "./data.js?v=65";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js?v=65";
import { ajouterLampe } from "./lights.js?v=65";
import { pot, POT_H } from "./objets.js?v=65";
import * as sons from "./sons.js?v=65";
let dernierChoc = 0;

const SURFACE = -0.22;                                   // la surface de l'eau du bassin
const LARG = 2.5, PROF = 0.32, PLANCHES = [0.55, 1.3, 2.05], EP = 0.04;

export function creerEtagere(scene, loader) {
  const E = ETAGERE;
  const g = groupeMur(scene, E.cote, E.z);
  const it = { type: "etagere", ...E, groupe: g, survol: 0, k: 0, hauteurVue: 3.3, interactif: true, titre: "Épicerie", sous: "Pots Bechar El Kheir" };
  const { geo, mat, rayon } = pot(loader);

  // ---------- le meuble ----------
  const petrole = new THREE.MeshStandardMaterial({ color: 0x155e63, roughness: 0.6 });
  const montants = new THREE.MeshStandardMaterial({ color: 0x0e3f43, roughness: 0.6 });
  const meuble = new THREE.Group(); g.add(meuble);
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0), allowSleep: true });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.defaultContactMaterial.friction = 0.45; world.defaultContactMaterial.restitution = 0.15;
  world.solver.iterations = 8;
  const fixe = (w, h, d, x, y, z, m) => {
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), position: new CANNON.Vec3(x, y, z) }); world.addBody(b);
    if (m) { const v = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); v.position.set(x, y, z); meuble.add(v); }
  };
  for (const y of PLANCHES) fixe(LARG, EP, PROF, 0, y - EP / 2, PROF / 2 + 0.01, petrole);
  for (const x of [-LARG / 2 - 0.02, LARG / 2 + 0.02]) fixe(0.04, PLANCHES[2] + 0.5, PROF, x, (PLANCHES[2] + 0.5) / 2, PROF / 2 + 0.01, montants);
  // petit rebord à l'avant de chaque planche (comme dans les épiceries)
  for (const y of PLANCHES) fixe(LARG, 0.03, 0.012, 0, y + 0.012, PROF + 0.01, montants);
  // le trottoir, puis le bassin : fond, bords et bouts invisibles (les pots restent dedans et y flottent)
  const B0 = (COULOIR.largeur - COULOIR.eau) / 2, B1 = B0 + COULOIR.eau;
  fixe(12, 0.2, B0, 0, -0.1, B0 / 2);                    // le trottoir
  fixe(12, 0.2, COULOIR.eau, 0, -0.85, (B0 + B1) / 2);   // le fond du bassin
  fixe(12, 0.8, 0.1, 0, -0.4, B0 - 0.05);                // bord côté trottoir (sous le trottoir)
  fixe(12, 1.6, 0.1, 0, 0, B1 + 0.05);                   // bord d'en face
  for (const x of [-6, 6]) fixe(0.1, 2, B1, x, 0.2, B1 / 2);
  fixe(12, 6, 0.2, 0, 3, -0.1);                          // le mur

  // ---------- les pots ----------
  const places = [];
  const COLS = 8, pas = (LARG - 0.1) / COLS;
  for (const [i, y] of PLANCHES.entries()) {
    if (i < 2) for (let c = 0; c < COLS; c++) for (let s = 0; s < 2; s++) places.push([-LARG / 2 + 0.05 + pas * (c + 0.5), y + POT_H / 2 + s * POT_H + 0.002 + s * 0.001, PROF / 2 + 0.02]);
    else for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++) places.push([(c - (3 - r) / 2) * (rayon * 2 + 0.01), y + POT_H / 2 + r * (POT_H + 0.002), PROF / 2 + 0.02]);
  }
  const N = places.length;
  const im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; g.add(im);
  const forme = new CANNON.Cylinder(rayon, rayon, POT_H, 10);
  const corps = places.map(([x, y, z]) => {
    const b = new CANNON.Body({ mass: 0.45, shape: forme, position: new CANNON.Vec3(x, y, z), linearDamping: 0.05, angularDamping: 0.1, sleepSpeedLimit: 0.12, sleepTimeLimit: 0.5 });
    // les pots qui s'entrechoquent tintent (plus fort si le choc est fort)
    b.addEventListener("collide", (e) => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); const t = performance.now(); if (v > 0.5 && t - dernierChoc > 70) { dernierChoc = t; sons.canette(Math.min(1, v / 3)); } });
    b.quaternion.setFromEuler(0, (Math.random() - 0.5) * 0.5, 0);
    world.addBody(b); b.sleep(); return b;
  });
  const depart = places.map((p, i) => ({ p, q: corps[i].quaternion.clone() }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1);
  function dessiner() {
    corps.forEach((b, i) => { v.set(b.position.x, b.position.y, b.position.z); q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); m4.compose(v, q, un); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true;
  }
  dessiner();
  let bouge = false, derange = false;
  function remettre() {
    corps.forEach((b, i) => { b.position.set(...depart[i].p); b.quaternion.copy(depart[i].q); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); });
    dessiner(); derange = false;
  }

  // ---------- interaction ----------
  im.userData.station = it;
  it.cible = new THREE.Object3D(); it.cible.position.set(0, 1.55, 0); g.add(it.cible);
  it.cibles = [im, ...meuble.children];
  meuble.children.forEach((c) => (c.userData.station = it));
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, 5.2, 1.7), new THREE.Vector3(0, 1.9, 0), 0.8);
  texteMur(g, { date: "Bechar El Kheir", titre: "Épicerie", technique: ["Attrapez un pot, lancez-le,", "ou tapez dedans"], paragraphes: ["Boîtes de sardines, d'olives, de thé, capsules de Coca : des produits arabes qu'il aligne autour de ses portraits pour « les arabiser de manière cool ». — Hassan Hajjaj, AramcoWorld, 2020", "« C'est quelqu'un qui aime énormément manger. Manger, c'est très important, ça fait partie du travail aussi. Et avoir une bonne odeur de bouffe. » — Jenny Fremont, directrice du studio", "« On a toujours à manger, du café, du thé. » — Jenny Fremont, sur ses séances photo", "Répétés comme un zellige, ou comme les soupes Campbell de Warhol.", "Sources : dossier de presse."] }, LARG, 1.35)
    .forEach((m) => { m.position.y -= 0.35; (it.textes ||= []).push(m); });

  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(), cible = new THREE.Vector3(), t0 = new THREE.Vector3();
  let saisi = null, tSaisie = 0, distGlisse = 0, pointHit = new THREE.Vector3(), dirRay = new THREE.Vector3();
  const local = (ray) => { g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); };
  it.saisir = (hit, ray) => {
    if (hit.object !== im || hit.instanceId == null) return false;
    local(ray);
    saisi = corps[hit.instanceId]; corps.forEach((b) => { if (b.position.distanceTo(saisi.position) < 0.7) b.wakeUp(); }); bouge = true; derange = true; sons.canette(0.5);
    pointHit.copy(hit.point).applyMatrix4(inv); dirRay.copy(rl.direction);
    plan.set(new THREE.Vector3(0, 0, 1), -Math.max(saisi.position.z + 0.15, 0.4));   // on tire un peu vers soi
    cible.set(saisi.position.x, saisi.position.y, -plan.constant);
    tSaisie = performance.now(); distGlisse = 0;
    return true;
  };
  it.glisser = (ray) => {
    if (!saisi) return;
    local(ray);
    if (rl.intersectPlane(plan, t0)) { distGlisse += t0.distanceTo(cible); cible.copy(t0); cible.y = Math.max(cible.y, POT_H / 2); }
  };
  it.lacher = () => {
    if (!saisi) return;
    sons.mouvement(0.35, 0.7);
    if (distGlisse < 0.05 && performance.now() - tSaisie < 350) {
      // clic sec : on tape dedans, dans la direction du regard
      const f = new CANNON.Vec3(dirRay.x * 2.2, dirRay.y * 2.2 + 0.4, dirRay.z * 2.2);
      saisi.applyImpulse(f, new CANNON.Vec3(pointHit.x - saisi.position.x, pointHit.y - saisi.position.y, pointHit.z - saisi.position.z));
      // les voisins se réveillent
      corps.forEach((b) => b.wakeUp());
    }
    saisi = null;
  };

  let lent = 0;
  it.maj = (dt, t, camZ) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    const d = Math.abs(camZ - E.z);
    if (d > 40 && derange) { remettre(); return; }
    if (!bouge || d > 22) return;
    if (saisi) {
      saisi.velocity.set((cible.x - saisi.position.x) * 14, (cible.y - saisi.position.y) * 14, (cible.z - saisi.position.z) * 14);
      saisi.angularVelocity.scale(0.9, saisi.angularVelocity);
    }
    // le bassin : les pots qui y tombent flottent (poussée + traînée de l'eau), avec un plouf
    for (const b of corps) {
      if (b.position.z < B0 + 0.02) { b.userData = null; continue; }
      const prof = SURFACE - b.position.y + rayon * 0.4;
      if (prof > 0) {
        if (!b.userData) { b.userData = 1; const v = Math.abs(b.velocity.y); if (v > 0.4) { sons.tombeEau(Math.min(1, v / 3)); const w = new THREE.Vector3(b.position.x, SURFACE, b.position.z); g.localToWorld(w); window.__ronds?.(w.x, w.z, Math.min(1.6, 0.5 + v / 3)); } }
        b.applyForce(new CANNON.Vec3(0, b.mass * (9.82 + Math.min(prof, 0.2) * 60) - b.velocity.y * b.mass * 4, 0));
        b.velocity.x *= 0.96; b.velocity.z *= 0.96; b.angularVelocity.scale(0.95, b.angularVelocity);
      }
    }
    const t1 = performance.now();
    world.step(1 / 60, Math.min(dt, 1 / 30), 2);
    // garde-fous : un pot éjecté (NaN, tombé hors du meuble) ou une physique trop lente → on range tout
    if (corps.some((b) => !Number.isFinite(b.position.x) || b.position.y < -2)) { remettre(); return; }
    lent = performance.now() - t1 > 14 ? lent + 1 : 0;
    if (lent > 20) { lent = 0; corps.forEach((b) => { if (b !== saisi) b.sleep(); }); }
    dessiner();
    bouge = saisi || corps.some((b) => b.sleepState !== CANNON.BODY_SLEEP_STATES.SLEEPING);
  };
  it.remettre = remettre;
  return it;
}
