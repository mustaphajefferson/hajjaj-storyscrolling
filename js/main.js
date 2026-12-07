/* =========================================================
   Hassan Hajjaj — My Rock Stars · V2 « collage psychédélique »
   Un monde 2D géant (PixiJS) que la caméra traverse au scroll,
   sur un fond kaléidoscope WebGL. Tout reste animé en idle.
   ========================================================= */

const BILLETTERIE = "https://philharmoniedeparis.fr/fr/musee-de-la-musique";
const EXT = ["webp", "png", "jpg"];
const TAU = Math.PI * 2;

/* ---------- STATIONS : les moments du parcours de Hajjaj ----------
   x, y = position dans le monde ; r = rotation (radians) ; s = échelle du contenu.
   La caméra arrive avec la même rotation et un zoom de 1/s : la station apparaît droite, à taille écran.
   Chaque station : fond à motif + cadre d'objets + visuel central (4:5) + étagères d'objets + 1 mot.
   Fichiers : assets/stations/<id>/fond, visuel, avant (voir README). */
const ST = {
  accueil: { label: "Accueil", x: 0, y: -1300, r: 0, s: 1 },
  "01-larache": { label: "Larache", x: 2300, y: -300, r: -0.3, s: 1, word: "LARACHE · 1961",
    pattern: () => PATTERNS.zellige(P.blanc, P.ciel, P.bleu), frame: ["bateau", [P.bleu, P.blanc]],
    shelves: [["cheval", P.rouge], ["chapeau", P.ocre], ["polaroid", P.ciel]], visuel: [P.bleu, P.blanc] },
  "02-depart": { label: "Le départ", x: 3400, y: 1800, r: 1.2, s: 1, word: "LE DÉPART",
    pattern: () => PATTERNS.rayures([P.rouge, P.blanc, P.bleu, P.blanc]), frame: ["timbre", [P.vert, P.rouge, P.bleu]],
    shelves: [["valise", P.ocre], ["timbre", P.rouge], ["bateau", P.blanc]], visuel: [P.rouge, P.bleu] },
  "03-londres": { label: "Londres", x: 2200, y: 3700, r: 2.3, s: 1, word: "LONDRES · 80s",
    pattern: () => PATTERNS.chevrons([P.noir, P.jaune, P.rouge, P.vert]), frame: ["vinyle", [P.jaune, P.rouge, P.vert]],
    shelves: [["enceinte", P.noir], ["vinyle", P.fuchsia], ["polaroid", P.orange]], visuel: [P.noir, P.jaune] },
  "04-mode": { label: "La mode", x: 0, y: 4400, r: 3.1, s: 1, word: "R.A.P.",
    pattern: () => PATTERNS.monogram(), frame: ["logo", [P.rouge, P.noir, P.bleu]],
    shelves: [["babouche", P.jaune], ["lunettes", P.fuchsia], ["logo", P.vert]], visuel: [P.brun, P.or] },
  "05-andy-wahloo": { label: "Andy Wahloo", x: -2200, y: 3600, r: 3.9, s: 1, word: "ANDY WAHLOO",
    pattern: () => PATTERNS.canettes(), frame: ["canette", [P.rouge, P.orange, P.vertBoite]],
    shelves: [["caisse", P.rouge], ["pneu", P.jaune], ["theiere", "#c9c9c9"]], visuel: [P.rouge, P.orange] },
  "06-kesh-angels": { label: "Kesh Angels", x: -3300, y: 1500, r: 4.7, s: 1, word: "KESH ANGELS",
    pattern: () => PATTERNS.pois(P.fuchsia, P.blanc), frame: ["fleur", [P.jaune, P.vert, P.orange]],
    shelves: [["moto", P.mauve], ["babouche", P.rouge], ["lunettes", P.blanc]], visuel: [P.mauve, P.rouge] },
  "07-studio": { label: "Le studio", x: -2200, y: -500, r: 5.4, s: 1, word: "LE STUDIO",
    pattern: () => PATTERNS.natte(), frame: ["canette", [P.rouge, P.bleu, P.vertBoite]],
    shelves: [["lunettes", P.fuchsia], ["etoile", P.jaune], ["canette", P.orange]], portrait: true },
  "08-musique": { label: "La musique", x: -900, y: -2300, r: 6.0, s: 0.07, word: "GNAWA · ACID ARAB",
    pattern: () => PATTERNS.rayures(["#2C6FB7", "#1E8C45", "#151515", "#C0262D", "#F2C200", "#8E5BA8"]), frame: ["enceinte", [P.noir]],
    shelves: [["guembri", "#8a5a33"], ["vinyle", P.jaune], ["enceinte", P.noir]], visuel: [P.noir, P.vert], beat: true },
  "09-my-rock-stars": { label: "My Rock Stars", x: 0, y: 1300, r: TAU, s: 9 }, // vue d'ensemble : zoom 0.11
};

