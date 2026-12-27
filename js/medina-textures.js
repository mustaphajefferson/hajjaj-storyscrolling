/* Textures « photo » de la médina, peintes en code : enduit à la chaux (taches, fissures, remontées
   d'humidité, reprises), bandeau peint écaillé, pavés, portes en fer peintes, fenêtres à grilles,
   affiches déchirées, enseignes peintes à la main, créneaux. + cartes de relief (normal maps). */
import * as THREE from "three";
import { LEGER, reduire, liberer } from "./qualite.js?v=65";

let graine = 3;
const r = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const toile = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = (c, srgb = true, rep = true) => { if (LEGER && Math.max(c.width, c.height) > 1024) c = reduire(c); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return liberer(t); };

// taches douces (bruit « peint » : cercles flous superposés)
function taches(ctx, w, h, n, rmin, rmax, couleur, amin, amax) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rr = rmin + r() * (rmax - rmin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, couleur.replace("A", (amin + r() * (amax - amin)).toFixed(3))); g.addColorStop(1, couleur.replace("A", "0"));
    ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    // copie décalée pour que la texture se répète sans raccord horizontal
    if (x < rr) { ctx.save(); ctx.translate(w, 0); ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); ctx.restore(); }
    if (x > w - rr) { ctx.save(); ctx.translate(-w, 0); ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); ctx.restore(); }
  }
}
function grain(ctx, w, h, n, f) { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; ctx.fillStyle = `rgba(${v},${v},${v},${r() * f})`; ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
function fissure(ctx, x, y, len, ep) {
  ctx.beginPath(); ctx.moveTo(x, y); let a = Math.PI / 2 + (r() - 0.5);
  for (let i = 0; i < len; i++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 6; y += Math.sin(a) * 6; ctx.lineTo(x, y); if (r() < 0.04) fissure(ctx, x, y, len * 0.4, ep * 0.6); }
  ctx.lineWidth = ep; ctx.stroke();
}

// relief → normal map (Sobel sur la luminance d'un canvas « hauteur »)
function normales(cH, force = 2) {
  const w = cH.width, h = cH.height, src = cH.getContext("2d").getImageData(0, 0, w, h).data;
  const [c, ctx] = toile(w, h), out = ctx.createImageData(w, h), d = out.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * force, dy = (H(x, y + 1) - H(x, y - 1)) * force;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return tex(c, false);
}

/* ---------- enduit à la chaux ---------- (une texture = 6 m de large × 8 m de haut, répétée en largeur) */
export function enduit(variante = 0) {
  graine = 11 + variante * 97;
  const W = 1024, Hh = 1024;
  const [c, ctx] = toile(W, Hh), [cH, hx] = toile(512, 512);
  ctx.fillStyle = "#e9e2d3"; ctx.fillRect(0, 0, W, Hh);
  taches(ctx, W, Hh, 90, 40, 220, "rgba(150,130,100,A)", 0.03, 0.12);          // nuances de chaux
  taches(ctx, W, Hh, 40, 30, 120, "rgba(255,252,240,A)", 0.05, 0.2);           // reprises plus blanches
  // reprises d'enduit : plaques plus lisses, d'une autre teinte
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(${200 + r() * 40},${190 + r() * 40},${170 + r() * 30},0.35)`; const x = r() * W, y = Hh * 0.2 + r() * Hh * 0.6; ctx.beginPath(); ctx.ellipse(x, y, 40 + r() * 120, 30 + r() * 90, r(), 0, 7); ctx.fill(); }
  // coulures sous les toits et les fenêtres
  for (let i = 0; i < 22; i++) { const x = r() * W, y0 = r() * Hh * 0.6, l = 80 + r() * 360; const g = ctx.createLinearGradient(0, y0, 0, y0 + l); g.addColorStop(0, "rgba(90,75,55,0.22)"); g.addColorStop(1, "rgba(90,75,55,0)"); ctx.fillStyle = g; ctx.fillRect(x, y0, 3 + r() * 12, l); }
  // remontées d'humidité en bas, suie en haut
  let g = ctx.createLinearGradient(0, Hh, 0, Hh * 0.78); g.addColorStop(0, "rgba(70,60,45,0.55)"); g.addColorStop(1, "rgba(70,60,45,0)"); ctx.fillStyle = g; ctx.fillRect(0, Hh * 0.78, W, Hh * 0.22);
  g = ctx.createLinearGradient(0, 0, 0, Hh * 0.15); g.addColorStop(0, "rgba(40,35,30,0.45)"); g.addColorStop(1, "rgba(40,35,30,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh * 0.15);
  // enduit tombé : on voit la brique/terre en dessous
  hx.fillStyle = "#808080"; hx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3; i++) {
    const x = r() * W, y = Hh * 0.55 + r() * Hh * 0.4, rx = 14 + r() * 34, ry = 10 + r() * 22;
    ctx.save(); ctx.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, rr = 0.7 + r() * 0.5; ctx.lineTo(x + Math.cos(a) * rx * rr, y + Math.sin(a) * ry * rr); } ctx.closePath();
    ctx.fillStyle = "#b59a80"; ctx.fill(); ctx.clip();
    for (let by = y - ry; by < y + ry; by += 14) for (let bx = x - rx + (by % 28 ? 0 : 14); bx < x + rx; bx += 28) { ctx.fillStyle = `rgb(${170 + r() * 30},${135 + r() * 25},${105 + r() * 20})`; ctx.fillRect(bx, by, 26, 12); }
    ctx.restore();
    ctx.strokeStyle = "rgba(60,45,30,0.3)"; ctx.lineWidth = 1.5; ctx.stroke();
    hx.fillStyle = "#3a3a3a"; hx.beginPath(); hx.ellipse(x / 2, y / 2, rx / 2, ry / 2, 0, 0, 7); hx.fill();
  }
  // fissures
  ctx.strokeStyle = "rgba(60,50,40,0.55)"; for (let i = 0; i < 7; i++) fissure(ctx, r() * W, r() * Hh * 0.8, 30 + r() * 40, 1.2);
  grain(ctx, W, Hh, 30000, 0.07);
  // relief de l'enduit (bosses irrégulières de chaux passée à la main)
  for (let i = 0; i < 700; i++) { const x = r() * 512, y = r() * 512, rr = 3 + r() * 22; const gg = hx.createRadialGradient(x, y, 0, x, y, rr); const v = r() < 0.5 ? 255 : 0; gg.addColorStop(0, `rgba(${v},${v},${v},${0.06 + r() * 0.12})`); gg.addColorStop(1, `rgba(${v},${v},${v},0)`); hx.fillStyle = gg; hx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  hx.strokeStyle = "#222"; for (let i = 0; i < 5; i++) fissure(hx, r() * 512, r() * 400, 20 + r() * 20, 1);
  return { map: tex(c), normalMap: normales(cH, 3) };
}

/* ---------- bandeau peint (bas des murs), écaillé : blanc + alpha, teinté par la couleur du matériau ---------- */
export function bandeau() {
  graine = 5;
  const [c, ctx] = toile(1024, 160);
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(0, 160);
  for (let x = 0; x <= 1024; x += 8) ctx.lineTo(x, 14 + Math.sin(x * 0.02) * 3 + r() * 5);
  ctx.lineTo(1024, 160); ctx.fill();
  // éclats : la peinture est partie
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 45; i++) { const x = r() * 1024, y = 10 + r() * 140, rx = 2 + r() * 12, ry = 1.5 + r() * 6; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r(), 0, 7); ctx.fill(); }
  ctx.globalCompositeOperation = "source-over";
  taches(ctx, 1024, 160, 40, 10, 60, "rgba(0,0,0,A)", 0.02, 0.08);
  taches(ctx, 1024, 160, 30, 10, 50, "rgba(255,255,255,A)", 0.03, 0.1);
  grain(ctx, 1024, 160, 6000, 0.12);
  return tex(c);
}

/* ---------- pavés de pierre ---------- */
export function paves() {
  graine = 21;
  const S = 1024, [c, ctx] = toile(S, S), [cH, hx] = toile(512, 512);
  ctx.fillStyle = "#3b3631"; ctx.fillRect(0, 0, S, S); hx.fillStyle = "#000"; hx.fillRect(0, 0, 512, 512);
  let y = 0;
  while (y < S) {
    const rh = 70 + r() * 40; let x = -r() * 60;
    while (x < S) {
      const rw = 60 + r() * 70, l = 0.65 + r() * 0.5;
      ctx.fillStyle = `rgb(${Math.round(128 * l)},${Math.round(118 * l)},${Math.round(104 * l)})`;
      const rx = x + 4, ry = y + 4, ww = rw - 8, hh = rh - 8;
      ctx.beginPath(); ctx.roundRect(rx, ry, ww, hh, 14 + r() * 10); ctx.fill();
      const gg = ctx.createLinearGradient(rx, ry, rx, ry + hh); gg.addColorStop(0, "rgba(255,255,255,0.12)"); gg.addColorStop(1, "rgba(0,0,0,0.2)"); ctx.fillStyle = gg; ctx.fill();
      hx.fillStyle = "#c8c8c8"; hx.beginPath(); hx.roundRect(rx / 2, ry / 2, ww / 2, hh / 2, 8); hx.fill();
      x += rw;
    }
    y += rh;
  }
  taches(ctx, S, S, 60, 30, 150, "rgba(10,8,5,A)", 0.05, 0.25);
  grain(ctx, S, S, 20000, 0.1);
  hx.filter = "blur(3px)"; hx.drawImage(cH, 0, 0); hx.filter = "none";
  return { map: tex(c), normalMap: normales(cH, 4) };
}

/* ---------- porte en fer peinte (arc outrepassé en haut), 512 × 1024 ---------- */
const COULEURS_PORTE = ["#1f6fb2", "#1e8c45", "#c0262d", "#f2c200", "#2aa6a6", "#8e5ba8"];
export function porte(i) {
  graine = 100 + i * 31;
  const W = 512, H = 1024, [c, ctx] = toile(W, H);
  const coul = COULEURS_PORTE[i % COULEURS_PORTE.length];
  const arc = (ins) => { ctx.beginPath(); ctx.moveTo(ins, H); ctx.lineTo(ins, 300); ctx.arc(W / 2, 300, W / 2 - ins, Math.PI * 1.05 - (ins ? 0 : 0.0), Math.PI * 1.95, false); ctx.lineTo(W - ins, H); ctx.closePath(); };
  // encadrement en chaux (plus clair), avec ombre portée vers l'intérieur
  arc(0); ctx.fillStyle = "#efe7d6"; ctx.fill();
  arc(34); ctx.fillStyle = "#151210"; ctx.fill();
  ctx.save(); arc(46); ctx.clip();
  ctx.fillStyle = coul; ctx.fillRect(0, 0, W, H);
  // panneaux, cornières, rivets
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 6;
  for (const [x, y, w, h] of [[80, 380, 160, 260], [272, 380, 160, 260], [80, 680, 160, 280], [272, 680, 160, 280]]) { ctx.strokeRect(x, y, w, h); ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10); ctx.strokeStyle = "rgba(0,0,0,0.35)"; }
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(W / 2 - 3, 120, 6, H);
  for (let y = 360; y < H; y += 40) for (const x of [64, 252, 260, 448]) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.arc(x + 1, y + 2, 7, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  // grille décorative dans l'arc
  ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 7;
  for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(W / 2, 330, 40 + k * 24, Math.PI, Math.PI * 2); ctx.stroke(); }
  // rouille, coulures, éclats
  taches(ctx, W, H, 50, 8, 60, "rgba(120,60,20,A)", 0.1, 0.4);
  for (let k = 0; k < 18; k++) { const x = r() * W, y = 300 + r() * 600; const g = ctx.createLinearGradient(0, y, 0, y + 150); g.addColorStop(0, "rgba(110,55,20,0.5)"); g.addColorStop(1, "rgba(110,55,20,0)"); ctx.fillStyle = g; ctx.fillRect(x, y, 3 + r() * 5, 150); }
  for (let k = 0; k < 40; k++) { ctx.fillStyle = "rgba(60,50,40,0.6)"; ctx.beginPath(); ctx.ellipse(r() * W, 300 + r() * 700, 2 + r() * 10, 2 + r() * 6, r(), 0, 7); ctx.fill(); }
  // heurtoir et cadenas
  ctx.fillStyle = "#b8925a"; ctx.beginPath(); ctx.arc(W / 2 + 60, 560, 22, 0, 7); ctx.lineWidth = 8; ctx.strokeStyle = "#b8925a"; ctx.stroke();
  grain(ctx, W, H, 12000, 0.12);
  // ombre de l'embrasure en haut et à gauche (fausse profondeur)
  let g = ctx.createLinearGradient(0, 0, 90, 0); g.addColorStop(0, "rgba(0,0,0,0.65)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 90, H);
  g = ctx.createLinearGradient(0, 160, 0, 420); g.addColorStop(0, "rgba(0,0,0,0.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
  ctx.restore();
  return tex(c, true, false);
}

/* ---------- fenêtre à grille (allumée ou non), 256 × 320 ---------- */
export function fenetre(allumee, i, ajour = false) {
  graine = 300 + i * 17;
  const [c, ctx] = toile(256, 320);
  ctx.fillStyle = "#efe7d6"; ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = "#0b0a09"; ctx.fillRect(28, 28, 200, 264);
  if (allumee) {
    // ajour : l'intérieur reste transparent (une pièce animée est dessinée derrière)
    if (ajour) ctx.clearRect(32, 32, 192, 256);
    else { const g = ctx.createRadialGradient(128, 150, 10, 128, 160, 170); g.addColorStop(0, "#ffd79a"); g.addColorStop(1, "#b5642a"); ctx.fillStyle = g; ctx.fillRect(32, 32, 192, 256); }
    // rideau imprimé, une silhouette de plante
    ctx.fillStyle = ["rgba(200,30,60,0.75)", "rgba(30,90,180,0.7)", "rgba(40,140,70,0.7)"][i % 3]; ctx.fillRect(32, 32, 70, 256);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; for (let y = 40; y < 288; y += 22) for (let x = 40; x < 100; x += 22) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    if (!ajour) { ctx.fillStyle = "rgba(40,20,10,0.7)"; ctx.beginPath(); ctx.ellipse(170, 260, 28, 14, 0, 0, 7); ctx.fill(); }
  }
  // grille en fer forgé
  ctx.strokeStyle = "#141414"; ctx.lineWidth = 6;
  for (let x = 28; x <= 228; x += 40) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 300); ctx.stroke(); }
  for (let y = 60; y < 300; y += 80) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(236, y); ctx.stroke(); }
  ctx.lineWidth = 3; for (let y = 60; y < 280; y += 80) for (let x = 48; x < 228; x += 40) { ctx.beginPath(); ctx.arc(x, y + 40, 14, 0, 7); ctx.stroke(); }
  taches(ctx, 256, 320, 10, 10, 50, "rgba(80,60,40,A)", 0.05, 0.2);
  return tex(c, true, false);
}

/* ---------- affiches collées, déchirées ---------- */
export function affiche(i, image) {
  graine = 500 + i * 13;
  const W = 512, H = 720, [c, ctx] = toile(W, H);
  const fonds = ["#ffd400", "#e6007e", "#1d3fbb", "#e41e26", "#49b33a", "#f4f2ee"];
  ctx.fillStyle = fonds[i % fonds.length]; ctx.fillRect(0, 0, W, H);
  const encre = i % fonds.length === 5 || i % fonds.length === 0 ? "#151515" : "#f4f2ee";
  if (image) { const s = Math.max(W / image.width, (H * 0.6) / image.height); ctx.drawImage(image, (W - image.width * s) / 2, 140, image.width * s, image.height * s); }
  ctx.fillStyle = encre; ctx.textAlign = "center";
  const textes = [["ليلة كناوة", "LILA GNAWA", "SAMEDI · 22H · DERB"], ["عندي والو", "ANDY WAHLOO", "CAFÉ · THÉ · MUSIQUE"], ["حفلة", "SOUND SYSTEM", "DUB · RAÏ · HIP-HOP"], ["نجوم", "MY ROCK STARS", "HASSAN HAJJAJ"], ["سوق", "GRANDE BRADERIE", "WAX · BABOUCHES · NATTES"]][i % 5];
  ctx.font = '400 120px "Rakkas"'; ctx.fillText(textes[0], W / 2, image ? 120 : 240);
  ctx.font = '800 58px "Manrope"'; ctx.fillText(textes[1], W / 2, image ? 600 : 400);
  ctx.font = '600 26px "Manrope"'; ctx.fillText(textes[2], W / 2, image ? 650 : 470);
  if (!image) { for (let k = 0; k < 9; k++) { ctx.fillStyle = fonds[(i + k + 1) % fonds.length]; ctx.beginPath(); ctx.arc(60 + k * 49, 560, 18, 0, 7); ctx.fill(); } }
  // vieillissement : papier jauni, plis, colle
  taches(ctx, W, H, 40, 20, 140, "rgba(120,100,60,A)", 0.05, 0.25);
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(W / 2 - 1, 0, 2, H); ctx.fillRect(0, H / 2 - 1, W, 2);
  grain(ctx, W, H, 9000, 0.12);
  // déchirures : on retire des morceaux sur les bords
  ctx.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 4; k++) {
    const bord = Math.floor(r() * 4); ctx.beginPath();
    const p0 = r(), larg = 0.15 + r() * 0.35;
    if (bord === 0) { ctx.moveTo(p0 * W, 0); for (let t = 0; t <= 1; t += 0.1) ctx.lineTo((p0 + t * larg) * W, r() * 90 * Math.sin(t * Math.PI)); }
    else if (bord === 1) { ctx.moveTo(p0 * W, H); for (let t = 0; t <= 1; t += 0.1) ctx.lineTo((p0 + t * larg) * W, H - r() * 140 * Math.sin(t * Math.PI)); }
    else if (bord === 2) { ctx.moveTo(0, p0 * H); for (let t = 0; t <= 1; t += 0.1) ctx.lineTo(r() * 90 * Math.sin(t * Math.PI), (p0 + t * larg) * H); }
    else { ctx.moveTo(W, p0 * H); for (let t = 0; t <= 1; t += 0.1) ctx.lineTo(W - r() * 120 * Math.sin(t * Math.PI), (p0 + t * larg) * H); }
    ctx.closePath(); ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  return tex(c, true, false);
}

/* ---------- enseigne peinte à la main (recto/verso), 512 × 256 ---------- */
export function enseigne(i) {
  graine = 700 + i * 7;
  const W = 512, H = 256, [c, ctx] = toile(W, H);
  const E = [
    { ar: "حانوت", fr: "ÉPICERIE", f: "#f2c200", e: "#c0262d" },
    { ar: "ستوديو", fr: "STUDIO PHOTO", f: "#1d3fbb", e: "#f4f2ee" },
    { ar: "مقهى", fr: "CAFÉ ANDY WAHLOO", f: "#c0262d", e: "#ffd400" },
    { ar: "خياط", fr: "TAILLEUR", f: "#1e8c45", e: "#f4f2ee" },
    { ar: "حلاق", fr: "COIFFEUR", f: "#f4f2ee", e: "#1d3fbb" },
    { ar: "تسجيلات", fr: "DISQUES · CASSETTES", f: "#151515", e: "#e6007e" },
  ][i % 6];
  ctx.fillStyle = E.f; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = E.e; ctx.lineWidth = 8; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = E.e; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = '400 118px "Rakkas"'; ctx.fillText(E.ar, W / 2, 104);
  ctx.font = '800 34px "Manrope"'; ctx.fillText(E.fr, W / 2, 196);
  taches(ctx, W, H, 30, 10, 80, "rgba(60,40,20,A)", 0.05, 0.3);
  grain(ctx, W, H, 6000, 0.15);
  return tex(c, true, false);
}

/* ---------- créneaux de toit (silhouette en escalier), alpha ---------- */
export function creneaux() {
  const [c, ctx] = toile(512, 128);
  ctx.fillStyle = "#e3d9c6";
  for (let k = 0; k < 4; k++) { const x = k * 128 + 24; ctx.fillRect(x, 64, 80, 64); ctx.fillRect(x + 16, 32, 48, 34); ctx.beginPath(); ctx.moveTo(x + 22, 32); ctx.lineTo(x + 40, 4); ctx.lineTo(x + 58, 32); ctx.fill(); }
  ctx.fillRect(0, 100, 512, 28);
  return tex(c);
}

/* ---------- flaque de lumière chaude (fausse lumière d'ampoule sur le mur) ---------- */
export function flaque() {
  const [c, ctx] = toile(256, 256);
  const g = ctx.createRadialGradient(128, 110, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,200,130,0.55)"); g.addColorStop(0.35, "rgba(255,170,90,0.2)"); g.addColorStop(1, "rgba(255,150,70,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return tex(c, true, false);
}

/* ---------- la grande porte du bab : deux vantaux en bois cloutés, peints puis usés ----------
   Couvre toute l'ouverture de l'arc (u : gauche → droite, v : bas → haut). 1024 × 1480. */
export function grandePorte(S = 1, sansRelief = false) {
  graine = 777;
  const W = 1024, H = 1480, [c, ctx] = toile(W * S, H * S), [cH, h] = toile(W * S, H * S);
  ctx.scale(S, S); h.scale(S, S);
  h.fillStyle = "#808080"; h.fillRect(0, 0, W, H);
  // planches verticales : bois de cèdre sous une peinture vert-bleu écaillée
  const NP = 12, LP = W / NP;
  for (let i = 0; i < NP; i++) {
    const x = i * LP, t = 0.85 + r() * 0.3;
    ctx.fillStyle = `rgb(${Math.round(58 * t)},${Math.round(36 * t)},${Math.round(22 * t)})`; ctx.fillRect(x, 0, LP, H);
    for (let k = 0; k < 40; k++) { ctx.strokeStyle = `rgba(20,10,4,${0.15 + r() * 0.25})`; ctx.lineWidth = 1 + r() * 2; const xx = x + r() * LP; ctx.beginPath(); ctx.moveTo(xx, 0); ctx.bezierCurveTo(xx + (r() - 0.5) * 12, H * 0.3, xx + (r() - 0.5) * 12, H * 0.7, xx + (r() - 0.5) * 8, H); ctx.stroke(); }
    h.fillStyle = "#3a3a3a"; h.fillRect(x - 2, 0, 4, H);
    ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(x - 2, 0, 4, H);
  }
  // peinture : couche vert-bleu qui s'en va par plaques (surtout en bas, là où on touche et où l'eau remonte)
  const [cP, p] = toile(W * S, H * S); p.scale(S, S);
  p.fillStyle = "#1d4a47"; p.fillRect(0, 0, W, H);
  taches(p, W, H, 60, 40, 160, "rgba(40,96,90,A)", 0.2, 0.5);
  taches(p, W, H, 40, 30, 120, "rgba(10,30,30,A)", 0.2, 0.5);
  p.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 260; k++) {
    const y = H * Math.pow(r(), 0.55), x = r() * W, rx = 6 + r() * 46 * (y / H + 0.3), ry = rx * (0.4 + r() * 0.8);
    p.beginPath(); for (let a = 0; a < 6.28; a += 0.5) { const q = 0.6 + r() * 0.5; p.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } p.fill();
  }
  p.globalCompositeOperation = "source-over";
  ctx.drawImage(cP, 0, 0, W, H);
  // couture centrale (les deux vantaux) et cadre
  ctx.fillStyle = "#080503"; ctx.fillRect(W / 2 - 5, 0, 10, H); h.fillStyle = "#000"; h.fillRect(W / 2 - 5, 0, 10, H);
  // clous : bordure + losanges en résille (étoile à 8 branches au centre de chaque vantail)
  const clou = (x, y, R = 11) => {
    let g = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, 1, x, y, R);
    g.addColorStop(0, "#e8c98a"); g.addColorStop(0.45, "#8a6a3a"); g.addColorStop(1, "#2a1d10");
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.arc(x + 3, y + 4, R, 0, 7); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
    g = h.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, "#fff"); g.addColorStop(1, "#808080"); h.fillStyle = g; h.beginPath(); h.arc(x, y, R, 0, 7); h.fill();
  };
  for (const [x0, x1] of [[40, W / 2 - 36], [W / 2 + 36, W - 40]]) {
    for (let y = 380; y < H - 30; y += 46) { clou(x0, y); clou(x1, y); }
    for (let x = x0; x <= x1; x += 46) { clou(x, H - 40); clou(x, 640); clou(x, 1060); }
    // résille de losanges entre 640 et 1060
    const cx = (x0 + x1) / 2, cy = 850, R = (x1 - x0) / 2 - 30;
    for (let k = 0; k < 4; k++) { const a0 = k * Math.PI / 2 + Math.PI / 4; for (let s = 0; s <= 6; s++) { const a = a0 + (s / 6) * (Math.PI / 2); clou(cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85, 9); } }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (let s = 1; s <= 4; s++) clou(cx + Math.cos(a) * s * R * 0.19, cy + Math.sin(a) * s * R * 0.19, s === 4 ? 12 : 8); }
    clou(cx, cy, 20);
    // en haut, rayons de clous qui suivent l'arc
    for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; for (let s = 1; s <= 3; s++) clou(W / 2 + Math.cos(a) * s * 120 * (x0 < W / 2 ? 1 : 1), 380 + Math.sin(a) * s * 90, 8); }
  }
  // petite porte (khoukha) dans le vantail gauche
  ctx.strokeStyle = "#060403"; ctx.lineWidth = 6; ctx.strokeRect(120, 1080, 300, 360); h.strokeStyle = "#202020"; h.lineWidth = 6; h.strokeRect(120, 1080, 300, 360);
  // heurtoirs : deux anneaux de fer
  for (const x of [W / 2 - 90, W / 2 + 90]) {
    ctx.lineWidth = 12; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.beginPath(); ctx.arc(x + 4, 770, 48, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#3a332b"; ctx.beginPath(); ctx.arc(x, 764, 48, 0, 7); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(200,180,150,0.5)"; ctx.beginPath(); ctx.arc(x - 2, 760, 46, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    h.lineWidth = 12; h.strokeStyle = "#e0e0e0"; h.beginPath(); h.arc(x, 764, 48, 0, 7); h.stroke();
    clou(x, 712, 16);
  }
  // salissures en bas, rouille, grain
  let g = ctx.createLinearGradient(0, H - 260, 0, H); g.addColorStop(0, "rgba(20,12,6,0)"); g.addColorStop(1, "rgba(20,12,6,0.7)"); ctx.fillStyle = g; ctx.fillRect(0, H - 260, W, 260);
  taches(ctx, W, H, 30, 10, 60, "rgba(110,55,20,A)", 0.1, 0.35);
  grain(ctx, W, H, 30000, 0.14);
  if (sansRelief) return { canvas: c };
  const t = tex(c, true, false), n = normales(cH, 4); n.wrapS = n.wrapT = THREE.ClampToEdgeWrapping;
  return { map: t, normalMap: n };
}

// affiche faite d'une des images de goat (pochettes, affiches, photos) : collée, jaunie, déchirée
export function afficheRef(i, src) {
  graine = 900 + i * 17;
  const W = 512, H = 720, [c, ctx] = toile(W, H);
  ctx.fillStyle = "#d9cdb4"; ctx.fillRect(0, 0, W, H);
  const dechirures = [];
  for (let k = 0; k < 4; k++) { const pts = []; for (let t = 0; t <= 1; t += 0.1) pts.push(r()); dechirures.push([Math.floor(r() * 4), r(), 0.15 + r() * 0.35, pts]); }
  const t = tex(c, true, false); t.onUpdate = null;     // redessinée quand l'image arrive : on garde le canvas
  const im = new Image();
  im.onload = () => {
    const s = Math.max(W / im.width, H / im.height);
    ctx.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
    taches(ctx, W, H, 30, 20, 140, "rgba(120,100,60,A)", 0.05, 0.22);
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(W / 2 - 1, 0, 2, H); ctx.fillRect(0, H / 2 - 1, W, 2);
    grain(ctx, W, H, 9000, 0.12);
    ctx.globalCompositeOperation = "destination-out";
    for (const [bord, p0, larg, pts] of dechirures) {
      ctx.beginPath(); let n = 0;
      if (bord === 0) { ctx.moveTo(p0 * W, 0); for (let u = 0; u <= 1; u += 0.1) ctx.lineTo((p0 + u * larg) * W, pts[n++] * 90 * Math.sin(u * Math.PI)); }
      else if (bord === 1) { ctx.moveTo(p0 * W, H); for (let u = 0; u <= 1; u += 0.1) ctx.lineTo((p0 + u * larg) * W, H - pts[n++] * 140 * Math.sin(u * Math.PI)); }
      else if (bord === 2) { ctx.moveTo(0, p0 * H); for (let u = 0; u <= 1; u += 0.1) ctx.lineTo(pts[n++] * 90 * Math.sin(u * Math.PI), (p0 + u * larg) * H); }
      else { ctx.moveTo(W, p0 * H); for (let u = 0; u <= 1; u += 0.1) ctx.lineTo(W - pts[n++] * 120 * Math.sin(u * Math.PI), (p0 + u * larg) * H); }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    t.needsUpdate = true;
  };
  im.src = src;
  return t;
}
