/* =========================================================
   Textures et objets PROVISOIRES, générés en Canvas 2D
   aux couleurs de Hajjaj. Chacun sera remplacé par les vrais
   fichiers de goat (voir README : assets/textures, assets/objets…).
   ========================================================= */
const P = {
  rouge: "#E41E26", fuchsia: "#E6007E", vert: "#49B33A", bleu: "#1D3FBB", jaune: "#FFD400",
  orange: "#FF7A00", blanc: "#F4F2EE", nuit: "#10285A", framboise: "#BE345E", noir: "#151515",
  turq: "#1FB5B0", mauve: "#8E5BA8", ciel: "#2C6FB7", ocre: "#D29456", brun: "#6b4a2b", or: "#E8B53A",
  vertBoite: "#2FA84F", fluo: "#B8F02A",
};
const TAU_ = Math.PI * 2;
const PALETTE = [P.rouge, P.fuchsia, P.vert, P.bleu, P.jaune, P.orange, P.turq, P.mauve];

// hasard reproductible (même collage à chaque chargement)
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cnv(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function star(ctx, x, y, r, fill, branches = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < branches * 2; i++) {
    const a = (i * Math.PI) / branches - Math.PI / 2, rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

/* ---------- MOTIFS (tuiles raccordables, 256 px) ---------- */
const PATTERNS = {
  pois(bg = P.jaune, fg = P.noir) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++) for (let i = -1; i <= 4; i++) circle(x, i * 64 + (j % 2) * 32, j * 64 + 32, 12, fg);
    return c;
  },
  natte(bg = P.framboise, c1 = P.jaune, c2 = P.vert) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    x.lineWidth = 10;
    for (let k = -256; k <= 512; k += 64) {
      x.strokeStyle = c1; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 256, 256); x.stroke();
      x.strokeStyle = c2; x.beginPath(); x.moveTo(k + 256, 0); x.lineTo(k, 256); x.stroke();
    }
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      x.save(); x.translate(i * 64, j * 64); x.rotate(Math.PI / 4); x.fillStyle = P.blanc; x.fillRect(-7, -7, 14, 14); x.restore();
    }
    return c;
  },
  rayures(cols = [P.rouge, P.fuchsia, P.jaune, P.vert]) {
    const [c, x] = cnv(256); const w = 256 / (cols.length * 2);
    for (let i = 0; i < cols.length * 2; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(i * w, 0, w + 1, 256); }
    return c;
  },
  etoiles(bg = P.rouge, fg = P.blanc) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      star(x, i * 128 + 64, j * 128 + 64, 30, fg);
      star(x, i * 128, j * 128, 14, fg); star(x, i * 128 + 128, j * 128, 14, fg);
      star(x, i * 128, j * 128 + 128, 14, fg); star(x, i * 128 + 128, j * 128 + 128, 14, fg);
    }
    return c;
  },
  wax(bg = P.orange, c1 = P.fuchsia, c2 = P.vert, c3 = P.jaune) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    const pts = [[64, 64], [192, 192], [192, 64], [64, 192], [0, 0], [256, 0], [0, 256], [256, 256], [128, 128]];
    pts.forEach(([px, py], i) => {
      const r = i < 4 ? 50 : 36;
      circle(x, px, py, r, c1); circle(x, px, py, r * 0.72, c3); circle(x, px, py, r * 0.45, c2); circle(x, px, py, r * 0.18, P.noir);
    });
    return c;
  },
  canettes(bg = P.rouge, ring = P.orange) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = i * 64 + 32, cy = j * 64 + 32;
      circle(x, cx, cy, 28, P.blanc); circle(x, cx, cy, 24, ring); circle(x, cx, cy, 17, "#cfcfcf");
      x.fillStyle = "#999"; x.fillRect(cx - 4, cy - 12, 8, 10);
    }
    return c;
  },
  monogram(bg = P.brun, fg = P.or) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "rgba(0,0,0,.18)";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64);
    x.font = "900 30px Archivo Black, Arial Black, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = fg;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      x.fillText("HH", i * 128 + 64, j * 128 + 64);
      star(x, i * 128, j * 128, 12, fg, 4, 0.35); star(x, i * 128 + 128, j * 128, 12, fg, 4, 0.35);
      star(x, i * 128, j * 128 + 128, 12, fg, 4, 0.35); star(x, i * 128 + 128, j * 128 + 128, 12, fg, 4, 0.35);
    }
    return c;
  },
  chevrons(cols = [P.bleu, P.jaune, P.rouge, P.blanc]) {
    const [c, x] = cnv(256); x.lineWidth = 16; x.lineJoin = "miter";
    x.fillStyle = cols[0]; x.fillRect(0, 0, 256, 256);
    for (let j = -1; j < 9; j++) {
      x.strokeStyle = cols[(j + 8) % cols.length];
      x.beginPath();
      for (let i = 0; i <= 4; i++) x.lineTo(i * 64, j * 32 + (i % 2 ? 0 : 28));
      x.stroke();
    }
    return c;
  },
  fleurs(bg = P.bleu, petal = P.fuchsia, mid = P.jaune) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    const fl = (cx, cy, r) => {
      for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; circle(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.7, petal); }
      circle(x, cx, cy, r * 0.6, mid);
    };
    fl(64, 64, 22); fl(192, 192, 22); fl(192, 64, 12); fl(64, 192, 12);
    [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]].forEach(([a, b]) => fl(a, b, 12));
    return c;
  },
  zellige(bg = P.blanc, c1 = P.vert, c2 = P.bleu) {
    const [c, x] = cnv(256); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
      star(x, i * 128, j * 128, 56, c1, 8, 0.72); star(x, i * 128, j * 128, 30, c2, 8, 0.6);
      x.save(); x.translate(i * 128 + 64, j * 128 + 64); x.rotate(Math.PI / 4); x.fillStyle = P.jaune; x.fillRect(-14, -14, 28, 28); x.restore();
    }
    return c;
  },
  damier(a = P.noir, b = P.blanc) {
    const [c, x] = cnv(256); x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32);
    return c;
  },
};