/* ================= utilitaires ================= */
const R = rng(2026);
const rand = (a, b) => a + R() * (b - a);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const hex = (c) => parseInt(c.slice(1), 16);

function loadImage(base) {
  return new Promise((resolve) => {
    let i = 0;
    const next = () => {
      if (i >= EXT.length) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { i++; next(); };
      img.src = `${base}.${EXT[i]}`;
    };
    next();
  });
}
function texFrom(source) {
  try { return new PIXI.Texture({ source: new PIXI.ImageSource({ resource: source, autoGenerateMipmaps: true }) }); }
  catch (e) { return PIXI.Texture.from(source); }
}

/* ---------- registre des textures (pour remplacer les provisoires par les vrais fichiers) ---------- */
const REG = new Map(); // clé → { tex, asset, users: [{ obj, w, h, tiling }] }
function texture(key, asset, make) {
  if (!REG.has(key)) REG.set(key, { tex: texFrom(make()), asset, users: [] });
  return REG.get(key);
}
async function swapAssets() {
  const byAsset = new Map();
  REG.forEach((e) => { if (!byAsset.has(e.asset)) byAsset.set(e.asset, []); byAsset.get(e.asset).push(e); });
  await Promise.all([...byAsset].map(async ([asset, entries]) => {
    const img = await loadImage(asset);
    if (!img) return;
    const t = texFrom(img);
    entries.forEach((e) => {
      e.tex = t;
      e.users.forEach((u) => {
        u.obj.texture = t;
        if (!u.tiling) { u.obj.width = u.w; u.obj.height = u.w * (img.height / img.width); }
      });
    });
  }));
}

/* ---------- étiquettes (touche T) ---------- */
const TAGS = [];
function tag(parent, text, x = 0, y = 0, scale = 1) {
  const c = new PIXI.Container();
  const t = new PIXI.Text({ text, style: { fontFamily: "Archivo, Arial", fontWeight: "600", fontSize: 14, fill: "#FFD400" } });
  const g = new PIXI.Graphics().rect(-4, -3, t.width + 8, t.height + 6).fill("#151515");
  c.addChild(g, t); c.position.set(x, y); c.scale.set(scale); c.visible = false;
  parent.addChild(c); TAGS.push(c);
}
addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "t") TAGS.forEach((t) => (t.visible = !t.visible)); });

/* ================= briques du collage ================= */
const IDLE = [];
const idle = (target, vars) => IDLE.push(gsap.to(target, { repeat: -1, yoyo: true, ease: "sine.inOut", ...vars }));

