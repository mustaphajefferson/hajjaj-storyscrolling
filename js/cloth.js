/* Un fil à linge tendu devant le mur, quatre bandes de tissu pincées dessus (motif rouge de goat, wax,
   natte, kente). Vraie simulation (Verlet) : les bandes pendent, ondulent, et on les attrape à la souris
   pour tirer dessus. Tire trop fort : la bande se décroche et tombe ; elle revient quand on s'éloigne. */
import * as THREE from "three";
import { LEGER, reduire, liberer } from "./qualite.js?v=65";
import { FIL } from "./data.js?v=65";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js?v=65";
import { ajouterLampe } from "./lights.js?v=65";
import * as sons from "./sons.js?v=65";
import { COULOIR } from "./data.js?v=65";
// le bassin, vu depuis le mur (z local) : il commence après le trottoir et s'arrête avant le trottoir d'en face
const BASSIN_DEBUT = (COULOIR.largeur - COULOIR.eau) / 2, BASSIN_FIN = BASSIN_DEBUT + COULOIR.eau - 0.15;

const NX = 11, NY = 24, ECART = 0.14, Y_FIL = 3.35, Z_FIL = 0.32;
// les tissus de goat, au format de ses photos (largeur / hauteur)
const TISSUS = [["tissu-1", 1024 / 682], ["tissu-2", 0.75], ["tissu-3", 0.75], ["tissu-4", 570 / 760]];
const H_PORTRAIT = 1.5;
const dims = TISSUS.map(([, r]) => (r > 1 ? [1.45, 1.45 / r] : [H_PORTRAIT * r, H_PORTRAIT]));
const chargeurT = new THREE.TextureLoader();