/* Liste des textures du collage : texture-01 … texture-14 (remplaçables) */
const TEXTURE_LIST = [
  () => PATTERNS.natte(), () => PATTERNS.pois(), () => PATTERNS.wax(), () => PATTERNS.etoiles(),
  () => PATTERNS.canettes(), () => PATTERNS.monogram(), () => PATTERNS.chevrons(), () => PATTERNS.fleurs(),
  () => PATTERNS.zellige(), () => PATTERNS.rayures(), () => PATTERNS.natte(P.turq, P.fuchsia, P.jaune),
  () => PATTERNS.pois(P.fuchsia, P.blanc), () => PATTERNS.wax(P.bleu, P.jaune, P.rouge, P.vert), () => PATTERNS.damier(P.rouge, P.jaune),
];

/* ---------- OBJETS (canvas 256, fond transparent) ---------- */
const OBJECTS = {
  canette(col = P.rouge) {
    const [c, x] = cnv(160, 280);
    x.fillStyle = "#bdbdbd"; x.fillRect(22, 8, 116, 24);
    x.fillStyle = col; x.beginPath(); x.roundRect(14, 26, 132, 228, 18); x.fill();
    x.fillStyle = "#bdbdbd"; x.fillRect(22, 250, 116, 22);
    x.fillStyle = P.blanc; x.beginPath(); x.ellipse(80, 140, 46, 46, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = col; x.font = "900 34px Archivo Black, Arial Black"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("HH", 80, 142);
    x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(30, 30, 12, 220);
    return c;
  },
  lunettes(frame = P.fuchsia, lens = "#8fd3ff") {
    const [c, x] = cnv(300, 130);
    const heart = (cx) => {
      x.beginPath(); x.moveTo(cx, 112);
      x.bezierCurveTo(cx - 70, 60, cx - 70, 6, cx - 30, 10); x.bezierCurveTo(cx - 10, 12, cx, 30, cx, 38);
      x.bezierCurveTo(cx, 30, cx + 10, 12, cx + 30, 10); x.bezierCurveTo(cx + 70, 6, cx + 70, 60, cx, 112);
      x.closePath(); x.fillStyle = frame; x.fill();
      x.save(); x.translate(cx, 60); x.scale(0.72, 0.72); x.translate(-cx, -60);
      x.beginPath(); x.moveTo(cx, 112);
      x.bezierCurveTo(cx - 70, 60, cx - 70, 6, cx - 30, 10); x.bezierCurveTo(cx - 10, 12, cx, 30, cx, 38);
      x.bezierCurveTo(cx, 30, cx + 10, 12, cx + 30, 10); x.bezierCurveTo(cx + 70, 6, cx + 70, 60, cx, 112);
      x.closePath(); x.fillStyle = lens; x.fill(); x.restore();
    };
    heart(78); heart(222); x.fillStyle = frame; x.fillRect(130, 40, 40, 10);
    return c;
  },
  etoile(col = P.jaune) { const [c, x] = cnv(200); star(x, 100, 104, 96, col); star(x, 100, 104, 40, P.blanc); return c; },
  fleur(petal = P.fuchsia, mid = P.jaune) {
    const [c, x] = cnv(200);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; circle(x, 100 + Math.cos(a) * 58, 100 + Math.sin(a) * 58, 38, petal); }
    circle(x, 100, 100, 44, mid); circle(x, 100, 100, 16, P.noir);
    return c;
  },
  enceinte(col = P.noir) {
    const [c, x] = cnv(200, 300);
    x.fillStyle = col; x.beginPath(); x.roundRect(8, 8, 184, 284, 14); x.fill();
    [[100, 90, 54], [100, 215, 66]].forEach(([cx, cy, r]) => { circle(x, cx, cy, r, "#3b3b3b"); circle(x, cx, cy, r * 0.62, "#222"); circle(x, cx, cy, r * 0.22, P.jaune); });
    return c;
  },
  caisse(col = P.rouge) {
    const [c, x] = cnv(300, 200);
    x.fillStyle = col; x.fillRect(0, 0, 300, 200);
    x.fillStyle = "rgba(0,0,0,.35)";
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(30 + i * 48, 30 + j * 46, 17, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = col; x.fillRect(0, 150, 300, 50);
    x.fillStyle = P.blanc; x.font = "900 34px Archivo Black, Arial Black"; x.textAlign = "center"; x.fillText("HAJJAJ", 150, 188);
    return c;
  },
  logo(a = P.rouge, b = P.blanc) {
    const [c, x] = cnv(240);
    circle(x, 120, 120, 116, b); circle(x, 120, 120, 100, a); circle(x, 120, 120, 64, b);
    x.fillStyle = a; x.font = "900 54px Archivo Black, Arial Black"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("HH", 120, 124);
    x.fillStyle = b; x.font = "700 20px Archivo, Arial"; x.save(); x.translate(120, 120);
    const txt = "ANDY WAHLOO · ANDY WAHLOO · ";
    for (let i = 0; i < txt.length; i++) { x.save(); x.rotate((i / txt.length) * Math.PI * 2); x.fillText(txt[i], 0, -80); x.restore(); }
    x.restore();
    return c;
  },
  babouche(col = P.jaune) {
    const [c, x] = cnv(280, 140);
    x.fillStyle = col; x.beginPath(); x.moveTo(10, 100); x.quadraticCurveTo(60, 20, 180, 30); x.quadraticCurveTo(270, 40, 272, 90);
    x.quadraticCurveTo(200, 132, 20, 128); x.closePath(); x.fill();
    x.fillStyle = "rgba(0,0,0,.25)"; x.beginPath(); x.ellipse(200, 70, 50, 24, 0, 0, Math.PI * 2); x.fill();
    return c;
  },
  theiere(col = "#c9c9c9") {
    const [c, x] = cnv(240);
    x.fillStyle = col; x.beginPath(); x.ellipse(120, 150, 80, 66, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(190, 140); x.quadraticCurveTo(240, 100, 236, 60); x.lineTo(226, 62); x.quadraticCurveTo(220, 110, 180, 120); x.fill();
    x.beginPath(); x.moveTo(90, 86); x.lineTo(150, 86); x.lineTo(130, 40); x.lineTo(110, 40); x.fill();
    circle(x, 120, 34, 10, col);
    x.strokeStyle = col; x.lineWidth = 12; x.beginPath(); x.arc(42, 150, 34, Math.PI / 2, Math.PI * 1.5); x.stroke();
    return c;
  },
  vinyle(label = P.jaune) {
    const [c, x] = cnv(220); circle(x, 110, 110, 106, P.noir);
    x.strokeStyle = "#333"; x.lineWidth = 2; for (let r = 40; r < 100; r += 9) { x.beginPath(); x.arc(110, 110, r, 0, TAU_); x.stroke(); }
    circle(x, 110, 110, 36, label); circle(x, 110, 110, 5, P.noir); return c;
  },
  polaroid(col = P.orange) {
    const [c, x] = cnv(200, 240); x.fillStyle = P.blanc; x.fillRect(0, 0, 200, 240);
    x.fillStyle = col; x.fillRect(14, 14, 172, 168); circle(x, 100, 80, 26, "#5a3a2a");
    x.fillStyle = "#5a3a2a"; x.beginPath(); x.roundRect(64, 108, 72, 74, [30, 30, 0, 0]); x.fill(); return c;
  },
  valise(col = P.ocre) {
    const [c, x] = cnv(260, 200); x.fillStyle = col; x.beginPath(); x.roundRect(6, 40, 248, 154, 16); x.fill();
    x.strokeStyle = P.noir; x.lineWidth = 10; x.beginPath(); x.roundRect(90, 8, 80, 40, 10); x.stroke();
    x.fillStyle = "rgba(0,0,0,.3)"; x.fillRect(60, 40, 14, 154); x.fillRect(186, 40, 14, 154);
    x.fillStyle = P.rouge; x.fillRect(110, 100, 60, 36); x.fillStyle = P.blanc; x.font = "900 18px Archivo Black, Arial Black"; x.fillText("LDN", 118, 125); return c;
  },
  bateau(col = P.bleu) {
    const [c, x] = cnv(280, 200); x.fillStyle = col; x.beginPath(); x.moveTo(10, 120); x.lineTo(270, 120); x.lineTo(230, 190); x.lineTo(50, 190); x.closePath(); x.fill();
    x.fillStyle = P.blanc; x.fillRect(10, 130, 260, 12); x.fillStyle = P.noir; x.fillRect(136, 20, 8, 100);
    x.fillStyle = P.blanc; x.beginPath(); x.moveTo(146, 24); x.lineTo(230, 110); x.lineTo(146, 110); x.closePath(); x.fill(); return c;
  },
  timbre(col = P.vert) {
    const [c, x] = cnv(180, 220); x.fillStyle = P.blanc; x.fillRect(0, 0, 180, 220);
    for (let i = 0; i < 10; i++) { circle(x, i * 19 + 4, 0, 6, "rgba(0,0,0,0)"); }
    x.fillStyle = col; x.fillRect(16, 16, 148, 188); star(x, 90, 96, 46, P.jaune);
    x.fillStyle = P.blanc; x.font = "900 22px Archivo Black, Arial Black"; x.textAlign = "center"; x.fillText("MAROC", 90, 180); return c;
  },
  pneu(col = P.jaune) {
    const [c, x] = cnv(240, 160); x.fillStyle = "#222"; x.beginPath(); x.ellipse(120, 80, 116, 76, 0, 0, TAU_); x.fill();
    x.fillStyle = col; x.beginPath(); x.ellipse(120, 70, 84, 46, 0, 0, TAU_); x.fill();
    x.fillStyle = "rgba(255,255,255,.4)"; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU_; circle(x, 120 + Math.cos(a) * 50, 70 + Math.sin(a) * 26, 7, "rgba(255,255,255,.5)"); } return c;
  },
  chapeau(col = P.ocre) {
    const [c, x] = cnv(260, 160); x.fillStyle = col; x.beginPath(); x.ellipse(130, 120, 126, 30, 0, 0, TAU_); x.fill();
    x.beginPath(); x.moveTo(70, 120); x.quadraticCurveTo(60, 20, 110, 30); x.quadraticCurveTo(130, 50, 150, 30); x.quadraticCurveTo(200, 20, 190, 120); x.closePath(); x.fill();
    x.fillStyle = P.rouge; x.fillRect(72, 96, 116, 14); return c;
  },
  cheval(col = P.rouge) {
    const [c, x] = cnv(260, 220); x.fillStyle = col; x.beginPath(); x.ellipse(120, 110, 80, 40, 0, 0, TAU_); x.fill();
    x.beginPath(); x.moveTo(170, 100); x.lineTo(210, 30); x.lineTo(250, 40); x.lineTo(240, 70); x.lineTo(200, 120); x.closePath(); x.fill();
    x.fillStyle = P.noir; x.fillRect(60, 130, 12, 50); x.fillRect(160, 130, 12, 50);
    x.strokeStyle = P.jaune; x.lineWidth = 10; x.beginPath(); x.arc(120, 90, 140, Math.PI * 0.3, Math.PI * 0.7); x.stroke(); return c;
  },
  guembri(col = "#8a5a33") {
    const [c, x] = cnv(140, 320); x.fillStyle = col; x.fillRect(62, 0, 14, 200);
    x.fillStyle = "#c58b52"; x.beginPath(); x.roundRect(14, 170, 112, 146, [50, 50, 20, 20]); x.fill();
    x.fillStyle = P.blanc; x.fillRect(30, 220, 80, 60); return c;
  },
  moto(col = P.mauve) {
    const [c, x] = cnv(320, 200); const wheel = (cx) => { circle(x, cx, 150, 44, P.noir); circle(x, cx, 150, 24, "#bbb"); };
    wheel(70); wheel(250); x.fillStyle = col; x.beginPath(); x.moveTo(70, 140); x.lineTo(130, 80); x.lineTo(220, 80); x.lineTo(250, 140); x.lineTo(180, 120); x.closePath(); x.fill();
    x.fillStyle = P.noir; x.fillRect(120, 66, 60, 14); x.strokeStyle = "#bbb"; x.lineWidth = 8; x.beginPath(); x.moveTo(220, 80); x.lineTo(240, 40); x.stroke(); return c;
  },
};
const OBJECT_NAMES = Object.keys(OBJECTS);

/* ---------- PLACEHOLDERS : portrait en calques + photos ---------- */
function labelOn(x, w, h, text) {
  x.font = "600 16px Archivo, Arial"; const tw = x.measureText(text).width;
  x.fillStyle = P.noir; x.fillRect(8, h - 34, tw + 16, 26); x.fillStyle = P.jaune; x.fillText(text, 16, h - 15);
}
const PORTRAIT_LAYERS = {
  "01-fond-natte"(W, H) { const [c, x] = cnv(W, H); x.fillStyle = x.createPattern(PATTERNS.natte(), "repeat"); x.fillRect(0, 0, W, H); return c; },
  "02-modele"(W, H) {
    const [c, x] = cnv(W, H); x.fillStyle = "#5a3a2a";
    x.beginPath(); x.ellipse(W * .5, H * .25, W * .11, H * .11, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.roundRect(W * .24, H * .36, W * .52, H * .64, [W * .22, W * .22, 0, 0]); x.fill(); return c;
  },
  "03-vetements"(W, H) {
    const [c, x] = cnv(W, H); x.fillStyle = x.createPattern(PATTERNS.pois(), "repeat");
    x.beginPath(); x.roundRect(W * .24, H * .44, W * .52, H * .56, [W * .15, W * .15, 0, 0]); x.fill(); return c;
  },
  "04-instrument"(W, H) {
    const [c, x] = cnv(W, H); x.save(); x.translate(W * .25, H * .62); x.rotate(-0.6);
    x.fillStyle = P.noir; x.fillRect(-8, -H * .32, 16, H * .3);
    x.beginPath(); x.ellipse(0, 0, W * .13, H * .11, 0, 0, Math.PI * 2); x.fillStyle = P.orange; x.fill();
    x.lineWidth = 8; x.strokeStyle = P.noir; x.stroke(); x.restore(); return c;
  },
  "05-lunettes"(W, H) { const [c, x] = cnv(W, H); x.drawImage(OBJECTS.lunettes(P.rouge), W * .37, H * .2, W * .26, W * .26 * 130 / 300); return c; },
  "06-cadre-canettes"(W, H) {
    const [c, x] = cnv(W, H); x.fillStyle = x.createPattern(PATTERNS.canettes(), "repeat"); x.fillRect(0, 0, W, H);
    x.clearRect(W * .1, W * .1, W * .8, H - W * .2); return c;
  },
};
function photoPlaceholder(i, W = 400, H = 500) {
  const r = rng(i * 99 + 7);
  const [c, x] = cnv(W, H);
  const pats = Object.values(PATTERNS);
  x.fillStyle = x.createPattern(pats[Math.floor(r() * pats.length)](), "repeat"); x.fillRect(0, 0, W, H);
  x.fillStyle = x.createPattern(pats[Math.floor(r() * pats.length)](PALETTE[i % 8], PALETTE[(i + 3) % 8]), "repeat");
  x.fillRect(W * .1, W * .1, W * .8, H - W * .2);
  x.fillStyle = ["#5a3a2a", "#2a1a12", "#8a5a3a"][i % 3];
  x.beginPath(); x.ellipse(W * .5, H * .32, W * .1, W * .12, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.roundRect(W * .3, H * .45, W * .4, H * .45, [W * .15, W * .15, 0, 0]); x.fill();
  labelOn(x, W, H, `photos / photo-${String(i).padStart(2, "0")}`);
  return c;
}

/* ---------- Texture du kaléidoscope (1024², composite de motifs + objets) ---------- */
function kaleidoTexture() {
  const S = 1024, [c, x] = cnv(S), r = rng(42);
  const pats = TEXTURE_LIST.map((f) => f());
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    x.fillStyle = x.createPattern(pats[(i * 4 + j) % pats.length], "repeat"); x.fillRect(i * 256, j * 256, 256, 256);
  }
  for (let k = 0; k < 60; k++) {
    const name = OBJECT_NAMES[Math.floor(r() * OBJECT_NAMES.length)];
    const o = OBJECTS[name](PALETTE[Math.floor(r() * 8)]);
    const s = 0.4 + r() * 0.8;
    x.save(); x.translate(r() * S, r() * S); x.rotate(r() * 6.28);
    x.drawImage(o, -o.width * s / 2, -o.height * s / 2, o.width * s, o.height * s); x.restore();
  }
  return c;
}