// tuile de motif (rectangle)
function tile(parent, n, w, h, x, y, rot = 0, opts = {}) {
  const id = String(n).padStart(2, "0");
  const e = texture(`tex:${id}`, `assets/textures/texture-${id}`, TEXTURE_LIST[(n - 1) % TEXTURE_LIST.length]);
  const ts = new PIXI.TilingSprite({ texture: e.tex, width: w, height: h });
  ts.anchor.set(0.5); ts.position.set(x, y); ts.rotation = rot; ts.tileScale.set(opts.scale ?? rand(0.6, 1.3));
  e.users.push({ obj: ts, tiling: true });
  parent.addChild(ts);
  if (opts.drift !== false) gsap.to(ts.tilePosition, { x: `+=${pick([-256, 256])}`, y: `+=${pick([-256, 0, 256])}`, duration: rand(14, 30), ease: "none", repeat: -1 });
  tag(parent, `textures / texture-${id}`, x - w / 2 + 10, y - h / 2 + 10);
  return ts;
}
// disque de motif
function disc(parent, n, r, x, y) {
  const c = new PIXI.Container(); c.position.set(x, y);
  const ts = tile(c, n, r * 2, r * 2, 0, 0, 0);
  const m = new PIXI.Graphics().circle(0, 0, r).fill(0xffffff);
  c.addChild(m); ts.mask = m;
  parent.addChild(c);
  gsap.to(c, { rotation: pick([TAU, -TAU]), duration: rand(30, 70), ease: "none", repeat: -1 });
  return c;
}
// objet découpé (canette, lunettes…). Retourne un conteneur à animer.
function obj(parent, name, color, w, x, y, rot = 0) {
  const e = texture(`obj:${name}:${color}`, `assets/objets/${name}`, () => OBJECTS[name](color));
  const s = new PIXI.Sprite(e.tex); s.anchor.set(0.5);
  s.width = w; s.height = w * (e.tex.height / e.tex.width);
  e.users.push({ obj: s, w });
  const c = new PIXI.Container(); c.position.set(x, y); c.rotation = rot; c.addChild(s);
  parent.addChild(c);
  return c;
}
// photo de Hajjaj (placeholder 4:5)
function photo(parent, i, w, x, y, rot = 0) {
  const id = String(i).padStart(2, "0");
  const e = texture(`photo:${id}`, `assets/photos/photo-${id}`, () => photoPlaceholder(i));
  const s = new PIXI.Sprite(e.tex); s.anchor.set(0.5); s.width = w; s.height = w * 1.25;
  e.users.push({ obj: s, w });
  const c = new PIXI.Container(); c.position.set(x, y); c.rotation = rot;
  const shadow = new PIXI.Graphics().rect(-w / 2 + 14, -w * 0.625 + 14, w, w * 1.25).fill({ color: 0x151515, alpha: 0.6 });
  c.addChild(shadow, s); parent.addChild(c);
  return c;
}
// sticker de texte
function sticker(parent, text, x, y, o = {}) {
  const c = new PIXI.Container(); c.position.set(x, y); c.rotation = o.rot ?? 0;
  const t = new PIXI.Text({ text, style: {
    fontFamily: o.font ?? "Archivo Black, Arial Black", fontSize: o.size ?? 90, fill: o.fill ?? "#FFD400",
    stroke: { color: "#151515", width: o.stroke ?? 10, join: "round" }, align: "center", lineHeight: (o.size ?? 90) * 0.92,
    dropShadow: { color: "#151515", distance: (o.size ?? 90) * 0.08, angle: Math.PI / 4, blur: 0, alpha: 1 },
  } });
  t.anchor.set(0.5);
  if (o.bg) {
    const pad = (o.size ?? 90) * 0.3;
    c.addChild(new PIXI.Graphics().rect(-t.width / 2 - pad, -t.height / 2 - pad * 0.6, t.width + pad * 2, t.height + pad * 1.2).fill(o.bg));
  }
  c.addChild(t); parent.addChild(c);
  idle(c, { rotation: c.rotation + rand(-0.05, 0.05), y: y + rand(-12, 12), duration: rand(2.5, 4) });
  return c;
}
// mandala : anneaux d'objets qui tournent en sens inverse
function mandala(parent, x, y, rings, centerTex) {
  const m = new PIXI.Container(); m.position.set(x, y); parent.addChild(m);
  rings.forEach((ring, k) => {
    const rc = new PIXI.Container(); m.addChild(rc);
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * TAU;
      const col = ring.colors[i % ring.colors.length];
      const o = obj(rc, ring.obj, col, ring.size, Math.cos(a) * ring.r, Math.sin(a) * ring.r, a + Math.PI / 2);
      if (ring.wobble) idle(o.scale, { x: 1.15, y: 1.15, duration: 0.3, delay: (i % 2) * 0.3 });
    }
    gsap.to(rc, { rotation: k % 2 ? -TAU : TAU, duration: ring.speed, ease: "none", repeat: -1 });
  });
  if (centerTex) disc(m, centerTex.n, centerTex.r, 0, 0);
  return m;
}