// ---------- motifs ----------
function toile(dessin) { let c = document.createElement("canvas"); c.width = c.height = 1024; dessin(c.getContext("2d"), 1024); if (LEGER) c = reduire(c); const t = liberer(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function motif(nom) {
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

// ---------- le fil et ses bandes ----------
export function creerFil(scene) {
  const F = FIL;
  const g = groupeMur(scene, F.cote, F.z);
  const it = { type: "fil", ...F, groupe: g, survol: 0, k: 0, hauteurVue: 4.1, interactif: true, titre: "Tissus du marché", sous: "Kanga, wax · tirez sur les tissus" };
  const nb = TISSUS.length, total = dims.reduce((a, [w]) => a + w, 0) + (nb - 1) * ECART;

  // fil, crochets, pinces
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.9, roughness: 0.35 });
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, total + 0.7, 8), metal);
  fil.rotation.z = Math.PI / 2; fil.position.set(0, Y_FIL, Z_FIL); g.add(fil);
  for (const x of [-(total + 0.7) / 2, (total + 0.7) / 2]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, Z_FIL, 8), metal); c.rotation.x = Math.PI / 2; c.position.set(x, Y_FIL, Z_FIL / 2); g.add(c);
  }
  const bois = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.7 });
  const geoPince = new THREE.BoxGeometry(0.018, 0.075, 0.03);

  const bandes = [];
  const cibles = [];
  let xc = -total / 2;
  TISSUS.forEach(([nom], b) => {
    const [LB, HB] = dims[b];
    const x0 = xc; xc += LB + ECART;
    const tex = chargeurT.load(`assets/tissus/${nom}.webp`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(LB, HB, NX - 1, NY - 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; g.add(mesh); cibles.push(mesh);
    for (const px of [x0 + 0.03, x0 + LB / 2, x0 + LB - 0.03]) { const p = new THREE.Mesh(geoPince, bois); p.position.set(px, Y_FIL - 0.01, Z_FIL + 0.012); g.add(p); }
    const N = NX * NY, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), R = new Float32Array(N * 3), fixe = new Uint8Array(N);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      R[k * 3] = x0 + (i / (NX - 1)) * LB; R[k * 3 + 1] = Y_FIL - (j / (NY - 1)) * HB; R[k * 3 + 2] = Z_FIL;
      fixe[k] = j === 0 ? 1 : 0;
    }
    P.set(R); Q.set(R);
    const liens = [];
    const lier = (a, c) => liens.push(a, c, Math.hypot(R[a * 3] - R[c * 3], R[a * 3 + 1] - R[c * 3 + 1]));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      if (i < NX - 1) lier(k, k + 1);
      if (j < NY - 1) lier(k, k + NX);
      if (i < NX - 1 && j < NY - 1) { lier(k, k + NX + 1); lier(k + 1, k + NX); }
      if (j < NY - 2) lier(k, k + 2 * NX);                    // un peu de raideur : le tissu ne se froisse pas en boule
    }
    const bd = { LB, HB, mesh, geo, P, Q, R, fixe, liens, N, saisi: -1, decroche: false, cible: new THREE.Vector3(), depart: new THREE.Vector3() };
    mesh.userData = { station: it, bande: bd };
    bandes.push(bd);
    poser(bd);
  });

  function poser(bd) {
    bd.P.set(bd.R); bd.Q.set(bd.R); bd.decroche = false; bd.saisi = -1; bd.mouille = false;
    for (let k = 0; k < bd.N; k++) bd.fixe[k] = k < NX ? 1 : 0;
    ecrire(bd);
  }
  function ecrire(bd) {
    const pos = bd.geo.attributes.position;
    for (let k = 0; k < bd.N; k++) pos.setXYZ(k, bd.P[k * 3], bd.P[k * 3 + 1], bd.P[k * 3 + 2]);
    pos.needsUpdate = true; bd.geo.computeVertexNormals(); bd.geo.computeBoundingSphere();
  }
  function pas(bd, h, t) {
    const { P, Q, R, fixe, liens, N } = bd, g2 = h * h;
    for (let k = 0; k < N; k++) {
      if (fixe[k]) continue;
      const i3 = k * 3;
      const vx = (P[i3] - Q[i3]) * 0.97, vy = (P[i3 + 1] - Q[i3 + 1]) * 0.97, vz = (P[i3 + 2] - Q[i3 + 2]) * 0.97;
      Q[i3] = P[i3]; Q[i3 + 1] = P[i3 + 1]; Q[i3 + 2] = P[i3 + 2];
      // brise permanente (idle) : rafales lentes + frisson, surtout en bas des bandes
      const bas = (Y_FIL - R[i3 + 1]) / bd.HB;
      const vent = (Math.sin(t * 0.7 + R[i3] * 1.3) * 0.6 + Math.sin(t * 1.9 + R[i3] * 3.1 + R[i3 + 1] * 2.0) * 0.35 + 0.35) * 3.2 * bas;
      P[i3] += vx + Math.sin(t * 1.1 + R[i3 + 1]) * 0.4 * bas * g2; P[i3 + 1] += vy - 9.8 * g2; P[i3 + 2] += vz + vent * g2;
    }
    if (bd.saisi >= 0) { const s = bd.saisi * 3; P[s] = bd.cible.x; P[s + 1] = bd.cible.y; P[s + 2] = bd.cible.z; }
    for (let it2 = 0; it2 < 10; it2++) {
      for (let l = 0; l < liens.length; l += 3) {
        const ia = liens[l], ib = liens[l + 1], a = ia * 3, c = ib * 3, L0 = liens[l + 2];
        const dx = P[c] - P[a], dy = P[c + 1] - P[a + 1], dz = P[c + 2] - P[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const fa = fixe[ia] || ia === bd.saisi ? 0 : 1, fb = fixe[ib] || ib === bd.saisi ? 0 : 1;
        const s = fa + fb; if (!s) continue;
        const e = (d - L0) / d;
        const ka = (fa / s) * e, kb = (fb / s) * e;
        P[a] += dx * ka; P[a + 1] += dy * ka; P[a + 2] += dz * ka;
        P[c] -= dx * kb; P[c + 1] -= dy * kb; P[c + 2] -= dz * kb;
      }
    }
    // le sol de la ruelle, puis le bassin : un tissu qui y tombe flotte à la surface, freiné par l'eau,
    // et reste dans le bassin (il ne traverse pas jusqu'au mur d'en face)
    let mouille = 0;
    for (let k = 0; k < N; k++) {
      const i3 = k * 3;
      if (P[i3 + 2] < 0.04) P[i3 + 2] = 0.04;
      if (P[i3 + 2] > BASSIN_FIN) P[i3 + 2] = BASSIN_FIN;
      const dansEau = P[i3 + 2] > BASSIN_DEBUT, sol = dansEau ? -0.2 : 0.02;
      if (P[i3 + 1] < sol) {
        P[i3 + 1] = sol;
        if (dansEau) { mouille++; Q[i3] = P[i3] - (P[i3] - Q[i3]) * 0.25; Q[i3 + 1] = P[i3 + 1]; Q[i3 + 2] = P[i3 + 2] - (P[i3 + 2] - Q[i3 + 2]) * 0.25; }
      }
    }
    if (mouille > 3 && !bd.mouille) { bd.mouille = true; sons.tombeEau(0.8); const w = new THREE.Vector3(P[0], -0.2, Math.min(BASSIN_FIN, P[2] + 0.3)); g.localToWorld(w); window.__ronds?.(w.x, w.z, 1.2); }
    // tirée trop fort : la bande se décroche du fil
    if (bd.saisi >= 0 && !bd.decroche) {
      let tension = 0; for (let i = 0; i < NX; i++) tension = Math.max(tension, Math.hypot(P[(i + NX) * 3] - P[i * 3], P[(i + NX) * 3 + 1] - P[i * 3 + 1], P[(i + NX) * 3 + 2] - P[i * 3 + 2]));
      if (tension > (bd.HB / (NY - 1)) * 3.2) { bd.decroche = true; for (let i = 0; i < NX; i++) bd.fixe[i] = 0; }
    }
  }

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 2.55, 0); g.add(it.cible);
  it.cibles = cibles;
  // deux lampes croisées : les quatre tissus sont éclairés de façon égale, sans point chaud au milieu
  // (même force des deux côtés : à -40, la lampe de gauche, poussée au survol, brûlait le mur clair)
  it.lampe = ajouterLampe(g, new THREE.Vector3(-1.5, 5.8, 2.6), new THREE.Vector3(-1.35, 2.5, 0.2), 0.26, 0.52);
  it.lampe2 = ajouterLampe(g, new THREE.Vector3(1.5, 5.8, 2.6), new THREE.Vector3(1.35, 2.5, 0.2), 0.26, 0.52);
  texteMur(g, { date: "Fil à linge", titre: "Tissus", technique: ["Kanga et wax du marché", "Tirez sur les tissus"], paragraphes: ["Hajjaj chine au marché les tissus de ses fonds et des tenues de ses modèles : wax, kente, nattes en plastique, imprimés aux faux logos de luxe.", "Il dessine et fait coudre les vêtements lui-même : la mode est son premier métier.", "Sources : dossier de presse."] }, total + 0.6, 2.3)
    .forEach((m) => (it.textes ||= []).push(m));

  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(), tmp = new THREE.Vector3();
  let tenue = null, actif = 0, accu = 0;
  const versLocal = (ray) => { g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); };
  it.saisir = (hit) => {
    const bd = hit.object.userData.bande; if (!bd) return false;
    g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert();
    const pl = hit.point.clone().applyMatrix4(inv);
    let best = -1, bdist = 1e9;
    for (let k = 0; k < bd.N; k++) { if (bd.fixe[k]) continue; const d = (bd.P[k * 3] - pl.x) ** 2 + (bd.P[k * 3 + 1] - pl.y) ** 2 + (bd.P[k * 3 + 2] - pl.z) ** 2; if (d < bdist) { bdist = d; best = k; } }
    if (best < 0) return false;
    bd.saisi = best; tenue = bd; bd.cible.set(bd.P[best * 3], bd.P[best * 3 + 1], bd.P[best * 3 + 2]);
    plan.set(new THREE.Vector3(0, 0, 1), -Math.max(Z_FIL + 0.25, bd.cible.z));
    actif = 6; sons.tissu(1);
    return true;
  };
  it.glisser = (ray) => { if (!tenue) return; versLocal(ray); if (rl.intersectPlane(plan, tmp)) tenue.cible.copy(tmp); };
  it.lacher = () => { if (tenue) { tenue.saisi = -1; sons.tissu(0.6); } tenue = null; };
  it.maj = (dt, t, camZ) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.lampe2.bonus = it.survol;
    const d = Math.abs(camZ - F.z);
    if (d > 30) { if (bandes.some((b) => b.decroche)) bandes.forEach(poser); return; }
    if (d > 26 && !tenue) return;
    // pas de temps FIXE (1/60 s) : un pas variable injecte de l'énergie et fait « sautiller » le tissu
    accu = Math.min(accu + dt, 3 / 60);
    let n = 0;
    while (accu >= 1 / 60) { for (const bd of bandes) pas(bd, 1 / 60, t); accu -= 1 / 60; n++; }
    if (n) for (const bd of bandes) ecrire(bd);
  };
  return it;
}
