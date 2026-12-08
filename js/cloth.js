/* Tissus tendus sur châssis : vraie simulation de tissu (Verlet + contraintes), bords cloués au cadre.
   Quand on s'est approché (clic), on attrape le tissu à la souris et on tire dessus : il se déforme,
   fait des plis, puis se retend quand on lâche. Simulé seulement quand on est à côté. */
import * as THREE from "three";
import { TISSUS } from "./data.js";
import { groupeMur, lampeTableau, ombreContact } from "./paintings.js";
import { ajouterLampe } from "./lights.js";

const NX = 26, NY = 34, LARG = 1.9, HAUTT = 2.5, CY = 2.15, Z0 = 0.07;

// ---------- motifs ----------
function toile(dessin) { const c = document.createElement("canvas"); c.width = c.height = 1024; dessin(c.getContext("2d"), 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function motif(nom) {
  if (nom === "rouge") {
    // le motif rouge de goat, posé sur son fond rouge
    const c = document.createElement("canvas"); c.width = c.height = 1024; const ctx = c.getContext("2d");
    ctx.fillStyle = "#d33544"; ctx.fillRect(0, 0, 1024, 1024);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const img = new Image(); img.onload = () => { ctx.drawImage(img, 0, 0, 1024, 1024); t.needsUpdate = true; }; img.src = "assets/compo/motif-rouge.svg";
    return t;
  }
  if (nom === "wax") return toile((ctx, S) => {
    ctx.fillStyle = "#f07c1b"; ctx.fillRect(0, 0, S, S);
    const cols = ["#1d3fbb", "#ffd400", "#151515", "#f4f2ee"];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 256 + (y % 2) * 128 + 128, cy = y * 256 + 128;
      for (let r = 118, i = 0; r > 10; r -= 18, i++) { ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.arc(cx % S, cy, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#151515";
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; ctx.beginPath(); ctx.arc((cx + Math.cos(a) * 140) % S, cy + Math.sin(a) * 140, 9, 0, 7); ctx.fill(); }
    }
  });
  if (nom === "natte") return toile((ctx, S) => {
    const bandes = ["#e6007e", "#49b33a", "#f4f2ee", "#ffd400", "#e6007e", "#1d3fbb", "#f4f2ee", "#49b33a"];
    const bh = S / 16;
    for (let i = 0; i < 16; i++) { ctx.fillStyle = bandes[i % bandes.length]; ctx.fillRect(0, i * bh, S, bh); }
    // losanges au milieu
    ctx.fillStyle = "#151515";
    for (let x = 0; x < S; x += 128) { ctx.beginPath(); ctx.moveTo(x + 64, 6 * bh); ctx.lineTo(x + 112, 8 * bh); ctx.lineTo(x + 64, 10 * bh); ctx.lineTo(x + 16, 8 * bh); ctx.fill(); }
    // trame tissée
    for (let x = 0; x < S; x += 6) { ctx.fillStyle = `rgba(0,0,0,${x % 12 ? 0.12 : 0.04})`; ctx.fillRect(x, 0, 3, S); }
  });
  return toile((ctx, S) => {      // kente
    const c = ["#ff7a00", "#151515", "#ffd400", "#1e8c45", "#c0262d"];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const b = (x + y) % 2;
      for (let k = 0; k < 8; k++) { ctx.fillStyle = c[(k + x * 2 + y) % 5]; if (b) ctx.fillRect(x * 128 + k * 16, y * 128, 16, 128); else ctx.fillRect(x * 128, y * 128 + k * 16, 128, 16); }
    }
  });
}

// ---------- un tissu ----------
function creerTissu(scene, T) {
  const g = groupeMur(scene, T.cote, T.z);
  const geo = new THREE.PlaneGeometry(LARG, HAUTT, NX - 1, NY - 1);
  const mat = new THREE.MeshStandardMaterial({ map: motif(T.motif), roughness: 0.88, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); g.add(mesh);
  // châssis en bois clair
  const bois = new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.7 });
  for (const [w, h, x, y] of [[LARG + 0.12, 0.06, 0, HAUTT / 2 + 0.03], [LARG + 0.12, 0.06, 0, -HAUTT / 2 - 0.03], [0.06, HAUTT, -LARG / 2 - 0.03, 0], [0.06, HAUTT, LARG / 2 + 0.03, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), bois); b.position.set(x, CY + y, 0.04); g.add(b);
  }
  const ombre = ombreContact(LARG, HAUTT); ombre.position.set(0.05, CY - 0.1, 0.012); g.add(ombre);
  const lampe = lampeTableau(0.7); lampe.position.set(0, CY + HAUTT / 2 + 0.3, 0.4); g.add(lampe);

  // particules
  const N = NX * NY, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), R = new Float32Array(N * 3), fixe = new Uint8Array(N);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    R[k * 3] = -LARG / 2 + (i / (NX - 1)) * LARG; R[k * 3 + 1] = CY + HAUTT / 2 - (j / (NY - 1)) * HAUTT; R[k * 3 + 2] = Z0;
    fixe[k] = i === 0 || j === 0 || i === NX - 1 || j === NY - 1 ? 1 : 0;
  }
  P.set(R); Q.set(R);
  const liens = [];
  const lier = (a, b) => liens.push(a, b, Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1]));
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    if (i < NX - 1) lier(k, k + 1);
    if (j < NY - 1) lier(k, k + NX);
    if (i < NX - 1 && j < NY - 1) { lier(k, k + NX + 1); lier(k + 1, k + NX); }
  }
  const pos = geo.attributes.position;
  let saisi = -1, actif = false, repos = 0;
  const cibleL = new THREE.Vector3(), depart = new THREE.Vector3(), inv = new THREE.Matrix4(), rayL = new THREE.Ray(), plan = new THREE.Plane();

  function pas(dt, t) {
    const amort = 0.97, g2 = dt * dt;
    for (let k = 0; k < N; k++) {
      if (fixe[k]) continue;
      const i3 = k * 3;
      for (let a = 0; a < 3; a++) {
        const v = (P[i3 + a] - Q[i3 + a]) * amort;
        Q[i3 + a] = P[i3 + a];
        // ressort léger vers la position tendue + un souffle d'air très discret
        let f = (R[i3 + a] - P[i3 + a]) * 18;
        if (a === 2) f += Math.sin(t * 1.3 + R[i3] * 3 + R[i3 + 1] * 2) * 0.05;
        P[i3 + a] += v + f * g2;
      }
    }
    if (saisi >= 0) { P[saisi * 3] = cibleL.x; P[saisi * 3 + 1] = cibleL.y; P[saisi * 3 + 2] = cibleL.z; }
    for (let it = 0; it < 8; it++) {
      for (let l = 0; l < liens.length; l += 3) {
        const a = liens[l] * 3, b = liens[l + 1] * 3, L0 = liens[l + 2];
        const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (d <= L0 * 1.0) continue;                              // un tissu ne résiste qu'à l'étirement
        const c = (d - L0) / d * 0.5;
        const fa = fixe[liens[l]] || liens[l] * 3 === saisi * 3 ? 0 : 1, fb = fixe[liens[l + 1]] || liens[l + 1] * 3 === saisi * 3 ? 0 : 1;
        const s = fa + fb; if (!s) continue;
        const ka = (fa / s) * 2 * c, kb = (fb / s) * 2 * c;
        P[a] += dx * ka; P[a + 1] += dy * ka; P[a + 2] += dz * ka;
        P[b] -= dx * kb; P[b + 1] -= dy * kb; P[b + 2] -= dz * kb;
      }
      for (let k = 0; k < N; k++) if (P[k * 3 + 2] < 0.03) P[k * 3 + 2] = 0.03;   // ne traverse pas le mur
    }
    for (let k = 0; k < N; k++) pos.setXYZ(k, P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
    pos.needsUpdate = true; geo.computeVertexNormals();
  }
  // première mise en place (la géométrie de PlaneGeometry est centrée en 0 : on la remplace par R)
  for (let k = 0; k < N; k++) pos.setXYZ(k, R[k * 3], R[k * 3 + 1], R[k * 3 + 2]);
  pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();

  const it = { type: "tissu", ...T, groupe: g, survol: 0, k: 0, hauteurVue: HAUTT * 1.05, cibles: [mesh], interactif: true };
  it.cible = new THREE.Object3D(); it.cible.position.set(0, CY, 0); g.add(it.cible);
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, CY + HAUTT / 2 + 1.9, 1.7), new THREE.Vector3(0, CY - 0.1, 0), 0.9);
  mesh.userData.station = it;

  const versLocal = (ray) => { g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); rayL.copy(ray).applyMatrix4(inv); };
  it.saisir = (hit, ray) => {
    versLocal(ray);
    const pl = hit.point.clone().applyMatrix4(inv);
    let best = -1, bd = 1e9;
    for (let k = 0; k < N; k++) { if (fixe[k]) continue; const d = (P[k * 3] - pl.x) ** 2 + (P[k * 3 + 1] - pl.y) ** 2; if (d < bd) { bd = d; best = k; } }
    if (best < 0) return false;
    saisi = best; actif = true; depart.copy(pl); cibleL.set(P[best * 3], P[best * 3 + 1], P[best * 3 + 2]);
    return true;
  };
  it.glisser = (ray) => {
    if (saisi < 0) return;
    versLocal(ray);
    // on tire vers soi : plus la souris s'éloigne du point saisi, plus le tissu vient vers la caméra
    plan.set(new THREE.Vector3(0, 0, 1), -(Z0 + 0.25));
    if (!rayL.intersectPlane(plan, cibleL)) return;
    const ecart = Math.hypot(cibleL.x - depart.x, cibleL.y - depart.y);
    cibleL.z = Z0 + Math.min(0.85, 0.15 + ecart * 0.9);
  };
  it.lacher = () => { saisi = -1; repos = 0; };
  it.maj = (dt, t, camZ) => {
    it.lampe.bonus = it.survol;
    const pres = Math.abs(camZ - T.z) < 16;
    if (!pres && !actif) return;
    const h = Math.min(dt, 1 / 30);
    pas(h, t);
    if (saisi < 0) { repos += dt; if (repos > 4) actif = false; }
  };
  return it;
}

export function creerTissus(scene) { return TISSUS.map((T) => creerTissu(scene, T)); }