/* ================= construction du monde ================= */
let app, world;
const station = {};
const portraitLayers = [];

function buildWorld() {
  world = new PIXI.Container();
  app.stage.addChild(world);

  /* ---- 1. remplissage : collage dense sur tout le monde ---- */
  const filler = new PIXI.Container(); world.addChild(filler);
  const BX = [-4300, 4500], BY = [-3000, 5500];
  for (let i = 0; i < 90; i++) {
    const w = rand(220, 760), h = rand(180, 620);
    const t = tile(filler, 1 + Math.floor(R() * 14), w, h, rand(...BX), rand(...BY), rand(-0.6, 0.6));
    idle(t, { rotation: t.rotation + rand(-0.12, 0.12), duration: rand(5, 11) });
  }
  for (let i = 0; i < 20; i++) disc(filler, 1 + Math.floor(R() * 14), rand(90, 260), rand(...BX), rand(...BY));
  for (let i = 0; i < 150; i++) {
    const name = pick(OBJECT_NAMES);
    const o = obj(filler, name, pick(PALETTE), rand(70, 230), rand(...BX), rand(...BY), rand(0, TAU));
    if (R() < 0.5) gsap.to(o, { rotation: o.rotation + pick([TAU, -TAU]), duration: rand(18, 50), ease: "none", repeat: -1 });
    idle(o, { y: o.y + rand(-40, 40), x: o.x + rand(-25, 25), duration: rand(2.5, 6) });
  }
  for (let i = 1; i <= 14; i++) {
    const p = photo(filler, i, rand(260, 380), rand(...BX), rand(...BY), rand(-0.4, 0.4));
    idle(p, { rotation: p.rotation + rand(-0.06, 0.06), duration: rand(3, 6) });
  }
  for (let i = 0; i < 6; i++) {
    const cols = [pick(PALETTE), pick(PALETTE)];
    mandala(filler, rand(...BX), rand(...BY), [
      { obj: pick(OBJECT_NAMES), n: 12, r: 230, size: 90, colors: cols, speed: rand(30, 60) },
      { obj: pick(OBJECT_NAMES), n: 8, r: 130, size: 70, colors: cols.reverse(), speed: rand(20, 40) },
    ], { n: 1 + Math.floor(R() * 14), r: 70 });
  }

  /* ---- 2. stations ---- */
  for (const [id, s] of Object.entries(ST)) {
    const c = new PIXI.Container(); c.position.set(s.x, s.y); c.rotation = s.r; c.scale.set(s.s);
    station[id] = c;
  }

  // ACCUEIL : grand mandala d'objets + titre de l'expo (seule page avec du texte)
  const A = station.accueil; world.addChild(A);
  mandala(A, 0, 0, [
    { obj: "canette", n: 22, r: 600, size: 105, colors: [P.rouge, P.orange, P.vertBoite], speed: 80 },
    { obj: "etoile", n: 18, r: 470, size: 80, colors: [P.jaune, P.blanc], speed: 55 },
    { obj: "lunettes", n: 12, r: 350, size: 130, colors: [P.fuchsia, P.bleu], speed: 40 },
    { obj: "fleur", n: 10, r: 230, size: 80, colors: [P.turq, P.orange], speed: 28 },
  ], { n: 1, r: 150 });
  sticker(A, "حسن حجاج", 0, -170, { font: "Reem Kufi, sans-serif", size: 60, fill: "#F4F2EE", stroke: 8 });
  sticker(A, "HASSAN\nHAJJAJ", 0, -10, { size: 140 });
  sticker(A, "MY ROCK STARS", 0, 150, { size: 38, fill: "#F4F2EE", stroke: 0, bg: "#151515", rot: -0.06 });
  sticker(A, "Musée de la musique · Philharmonie de Paris\n22.09.2026 → 25.04.2027", 0, 250, { size: 24, fill: "#151515", stroke: 0, bg: "#FFD400", rot: 0.03 });

  // STATIONS 1 → 8
  Object.entries(ST).forEach(([id, s], n) => { if (s.word) buildStation(id, s, n); });

  // un mandala-portail : on plonge dans son cœur pour atteindre la musique
  const M8 = ST["08-musique"];
  const portal = new PIXI.Container(); portal.position.set(M8.x, M8.y); world.addChildAt(portal, world.getChildIndex(station["08-musique"]));
  mandala(portal, 0, 0, [
    { obj: "vinyle", n: 16, r: 640, size: 140, colors: [P.jaune, P.fuchsia, P.vert], speed: 60 },
    { obj: "lunettes", n: 14, r: 480, size: 130, colors: [P.fuchsia, P.jaune, P.bleu], speed: 45 },
    { obj: "etoile", n: 16, r: 350, size: 70, colors: [P.jaune], speed: 32 },
    { obj: "enceinte", n: 10, r: 240, size: 60, colors: [P.noir], speed: 24, wobble: true },
  ]);
  disc(portal, 13, 175, 0, 0);
  portal.addChild(new PIXI.Graphics().circle(0, 0, 110).fill("#151515"));

  // MY ROCK STARS : le titre géant de la vue d'ensemble
  const W = station["09-my-rock-stars"]; world.addChild(W);
  sticker(W, "MY ROCK STARS", 0, -30, { size: 100 });
  sticker(W, "2019 · 1440", 0, 80, { size: 36, fill: "#151515", stroke: 0, bg: "#F4F2EE" });
}

