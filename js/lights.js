/* Lumières des stations : chaque œuvre / tissu / installation déclare une « lampe » (position + cible).
   Seules quelques vraies lumières (spots) existent : elles sont réassignées aux lampes les plus proches
   de la caméra. Coût constant, quel que soit le nombre de stations. Chaque lampe s'allume quand la
   caméra approche et s'éteint derrière elle. */
import * as THREE from "three";
import { LEGER } from "./qualite.js?v=65";

const NB = LEGER ? 6 : 8;        // tablette : 6 halos (les plus lointains étaient déjà presque éteints)
const lampes = [];
const spots = [];

export function initLumieres(scene) {
  for (let i = 0; i < NB; i++) {
    // halo rond qui part de haut : cône assez fermé, bord très doux
    const s = new THREE.SpotLight(0xffe4bc, 0, 12, 0.46, 0.85, 1.2);
    scene.add(s); scene.add(s.target);
    spots.push(s);
  }
}

// groupe : Object3D de la station ; pos / cible : en coordonnées locales du groupe ; force : multiplicateur
export function ajouterLampe(groupe, pos, cible, force = 1, angle = 0.46) {
  const l = { groupe, pos, cible, force, angle, z: 0, lumiere: 0, bonus: 0, wp: new THREE.Vector3(), wc: new THREE.Vector3() };
  lampes.push(l);
  return l;
}

export function majLumieres(camZ, dt) {
  for (const l of lampes) {
    l.wp.copy(l.pos); l.groupe.localToWorld(l.wp);
    l.wc.copy(l.cible); l.groupe.localToWorld(l.wc);
    const d = l.wc.z - camZ;                                  // > 0 : derrière nous
    const cible = d > 5 ? 0 : THREE.MathUtils.clamp(1 - (-d - 4) / 15, 0, 1);
    l.lumiere += (cible - l.lumiere) * (1 - Math.exp(-dt * 2));
  }
  // les lampes les plus proches ; une lampe garde son spot tant qu'elle reste choisie, et un spot
  // réassigné repart de zéro et monte en douceur (plus d'objets qui « s'allument d'un coup »)
  const proches = new Set(lampes.slice().sort((a, b) => Math.abs(a.wc.z - camZ + 4) - Math.abs(b.wc.z - camZ + 4)).slice(0, NB));
  for (const s of spots) if (s.userData.l && !proches.has(s.userData.l)) s.userData.l = null;
  for (const l of proches) {
    if (spots.some((s) => s.userData.l === l)) continue;
    const libre = spots.find((s) => !s.userData.l); if (libre) { libre.userData.l = l; libre.userData.f = 0; }
  }
  for (const s of spots) {
    const l = s.userData.l;
    if (!l) { s.intensity = 0; continue; }
    s.userData.f = Math.min(1, (s.userData.f || 0) + dt * 0.8);
    s.position.copy(l.wp); s.target.position.copy(l.wc); s.angle = l.angle;
    s.intensity = 52 * l.force * l.lumiere * (1 + l.bonus * 0.25) * s.userData.f * s.userData.f;
  }
}
