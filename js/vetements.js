/* Partie III : le portant de vêtements de Hajjaj (vestes en wax, costume à pois, djellaba à logos).
   Partie V : les djellabas et les voiles des Kesh Angels qui sèchent sur un fil.
   Vêtements = plans peints découpés (pas de 3D lisse) qui se balancent. Survol = courant d'air ;
   clic = le vêtement glisse sur la barre (portant) ou s'envole un peu (fil). */
import * as THREE from "three";
import { PORTANT, DJELLABAS } from "./data.js";
import { station, toile, usure, souffle } from "./peint.js";
import { motif } from "./cloth.js";

// ---------- remplissages ----------
function remplissage(c, W, H, nom) {
  if (["wax", "kente", "natte"].includes(nom)) { const t = motif(nom); const p = c.createPattern(t.image, "repeat"); c.save(); c.scale(0.5, 0.5); c.fillStyle = p; c.fillRect(0, 0, W * 2, H * 2); c.restore(); return; }
  const [fond, enc] = { pois: ["#ffd400", "#151515"], poisv: ["#8e5ba8", "#f4f2ee"], wydad: ["#f4f2ee", "#c0262d"], logo: ["#6b4426", "#e9c88d"], rose: ["#e6007e", "#ffd400"], bleu: ["#1d3fbb", "#f4f2ee"] }[nom] || ["#ccc", "#333"];
  c.fillStyle = fond; c.fillRect(0, 0, W, H); c.fillStyle = enc;
  if (nom === "pois" || nom === "poisv") for (let y = 0; y < H; y += 54) for (let x = (y / 54) % 2 ? 27 : 0; x < W; x += 54) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
  else if (nom === "wydad") for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 30, H);
  else if (nom === "logo" || nom === "bleu") { c.textAlign = "center"; c.font = '400 34px "Alfa Slab One"'; for (let y = 30; y < H; y += 70) for (let x = (y / 70) % 2 ? 0 : 50; x < W + 50; x += 100) c.fillText("HH", x, y); }
  else if (nom === "rose") { c.textAlign = "center"; c.font = '400 60px "Rakkas"'; for (let y = 60; y < H; y += 110) for (let x = (y / 110) % 2 ? 0 : 90; x < W + 90; x += 180) c.fillText("نجمة", x, y); }
}
function forme(c, W, H, type) {
  c.beginPath();
  if (type === "veste") {
    c.moveTo(W * 0.38, H * 0.06); c.lineTo(W * 0.2, H * 0.1); c.lineTo(W * 0.04, H * 0.62); c.lineTo(W * 0.16, H * 0.64); c.lineTo(W * 0.24, H * 0.36);
    c.lineTo(W * 0.24, H * 0.8); c.lineTo(W * 0.76, H * 0.8); c.lineTo(W * 0.76, H * 0.36); c.lineTo(W * 0.84, H * 0.64); c.lineTo(W * 0.96, H * 0.62); c.lineTo(W * 0.8, H * 0.1); c.lineTo(W * 0.62, H * 0.06); c.lineTo(W * 0.5, H * 0.22);
  } else if (type === "djellaba") {
    c.moveTo(W * 0.5, H * 0.0); c.lineTo(W * 0.4, H * 0.07); c.lineTo(W * 0.16, H * 0.12); c.lineTo(W * 0.02, H * 0.42); c.lineTo(W * 0.2, H * 0.46); c.lineTo(W * 0.26, H * 0.3);
    c.lineTo(W * 0.2, H * 0.99); c.lineTo(W * 0.8, H * 0.99); c.lineTo(W * 0.74, H * 0.3); c.lineTo(W * 0.8, H * 0.46); c.lineTo(W * 0.98, H * 0.42); c.lineTo(W * 0.84, H * 0.12); c.lineTo(W * 0.6, H * 0.07);
  } else if (type === "voile") {
    c.moveTo(W * 0.1, H * 0.02); c.lineTo(W * 0.9, H * 0.02); c.lineTo(W * 0.86, H * 0.7); c.lineTo(W * 0.5, H * 0.98); c.lineTo(W * 0.14, H * 0.7);
  } else { // robe
    c.moveTo(W * 0.36, H * 0.04); c.lineTo(W * 0.28, H * 0.3); c.lineTo(W * 0.1, H * 0.98); c.lineTo(W * 0.9, H * 0.98); c.lineTo(W * 0.72, H * 0.3); c.lineTo(W * 0.64, H * 0.04); c.lineTo(W * 0.5, H * 0.12);
  }
  c.closePath();
}
export function texVetement(type, nom) {
  return toile(512, 768, (c, W, H) => {
    c.save(); forme(c, W, H, type); c.clip();
    remplissage(c, W, H, nom);
    // plis : bandes d'ombre verticales, bords plus sombres
    for (let i = 0; i < 9; i++) { const x = Math.random() * W, l = 10 + Math.random() * 40; const g = c.createLinearGradient(x - l, 0, x + l, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, `rgba(0,0,0,${0.1 + Math.random() * 0.15})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - l, 0, l * 2, H); }
    const v = c.createRadialGradient(W / 2, H * 0.4, W * 0.2, W / 2, H * 0.4, W * 0.75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.35)"); c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (type === "veste") { c.strokeStyle = "rgba(0,0,0,.4)"; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.5, H * 0.22); c.lineTo(W * 0.5, H * 0.8); c.stroke(); for (let y = 0.34; y < 0.78; y += 0.12) { c.fillStyle = "#d9c08a"; c.beginPath(); c.arc(W * 0.53, H * y, 7, 0, 7); c.fill(); } }
    usure(c, W, H, 40, 0.1);
    c.restore();
  });
}
const metal = new THREE.MeshStandardMaterial({ color: 0x9a9da3, metalness: 1, roughness: 0.35 });
function vetement(type, nom, w, h) {
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, -h / 2, 0);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texVetement(type, nom), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
}

export function creerPortant(scene) {
  const S = PORTANT;
  const { g, it } = station(scene, S, { type: "portant", titre: "Le portant", sous: "Ses vêtements · cliquez pour les faire glisser", hauteurVue: 2.4, cible: [0, 1.25, 0.6], force: 0.6 });
  const YB = 1.85, ZB = 0.6, L = 2.3;
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, L, 10), metal); barre.rotation.z = Math.PI / 2; barre.position.set(0, YB, ZB); g.add(barre);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, YB, 8), metal); m.position.set(s * L / 2, YB / 2, ZB); g.add(m);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.5), metal); p.position.set(s * L / 2, 0.02, ZB); g.add(p);
  }
  const habits = [["veste", "wax"], ["veste", "pois"], ["djellaba", "logo"], ["robe", "kente"], ["veste", "rose"], ["djellaba", "natte"], ["veste", "bleu"]];
  const vs = habits.map(([type, nom], i) => {
    const h = type === "djellaba" || type === "robe" ? 1.4 : 0.95, w = h * 0.66;
    const piv = new THREE.Group(); piv.position.set(-L / 2 + 0.25 + i * ((L - 0.5) / (habits.length - 1)), YB - 0.06, ZB); g.add(piv);
    const cintre = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 4, 12, Math.PI * 1.4), metal); cintre.position.y = 0.04; cintre.rotation.z = -0.3; piv.add(cintre);
    const m = it.ajoute(vetement(type, nom, w, h), "habit"); m.rotation.y = (i % 2 ? 0.28 : -0.22) + (i % 3) * 0.08; m.position.z = (i % 2) * 0.04; piv.add(m);
    const V = { piv, m, x: piv.position.x, vx: 0, a: 0, va: 0, ph: i * 1.7 }; m.userData.habit = V; return V;
  });
  it.texte({ date: "Mode", titre: "Le portant", technique: ["Vestes, djellabas, robes", "Cousus par Hajjaj"], paragraphes: ["Texte provisoire. Avant la photo, Hajjaj fait les habits : wax, pois, logos détournés. Le vêtement fait la star."] }, L, 1.8);
  it.saisir = (hit) => { const V = hit.object.userData.habit; if (V) { V.vx += 1.6 * (V.x < 0 ? 1 : -1); V.va += 3; souffle(0.3, { freq: 900, q: 0.4, gain: 0.08 }); souffle(0.1, { freq: 5000, q: 4, gain: 0.04 }); } return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    const min = -L / 2 + 0.12, max = L / 2 - 0.12;
    vs.forEach((V, i) => {
      V.x += V.vx * dt; V.vx *= Math.exp(-dt * 2.5);
      // les cintres se poussent entre eux
      const prev = vs[i - 1], next = vs[i + 1];
      if (prev && V.x < prev.x + 0.12) { const d = prev.x + 0.12 - V.x; V.x += d / 2; prev.x -= d / 2; const m = (V.vx + prev.vx) / 2; V.vx = prev.vx = m; }
      if (next && V.x > next.x - 0.12) { const d = V.x - next.x + 0.12; V.x -= d / 2; next.x += d / 2; }
      if (V.x < min) { V.x = min; V.vx = Math.abs(V.vx) * 0.3; } if (V.x > max) { V.x = max; V.vx = -Math.abs(V.vx) * 0.3; }
      V.va += (-V.a * 18 - V.vx * 4) * dt; V.va *= Math.exp(-dt * 1.5); V.a += V.va * dt;
      V.piv.position.x = V.x;
      V.piv.rotation.z = V.a * 0.25; V.piv.rotation.x = Math.sin(t * 1.1 + V.ph) * 0.02 * (1 + it.survol * 3);
    });
  };
  return it;
}

export function creerDjellabas(scene) {
  const S = DJELLABAS;
  const { g, it } = station(scene, S, { type: "djellabas", titre: "Djellabas et voiles", sous: "Kesh Angels · survolez", hauteurVue: 3.0, cible: [0, 2.0, 0.5], lampe: [[0, 4.6, 2.2], [0, 2.4, 0.4]], force: 0.7 });
  const Y = 3.1, Z = 0.45, L = 3.4;
  const corde = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-L / 2, Y, Z), new THREE.Vector3(0, Y - 0.12, Z), new THREE.Vector3(L / 2, Y, Z)]), 20, 0.006, 4), new THREE.MeshStandardMaterial({ color: 0xe8ddc6, roughness: 0.9 }));
  g.add(corde);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), metal); p.rotation.x = Math.PI / 2; p.position.set(s * L / 2, Y, Z / 2); g.add(p); }
  const habits = [["djellaba", "wydad", 1.75], ["voile", "logo", 0.8], ["djellaba", "poisv", 1.65], ["voile", "rose", 0.75], ["djellaba", "logo", 1.7], ["voile", "wydad", 0.8]];
  const xs = [-1.3, -0.68, -0.15, 0.4, 0.92, 1.42];
  const vs = habits.map(([type, nom, h], i) => {
    const w = type === "voile" ? h * 0.75 : h * 0.6, x = xs[i];
    const yc = Y - 0.12 * (1 - (x / (L / 2)) ** 2);
    const piv = new THREE.Group(); piv.position.set(x, yc, Z); g.add(piv);
    const pince = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: [0xe6007e, 0xffd400, 0x49b33a][i % 3], roughness: 0.5 })); pince.position.y = 0.01; piv.add(pince);
    const m = it.ajoute(vetement(type, nom, w, h), "habit"); piv.add(m);
    const V = { piv, a: 0, va: 0, ph: i * 1.3 }; m.userData.habit = V; return V;
  });
  it.texte({ date: "Kesh Angels", titre: "Djellabas", technique: ["Écharpes du Wydad, logos, pois", "Survolez : courant d'air"], paragraphes: ["Texte provisoire. Pour les Kesh Angels, les motardes de Marrakech, Hajjaj taille des djellabas dans des écharpes de foot et des tissus à logos. Voiles à pois, chaussettes assorties."] }, L, 2.0);
  it.saisir = (hit) => { const V = hit.object.userData.habit; if (V) { V.va += 5; souffle(0.5, { freq: 600, q: 0.3, gain: 0.12 }); } return true; };
  let rafale = 0;
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    rafale += ((it.survol > 0.4 ? 1 : 0) - rafale) * (1 - Math.exp(-dt * 2));
    for (const V of vs) {
      const vent = (Math.sin(t * 0.9 + V.ph) * 0.5 + Math.sin(t * 2.3 + V.ph * 2) * 0.2) * (0.25 + rafale * 1.2);
      V.va += (-V.a * 10 + vent * 6) * dt; V.va *= Math.exp(-dt * 1.2); V.a += V.va * dt;
      V.piv.rotation.x = -Math.abs(V.a) * 0.5 - rafale * 0.15; V.piv.rotation.y = V.a * 0.3; V.piv.rotation.z = V.a * 0.06;
    }
  };
  return it;
}