/* Une station = une composition « à la Hajjaj » en 3 profondeurs (parallaxe souris) */
const PARALLAX = [];
function buildStation(id, s, n) {
  const root = station[id]; world.addChild(root);
  const W = 1700, H = 1050, flip = n % 2 ? -1 : 1;
  const fond = new PIXI.Container(), mid = new PIXI.Container(), avant = new PIXI.Container();
  root.addChild(fond, mid, avant);
  PARALLAX.push([fond, 0.25], [mid, 0.6], [avant, 1.1]);

  // fond : motif plein cadre (remplaçable par assets/stations/<id>/fond)
  const fe = texture(`st:${id}:fond`, `assets/stations/${id}/fond`, () => {
    const [c, x] = cnv(W, H); x.fillStyle = x.createPattern(s.pattern(), "repeat"); x.fillRect(0, 0, W, H); return c;
  });
  const fs = new PIXI.Sprite(fe.tex); fs.anchor.set(0.5); fs.width = W + 200; fs.height = H + 140; fe.users.push({ obj: fs, w: W + 200 });
  fond.addChild(fs); tag(fond, `stations / ${id} / fond`, -W / 2 + 10, -H / 2 + 10);
  idle(fs, { x: rand(-30, 30), y: rand(-20, 20), rotation: rand(-0.02, 0.02), duration: rand(6, 9) });

  // visuel central 4:5 + cadre d'objets répétés (signature Hajjaj)
  const VW = 380, VH = 475, vx = -330 * flip, vy = -40;
  const [fobj, fcols] = s.frame;
  const step = 70, cols = Math.round((VW + 120) / step), rows = Math.round((VH + 120) / step);
  const frameObjs = [];
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
    if (i > 0 && i < cols && j > 0 && j < rows) continue;
    const o = obj(mid, fobj, fcols[(i + j) % fcols.length], 58, vx - (cols * step) / 2 + i * step, vy - (rows * step) / 2 + j * step);
    frameObjs.push(o);
  }
  gsap.to(frameObjs, { rotation: 0.25, duration: 0.9, ease: "sine.inOut", stagger: { each: 0.04, repeat: -1, yoyo: true } });
  mid.addChild(new PIXI.Graphics().rect(vx - VW / 2 - 6, vy - VH / 2 - 6, VW + 12, VH + 12).fill("#151515"));
  if (s.portrait) {
    // le studio : le portrait en 6 calques, éclatés, qui se rassemblent à l'arrivée
    Object.keys(PORTRAIT_LAYERS).forEach((name, i) => {
      const e = texture(`portrait:${name}`, `assets/portrait/${name}`, () => PORTRAIT_LAYERS[name](VW * 2, VH * 2));
      const sp = new PIXI.Sprite(e.tex); sp.anchor.set(0.5); sp.width = VW; sp.height = VH; e.users.push({ obj: sp, w: VW });
      const c = new PIXI.Container(); c.addChild(sp); c.position.set(vx, vy); mid.addChild(c);
      const a = (i / 6) * TAU + 0.4;
      c.home = { x: vx, y: vy };
      c.explode = { x: vx + Math.cos(a) * rand(380, 520), y: vy + Math.sin(a) * rand(240, 340), rotation: rand(-0.6, 0.6), scale: rand(0.5, 0.8) };
      c.position.set(c.explode.x, c.explode.y); c.rotation = c.explode.rotation; c.scale.set(c.explode.scale);
      tag(c, `portrait / ${name}`, -VW / 2 + 8, VH / 2 - 30);
      portraitLayers.push(c);
    });
  } else {
    const ve = texture(`st:${id}:visuel`, `assets/stations/${id}/visuel`, () => {
      const [c, x] = cnv(VW * 2, VH * 2);
      x.fillStyle = x.createPattern(PATTERNS.pois(s.visuel[0], s.visuel[1]), "repeat"); x.fillRect(0, 0, VW * 2, VH * 2);
      x.fillStyle = "#5a3a2a"; x.beginPath(); x.ellipse(VW, VH * .62, VW * .2, VW * .24, 0, 0, TAU); x.fill();
      x.beginPath(); x.roundRect(VW * .6, VH * .9, VW * .8, VH * 1.1, [VW * .3, VW * .3, 0, 0]); x.fill();
      return c;
    });
    const vs = new PIXI.Sprite(ve.tex); vs.anchor.set(0.5); vs.width = VW; vs.height = VH; vs.position.set(vx, vy); ve.users.push({ obj: vs, w: VW });
    mid.addChild(vs); tag(mid, `stations / ${id} / visuel`, vx - VW / 2 + 8, vy + VH / 2 - 30);
    idle(vs.scale, { x: vs.scale.x * 1.03, y: vs.scale.y * 1.03, duration: 2.4 });
  }

  // étagères d'objets du quotidien, répétés comme dans ses installations
  const shX = 360 * flip, shelfW = 640;
  s.shelves.forEach(([name, col], k) => {
    const y = -300 + k * 230;
    mid.addChild(new PIXI.Graphics().rect(shX - shelfW / 2, y + 62, shelfW, 18).fill("#F4F2EE").rect(shX - shelfW / 2, y + 80, shelfW, 8).fill("#151515"));
    for (let i = 0; i < 5; i++) {
      const o = obj(mid, name, i % 2 ? col : pick(PALETTE), 105, shX - shelfW / 2 + 64 + i * 128, y);
      idle(o, { y: y - rand(6, 16), rotation: rand(-0.08, 0.08), duration: rand(0.6, 1.4), delay: i * 0.1 });
      if (s.beat) idle(o.scale, { x: 1.14, y: 1.14, duration: 0.3 });
    }
  });

  // premier plan : objets qui débordent du cadre (remplaçable par assets/stations/<id>/avant)
  const ae = texture(`st:${id}:avant`, `assets/stations/${id}/avant`, () => cnv(4)[0]);
  const as = new PIXI.Sprite(ae.tex); as.anchor.set(0.5); as.width = W; as.height = H; ae.users.push({ obj: as, w: W });
  avant.addChild(as);
  for (let i = 0; i < 5; i++) {
    const [name] = pick(s.shelves);
    const o = obj(avant, name, pick(PALETTE), rand(150, 230), pick([-1, 1]) * rand(650, 900), rand(-520, 520), rand(0, TAU));
    gsap.to(o, { rotation: o.rotation + pick([TAU, -TAU]), duration: rand(14, 30), ease: "none", repeat: -1 });
  }
  tag(avant, `stations / ${id} / avant (premier plan)`, -W / 2 + 10, H / 2 - 34);

  // un seul mot : le lieu et/ou la date
  sticker(avant, s.word, -330 * flip, 330, { size: s.word.length > 12 ? 52 : 64, rot: rand(-0.06, 0.06) });
}

/* ================= caméra ================= */
const cam = { x: 0, y: 0, r: 0, lz: 0 }; // lz = log(zoom), pour un zoom à vitesse constante
const camAt = (st, extra = {}) => ({ x: st.x, y: st.y, r: st.r, lz: Math.log(1 / st.s), ...extra });

function buildTimeline() {
  Object.assign(cam, camAt(ST.accueil));
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, paused: true });
  const go = (to, d = 1.4, ease = "power2.inOut") => tl.to(cam, { ...to, duration: d, ease });
  const hold = (d = 1.2) => tl.to(cam, { r: `+=${0.04}`, x: `+=${30}`, duration: d, ease: "none" });
  const k = kaleido.state;

  // trajets entre stations : chacun différent (diagonale, bascule, virage, plongée…)
  const ids = Object.keys(ST);
  const vias = {
    "01-larache": { x: 1300, y: -1500, r: -0.15, lz: Math.log(0.5) },
    "02-depart": { x: 3500, y: 500, r: 0.5, lz: Math.log(0.42) },
    "03-londres": { x: 3300, y: 3200, r: 1.8, lz: Math.log(0.5) },
    "04-mode": { x: 1100, y: 4700, r: 2.9, lz: Math.log(0.38) },
    "05-andy-wahloo": { x: -1000, y: 4500, r: 3.4, lz: Math.log(0.45) },
    "06-kesh-angels": { x: -3600, y: 2700, r: 4.4, lz: Math.log(0.5) },
    "07-studio": { x: -3200, y: 300, r: 5.0, lz: Math.log(0.42) },
    "08-musique": { x: -1500, y: -1600, r: 5.7, lz: Math.log(0.6) },
  };
  ids.forEach((id) => {
    if (id === "accueil") { tl.addLabel(id); hold(1.4); return; }
    if (vias[id]) go(vias[id], 1.1, "power1.in");
    tl.addLabel(id);
    if (id === "08-musique") go(camAt(ST[id]), 2.4, "power2.inOut");           // plongée dans le mandala
    else if (id === "09-my-rock-stars") go(camAt(ST[id]), 3.2, "power2.inOut"); // on ressort de tout
    else go(camAt(ST[id]), 1.2, "power2.out");
    if (id === "07-studio") {
      tl.to(portraitLayers, { x: (i, l) => l.home.x, y: (i, l) => l.home.y, rotation: 0, duration: 1, ease: "power3.out", stagger: 0.06 }, "<0.2");
      tl.to(portraitLayers.map((l) => l.scale), { x: 1, y: 1, duration: 1, ease: "power3.out", stagger: 0.06 }, "<");
      hold(1.6);
      tl.to(portraitLayers, { x: (i, l) => l.explode.x, y: (i, l) => l.explode.y, rotation: (i, l) => l.explode.rotation, duration: 1, ease: "power2.in", stagger: 0.04 });
    } else hold(id === "09-my-rock-stars" ? 1.4 : 1.3);
  });
  // → final
  tl.addLabel("final");
  const fin = document.getElementById("final");
  tl.to(fin, { opacity: 1, duration: 1, ease: "none", onUpdate() { fin.classList.toggle("on", gsap.getProperty(fin, "opacity") > 0.02); } });
  tl.to({}, { duration: 0.6 });

  // le kaléidoscope change d'humeur au fil du voyage
  const D = tl.duration();
  tl.fromTo(k, { hue: 0, zoom: 1.2, offsetX: 0 }, { hue: TAU * 1.5, zoom: 2.6, offsetX: 3, duration: D, ease: "none" }, 0);
  tl.fromTo(k, { segments: 8 }, { segments: 16, duration: D * 0.5, ease: "none", yoyo: true, repeat: 1 }, 0);
  return tl;
}

/* ================= lancement ================= */
(async function init() {
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // polices (les motifs dessinent du texte)
  await Promise.race([
    Promise.all(['400 80px "Archivo Black"', '600 40px "Reem Kufi"', '600 14px "Archivo"'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2000)),
  ]);

  app = new PIXI.Application();
  await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true });
  document.getElementById("world-root").appendChild(app.canvas);

  // kaléidoscope : texture générée, ou assets/textures/kaleido si présent
  kaleido.setTexture(kaleidoTexture());
  loadImage("assets/textures/kaleido").then((img) => img && kaleido.setTexture(img));

  buildWorld();
  swapAssets();

  // cadre vide du final
  const frame = document.getElementById("empty-frame");
  frame.style.backgroundImage = `url(${PATTERNS.canettes().toDataURL()})`;
  loadImage("assets/final/cadre-vide").then((img) => { if (img) { frame.style.backgroundImage = `url(${img.src})`; frame.style.backgroundSize = "100% 100%"; } });
  document.getElementById("cta").href = BILLETTERIE;

  // scroll fluide
  const lenis = new Lenis({ lerp: 0.07, smoothWheel: !reduce });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const tl = buildTimeline();
  const st = ScrollTrigger.create({ trigger: "#scroll-space", start: "top top", end: "bottom bottom", scrub: 1.2, animation: tl });
  gsap.to(".progress span", { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#scroll-space", start: "top top", end: "bottom bottom", scrub: true } });

  // chapitres
  const nav = document.getElementById("chapters");
  const chapters = [...Object.entries(ST).map(([id, s]) => [id, s.label]), ["final", "À ton tour"]];
  const links = chapters.map(([id, label]) => {
    const a = document.createElement("a"); a.href = "#"; a.dataset.label = label; nav.appendChild(a);
    const p = tl.labels[id] / tl.duration();
    a.onclick = (e) => { e.preventDefault(); lenis.scrollTo(st.start + p * (st.end - st.start) + 2, { duration: 3 }); };
    return [a, p];
  });

  // vitesse de scroll → le kaléidoscope s'emballe
  let vel = 0;
  lenis.on("scroll", (e) => { vel = e.velocity; });

  // souris → la caméra suit légèrement
  const mouse = { x: 0, y: 0 }, m = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

  const hint = document.getElementById("hint");
  let time = 0, speed = 1;
  app.ticker.add((tk) => {
    const dt = tk.deltaMS / 1000; time += dt;
    m.x += (mouse.x - m.x) * 0.05; m.y += (mouse.y - m.y) * 0.05;
    const z = Math.exp(cam.lz);
    const sway = reduce ? 0 : 1;
    // caméra : position + respiration permanente + souris
    world.pivot.set(
      cam.x + (Math.sin(time * 0.33) * 22 + m.x * 90) * sway / z,
      cam.y + (Math.cos(time * 0.27) * 16 + m.y * 70) * sway / z
    );
    world.position.set(app.screen.width / 2, app.screen.height / 2);
    world.scale.set(z);
    world.rotation = -(cam.r + (Math.sin(time * 0.21) * 0.025 + m.x * 0.04) * sway);
    // parallaxe des 3 profondeurs de chaque station
    PARALLAX.forEach(([c, d]) => c.position.set(m.x * d * 80 * sway, m.y * d * 60 * sway));
    // kaléidoscope
    speed += (1 + Math.min(Math.abs(vel) * 0.12, 6) - speed) * 0.08;
    kaleido.state.speed = reduce ? 0.2 : speed;
    kaleido.state.pulse = Math.max(0, Math.sin(time * Math.PI * (100 / 60))) ** 8; // battement à 100 bpm
    kaleido.render(dt);
    // interface
    const prog = tl.progress();
    links.forEach(([a, p], i) => a.classList.toggle("active", prog >= p - 0.001 && (i === links.length - 1 || prog < links[i + 1][1] - 0.001)));
    hint.style.opacity = prog > 0.01 ? 0 : 1;
  });

  if (reduce) IDLE.forEach((t) => t.timeScale(0.2));
  window.__hajjaj = { app, tl, st, cam, lenis };
})();
