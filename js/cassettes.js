/* Page « cassettes » : reconstruction maison de la mise en scène de bizar.ro (observée en vidéo).
   Une colonne infinie de cassettes en spirale, noir et blanc, parcourue au scroll avec inertie ;
   un halo de lumière qui se promène ; un filtre plein écran (gris, contraste, grain, pixels arrachés,
   traînées de vitesse) ; au survol, une carte « projet » avec mosaïque de pixels, cotes et orbites ;
   au clic, la cassette sort de la pile et sa boucle (provisoire) se lance.
   Tout est dessiné en code : pas de modèle 3D, pas d'asset du site d'origine. */
import * as THREE from "three";
import { audio, boucle } from "./musique.js";

/* ---------- contenu (provisoire) ---------- */
const PISTES = [
  { titre: "Gnawa", qui: "Mehdi Nassouli", an: "2019", img: "mehdi-nassouli", style: "gnawa" },
  { titre: "Rock steady", qui: "Lee Scratch Perry", an: "2019", img: "lee-scratch-perry", style: "dub" },
  { titre: "Rock el Casbah", qui: "Rachid Taha", an: "2011", img: "rachid-taha", style: "acid" },
  { titre: "Dimanche à Bamako", qui: "Mariam & Amadou", an: "2017", img: "mariam-amadou", style: "chaabi" },
  { titre: "Hip-hop", qui: "Tierra Whack", an: "2019", img: "tierra-whack", style: "hiphop" },
  { titre: "Chaâbi", qui: "Souad Massi", an: "2018", img: "souad-massi", style: "chaabi" },
  { titre: "Blufunk", qui: "Keziah Jones", an: "2011", img: "keziah-jones", style: "hiphop" },
  { titre: "Guembri", qui: "Yakut", an: "2015", img: "yakut", style: "gnawa" },
  { titre: "Tbel", qui: "Khadija Ouarzazia", an: "2015", img: "tbel", style: "gnawa" },
  { titre: "Caravane", qui: "Venus Bushfires", an: "2011", img: "caravane", style: "dub" },
  { titre: "Pop", qui: "Billie Eilish", an: "2019", img: "billie-eilish", style: "hiphop" },
  { titre: "Tokyo", qui: "Maïa Barouh", an: "2023", img: "maia-barouh", style: "acid" },
  { titre: "Kente", qui: "Hassan Hajjaj", an: "2023", img: "kente", style: "dub" },
  { titre: "Lila", qui: "Gnawa de Marrakech", an: "2015", img: "gnawa-assis", style: "gnawa" },
];

/* ---------- utilitaires ---------- */
let graine = 9;
const r = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const amorti = (k, dt) => 1 - Math.exp(-k * dt);

/* ---------- rendu ---------- */
const gl = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: "high-performance" });
const DPR = Math.min(devicePixelRatio || 1, 1.6);
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40);
camera.position.set(0, 0.32, 2.05);

/* ---------- la cassette (géométries et matières partagées) ---------- */
const W = 1.0, H = 0.63, EP = 0.1, BV = 0.008;
function contour(w, h, rc) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + rc, y); s.lineTo(x + w - rc, y); s.quadraticCurveTo(x + w, y, x + w, y + rc);
  s.lineTo(x + w, y + h - rc); s.quadraticCurveTo(x + w, y + h, x + w - rc, y + h);
  s.lineTo(x + rc, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rc); s.lineTo(x, y + rc); s.quadraticCurveTo(x, y, x + rc, y);
  return s;
}
const geoCoque = new THREE.ExtrudeGeometry(contour(W, H, 0.03), { depth: EP, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 2, curveSegments: 6 });
geoCoque.translate(0, 0, -EP / 2);
const geoAretes = new THREE.EdgesGeometry(geoCoque, 25);
// trapèze du bas (sur les deux faces), plus épais
const trap = new THREE.Shape(); trap.moveTo(-0.33, -H / 2); trap.lineTo(0.33, -H / 2); trap.lineTo(0.27, -H / 2 + 0.14); trap.lineTo(-0.27, -H / 2 + 0.14); trap.closePath();
const geoTrap = new THREE.ExtrudeGeometry(trap, { depth: EP + 0.03, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
geoTrap.translate(0, 0.002, -(EP + 0.03) / 2);
const geoEtiquette = new THREE.PlaneGeometry(W - 0.07, H - 0.2);
const geoBobine = new THREE.CylinderGeometry(1, 1, 0.012, 40); geoBobine.rotateX(Math.PI / 2);
const geoMoyeu = (() => {          // moyeu blanc à 6 dents
  const s = new THREE.Shape(); s.absarc(0, 0, 0.05, 0, Math.PI * 2, false);
  const trou = new THREE.Path(); const N = 12;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, rr = i % 2 ? 0.022 : 0.03; i ? trou.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : trou.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.holes.push(trou);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -0.035); return g;
})();
const geoVis = new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12); geoVis.rotateX(Math.PI / 2);
const geoFenetre = new THREE.BoxGeometry(0.045, 0.03, 0.09);
const geoGalet = new THREE.CylinderGeometry(0.014, 0.014, 0.08, 12); geoGalet.rotateX(Math.PI / 2);

const matCoque = new THREE.MeshStandardMaterial({ color: 0x3c3c3c, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
const matAretes = new THREE.LineBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.6 });
const matTrap = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
const matBande = new THREE.MeshStandardMaterial({ color: 0x24160d, roughness: 0.42, metalness: 0.35 });
const matBlanc = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.4 });
const matVis = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.25, metalness: 0.9 });

/* ---------- étiquettes (canvas) : trois familles, marques inventées ---------- */
function etiquette(P, i) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d");
  const fam = i % 3;
  if (fam === 0) {             // blanche rayée
    x.fillStyle = "#e9e9e6"; x.fillRect(0, 0, 1024, 512);
    x.strokeStyle = "rgba(0,0,0,0.09)"; x.lineWidth = 3; for (let k = -512; k < 1024; k += 14) { x.beginPath(); x.moveTo(k, 512); x.lineTo(k + 512, 0); x.stroke(); }
    x.fillStyle = "#161616"; x.font = "900 64px Manrope"; x.fillText("HAJJAJ", 48, 92);
    x.font = "800 italic 52px Manrope"; x.textAlign = "right"; x.fillText(["HH-60", "ROCK 46", "SOUK 90"][i % 3 === 0 ? (i / 3) % 3 | 0 : 0], 976, 92); x.textAlign = "left";
    x.fillStyle = "#161616"; x.fillRect(48, 112, 928, 6);
  } else if (fam === 1) {      // noire à grille
    x.fillStyle = "#121212"; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = "rgba(255,255,255,0.13)"; for (let yy = 140; yy < 470; yy += 10) for (let xx = 40; xx < 990; xx += 10) x.fillRect(xx, yy, 4, 4);
    x.fillStyle = "#f2f2f2"; x.font = "900 70px Manrope"; x.fillText("ANDY WAHLOO", 44, 100);
    x.font = "800 italic 84px Manrope"; x.textAlign = "right"; x.fillText("WS 74", 984, 470); x.textAlign = "left";
  } else {                     // métal
    const g = x.createLinearGradient(0, 0, 1024, 512); g.addColorStop(0, "#9b9b9b"); g.addColorStop(0.45, "#e2e2e2"); g.addColorStop(0.55, "#8a8a8a"); g.addColorStop(1, "#cfcfcf");
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = "rgba(0,0,0,0.75)"; for (let yy = 380; yy < 470; yy += 16) x.fillRect(40, yy, 944, 7);
    x.fillStyle = "#111"; x.font = "900 66px Manrope"; x.fillText("SOUK", 44, 98);
    x.font = "800 italic 62px Manrope"; x.textAlign = "right"; x.fillText("METAL-RK 90", 984, 98); x.textAlign = "left";
  }
  // bande blanche écrite à la main
  x.fillStyle = fam === 1 ? "#e9e9e6" : "rgba(255,255,255,0.88)"; x.fillRect(44, 132, 936, 86);
  x.fillStyle = "#1a1a1a"; x.font = "italic 400 62px 'Bodoni Moda', serif"; x.fillText(P.titre + " — " + P.qui, 70, 196);
  // fenêtre : on voit les bobines à travers (zone transparente)
  x.globalCompositeOperation = "destination-out";
  const rr = (X, Y, w, h, q) => { x.beginPath(); x.moveTo(X + q, Y); x.arcTo(X + w, Y, X + w, Y + h, q); x.arcTo(X + w, Y + h, X, Y + h, q); x.arcTo(X, Y + h, X, Y, q); x.arcTo(X, Y, X + w, Y, q); x.fill(); };
  rr(250, 250, 524, 120, 20);
  x.globalCompositeOperation = "source-over";
  x.strokeStyle = fam === 1 ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.6)"; x.lineWidth = 5; x.beginPath(); x.roundRect?.(250, 250, 524, 120, 20); x.stroke();
  x.fillStyle = fam === 1 ? "#ddd" : "#222"; x.font = "700 30px Manrope"; x.fillText(fam === 1 ? "A" : "B", 64, 470);
  x.font = "600 22px Manrope"; x.fillText("hassan hajjaj · my rock stars · " + P.an, 110, 466);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- la colonne ---------- */
const N = 36, DY = 0.165, L = N * DY;
const colonne = new THREE.Group(); scene.add(colonne);
const cassettes = [], cibles = [];
for (let i = 0; i < N; i++) {
  const P = PISTES[i % PISTES.length];
  const g = new THREE.Group();
  const coque = new THREE.Mesh(geoCoque, matCoque); g.add(coque);
  g.add(new THREE.LineSegments(geoAretes, matAretes));
  const tr = new THREE.Mesh(geoTrap, matTrap); g.add(tr);
  const mEt = new THREE.MeshStandardMaterial({ map: etiquette(P, i), roughness: 0.7, color: 0xb8b8b8, transparent: true, alphaTest: 0.5 });
  const et = new THREE.Mesh(geoEtiquette, mEt); et.position.set(0, 0.05, EP / 2 + BV + 0.001); g.add(et);
  // intérieur : deux bobines (bande + moyeu), galets, fenêtres du bas
  const plein = 0.12 + r() * 0.1;
  for (const [sx, rb] of [[-0.21, plein], [0.21, 0.32 - plein]]) {
    const b = new THREE.Mesh(geoBobine, matBande); b.scale.set(rb, rb, 1); b.position.set(sx, 0.05, 0); g.add(b);
    const m = new THREE.Mesh(geoMoyeu, matBlanc); m.position.set(sx, 0.05, 0); m.rotation.z = r() * 3; g.add(m);
  }
  for (const sx of [-0.36, 0.36]) { const ga = new THREE.Mesh(geoGalet, matBlanc); ga.position.set(sx, -0.24, 0); g.add(ga); }
  for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(geoFenetre, matBlanc); f.position.set(-0.24 + k * 0.12, -H / 2 + 0.006, 0); g.add(f); }
  for (const [vx, vy] of [[-0.46, 0.27], [0.46, 0.27], [-0.46, -0.27], [0.46, -0.27], [0, -0.25]]) {
    for (const sz of [1, -1]) { const v = new THREE.Mesh(geoVis, matVis); v.position.set(vx, vy, sz * (EP / 2 + BV + 0.002)); g.add(v); }
  }
  const pivot = new THREE.Group(); pivot.add(g); colonne.add(pivot);
  const C = {
    i, P, pivot, g, base: {
      ang: i * 0.72 + (r() - 0.5) * 0.5,                 // tour autour de l'axe
      rad: 0.18 + r() * 0.26,                              // écart à l'axe
      rx: -Math.PI / 2 + 0.38 + (r() - 0.5) * 0.5,        // à plat, penchée vers nous
      rz: (r() - 0.5) * 0.5, ry: (r() - 0.5) * 0.6,
      ph: r() * 6.28,
    },
    sortie: 0, cibleSortie: 0,
  };
  for (const o of g.children) if (o.isMesh) { o.userData.c = C; cibles.push(o); }
  cassettes.push(C);
}

/* ---------- lumières ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.05));
const dessus = new THREE.DirectionalLight(0xffffff, 0.55); dessus.position.set(-1.2, 3, 1.5); scene.add(dessus);
const contre = new THREE.DirectionalLight(0xffffff, 0.35); contre.position.set(2, -1, -2); scene.add(contre);
const lampe = new THREE.PointLight(0xffffff, 4.5, 3, 1.7); scene.add(lampe);
const halo = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.12, "rgba(255,255,255,0.75)"); g.addColorStop(0.4, "rgba(255,255,255,0.18)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.85 }));
  s.scale.setScalar(0.95); s.renderOrder = 99; scene.add(s); return s;
})();

/* ---------- filtre plein écran ---------- */
const cible = new THREE.WebGLRenderTarget(2, 2, { samples: 4 });
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tScene: { value: cible.texture }, uT: { value: 0 }, uVit: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFondu: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: /* glsl */`
    uniform sampler2D tScene; uniform float uT, uVit, uFondu; uniform vec2 uRes; varying vec2 vUv;
    float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
    float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main(){
      vec2 uv = vUv, px = 1.0 / uRes;
      float v = abs(uVit);
      // traînées : des bandes horizontales décrochent et s'étirent selon la vitesse du scroll
      float bande = floor(uv.y * uRes.y / (3.0 + 9.0 * h1(floor(uv.y * 40.0))));
      float hb = h1(bande + floor(uT * 24.0) * 0.37);
      float actif = step(0.55 - v * 0.25, hb);
      float dec = (hb - 0.5) * v * 0.09 * actif;
      uv.x += dec;
      // pixels arrachés : petits sauts aléatoires de l'échantillon, visibles sur les bords
      vec2 cel = floor(gl_FragCoord.xy / 1.0);
      float hj = h2(cel + floor(uT * 30.0));
      vec2 saut = (vec2(h2(cel * 1.3 + 7.0), h2(cel * 0.7 + 3.0)) - 0.5) * px * 5.0 * step(0.86, hj);
      float l = 0.0;
      const int K = 6;
      for (int k = 0; k < K; k++) {
        float f = float(k) / float(K - 1);
        l += lum(texture2D(tScene, uv + saut + vec2(f * v * 0.035 * (0.4 + hb), 0.0)).rgb);
      }
      l /= float(K);
      // noir et blanc contrasté, grain
      l = smoothstep(0.03, 0.92, l);
      l = pow(l, 1.12);
      l += (h2(gl_FragCoord.xy + fract(uT) * 100.0) - 0.5) * 0.07;
      // vignette légère
      vec2 q = vUv - 0.5; l *= 1.0 - dot(q, q) * 0.6;
      gl_FragColor = vec4(vec3(clamp(l, 0.0, 1.0) * uFondu), 1.0);
    }`,
  depthTest: false, depthWrite: false,
}));
const scenePost = new THREE.Scene(), camPost = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scenePost.add(post);

/* ---------- le HUD : carte de projet (canvas 2D) ---------- */
const hud = document.getElementById("hud"), hx = hud.getContext("2d");
const images = {};
for (const P of PISTES) { const im = new Image(); im.src = `assets/oeuvres/${P.img}.jpg`; images[P.img] = im; }
const petit = document.createElement("canvas"), px2 = petit.getContext("2d");
function tuiles(C) {          // une mosaïque fixe par cassette (graine = son numéro)
  if (C.tuiles) return C.tuiles;
  graine = 1000 + C.i * 97; const T = [];
  const n = 12 + (r() * 6 | 0);
  for (let k = 0; k < n; k++) {
    const dehors = r() < 0.3;
    const w = 0.08 + r() * (dehors ? 0.18 : 0.34), h = 0.12 + r() * 0.42;
    T.push({ x: dehors ? (r() < 0.5 ? -0.12 - r() * 0.1 : 0.85 + r() * 0.25) : r() * (1 - w), y: dehors ? -0.5 + r() * 0.6 : r() * (1 - h), w, h,
      sx: r() * 0.7, sy: r() * 0.7, sw: 0.1 + r() * 0.3, delai: k / n * 0.6 + r() * 0.1,
      type: r() < 0.14 ? "damier" : r() < 0.18 ? "vide" : "image", croix: r() < 0.3, cote: r() < 0.55 });
  }
  return (C.tuiles = T);
}
function pixelise(im, sx, sy, sw, sh, dx, dy, dw, dh, bloc) {
  if (!im.complete || !im.naturalWidth) { hx.fillStyle = "#333"; hx.fillRect(dx, dy, dw, dh); return; }
  const tw = Math.max(1, Math.round(dw / bloc)), th = Math.max(1, Math.round(dh / bloc));
  petit.width = tw; petit.height = th;
  px2.drawImage(im, sx * im.naturalWidth, sy * im.naturalHeight, sw * im.naturalWidth, sh * im.naturalHeight, 0, 0, tw, th);
  hx.imageSmoothingEnabled = false; hx.drawImage(petit, 0, 0, tw, th, dx, dy, dw, dh);
}
const poignee = (x, y) => { hx.fillStyle = "#000"; hx.fillRect(x - 3, y - 3, 6, 6); hx.strokeRect(x - 3, y - 3, 6, 6); };
function carte(C, p, t, sx, sy) {
  const S = Math.min(innerWidth / 1440, 1.25) * 1;
  const FW = 560 * S, FH = 170 * S;
  const fx = clamp(sx - FW * 0.55, 20, innerWidth - FW - 20), fy = clamp(sy + 26 * S, 110, innerHeight - FH - 70);
  hx.save(); hx.globalAlpha = Math.min(1, p * 2.2);
  hx.lineWidth = 1; hx.strokeStyle = "rgba(220,220,220,0.75)"; hx.fillStyle = "#d0d0d0";
  // orbites en pointillés, avec des points qui y circulent
  const ox = fx + FW * 0.45, oy = fy + FH * 0.2;
  [[FW * 0.95, FH * 1.35, -0.18, [6, 6], 0.25], [FW * 0.72, FH * 1.05, 0.12, [2, 5], -0.18], [FW * 1.15, FH * 0.75, -0.05, [14, 8], 0.12]].forEach(([rx, ry, rot, tir, vit], k) => {
    const pk = clamp(p * 1.6 - k * 0.15, 0, 1);
    hx.setLineDash(tir); hx.strokeStyle = "rgba(200,200,200,0.55)";
    hx.beginPath(); hx.ellipse(ox, oy, rx * (0.7 + 0.3 * pk), ry * (0.7 + 0.3 * pk), rot, 0, Math.PI * 2 * pk); hx.stroke();
    const a = t * vit * 3 + k * 2.1, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
    hx.setLineDash([]); hx.beginPath(); hx.arc(ox + ex * Math.cos(rot) - ey * Math.sin(rot), oy + ex * Math.sin(rot) + ey * Math.cos(rot), 3, 0, 7); hx.fillStyle = "rgba(210,210,210,0.85)"; hx.fill();
  });
  hx.setLineDash([]);
  // en-tête
  hx.fillStyle = "#cfcfcf"; hx.font = `700 ${Math.round(14 * S + 2)}px "Helvetica Neue", Arial, sans-serif`;
  const titre = C.P.titre.toUpperCase(); const nb = Math.round(titre.length * clamp(p * 1.8, 0, 1));
  hx.fillText(titre.slice(0, nb), fx, fy - 30 * S);
  hx.font = `500 ${Math.round(12 * S + 1)}px "Helvetica Neue", Arial, sans-serif`; hx.fillStyle = "#a8a8a8";
  hx.fillText(`${C.P.qui}  ·  ${C.P.an}  ·  boucle ${C.P.style}  ↗`, fx, fy - 12 * S);
  // cadre
  const pc = clamp(p * 2 - 0.2, 0, 1);
  hx.strokeStyle = "rgba(210,210,210,0.7)"; hx.strokeRect(fx, fy, FW * pc, FH);
  if (pc > 0.95) { hx.strokeStyle = "rgba(220,220,220,0.8)"; [[fx, fy], [fx + FW, fy], [fx, fy + FH], [fx + FW, fy + FH]].forEach(([a, b]) => poignee(a, b)); }
  // mosaïque
  const im = images[C.P.img];
  hx.font = `600 ${Math.round(10 * S + 1)}px "Helvetica Neue", Arial, sans-serif`;
  for (const T of tuiles(C)) {
    const q = clamp((p - T.delai) / 0.35, 0, 1); if (q <= 0) continue;
    const dx = fx + T.x * FW, dy = fy + T.y * FH, dw = T.w * FW, dh = T.h * FH * (q < 0.2 ? q / 0.2 : 1);
    if (T.type === "image") pixelise(im, T.sx, T.sy, T.sw, T.sw * (dh / dw) * 0.6, dx, dy, dw, dh, Math.max(2, 26 * (1 - q) * (1 - q) + 3));
    else if (T.type === "damier") { hx.fillStyle = "rgba(255,255,255,0.08)"; hx.fillRect(dx, dy, dw, dh); hx.fillStyle = "rgba(255,255,255,0.35)"; for (let yy = 0; yy < dh; yy += 6) for (let xx = (yy / 6) % 2 * 3; xx < dw; xx += 6) hx.fillRect(dx + xx, dy + yy, 3, 3); }
    hx.strokeStyle = "rgba(220,220,220,0.55)"; hx.setLineDash(T.type === "vide" ? [3, 3] : []); hx.strokeRect(dx, dy, dw, dh); hx.setLineDash([]);
    if (T.croix) { hx.strokeStyle = "rgba(230,230,230,0.8)"; const cx = dx + dw / 2, cy = dy + dh / 2; hx.beginPath(); hx.moveTo(cx - 4, cy - 4); hx.lineTo(cx + 4, cy + 4); hx.moveTo(cx + 4, cy - 4); hx.lineTo(cx - 4, cy + 4); hx.stroke(); }
    if (T.cote && q > 0.6) {
      hx.fillStyle = "#c8c8c8";
      const lab = T.type === "vide" ? `w: ${Math.round(dw * DPR)}  h: ${Math.round(dh * DPR)}` : `x: ${Math.round(dx * DPR)}  y: ${Math.round(dy * DPR)}`;
      hx.fillText(lab, dx, dy - 4);
      hx.strokeStyle = "rgba(220,220,220,0.8)"; poignee(dx, dy);
    }
  }
  // viseur « d: »
  const vx = fx + FW * 0.38, vy = fy - 46 * S, d = Math.round(Math.hypot(souris.x - sx, souris.y - sy));
  hx.strokeStyle = "rgba(220,220,220,0.8)"; hx.beginPath(); hx.arc(vx, vy, 10, 0, 7); hx.stroke(); hx.fillRect(vx - 1, vy - 1, 2, 2);
  hx.fillStyle = "#c8c8c8"; hx.fillText(`d: ${d}`, vx + 16, vy + 22);
  hx.restore();
}
function viseur(x, y, actif) {
  hx.save(); hx.strokeStyle = "rgba(235,235,235,0.9)"; hx.lineWidth = 1;
  const R = actif ? 9 : 6; hx.beginPath(); hx.arc(x, y, R, 0, 7); hx.stroke();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { hx.beginPath(); hx.moveTo(x + a * (R + 2), y + b * (R + 2)); hx.lineTo(x + a * (R + 7), y + b * (R + 7)); hx.stroke(); }
  hx.restore();
}

/* ---------- interactions ---------- */
const souris = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, dedans: false };
let cibleS = 0, s = 0, sPrec = 0, vitesse = 0;
addEventListener("wheel", (e) => { e.preventDefault(); cibleS += (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0011; }, { passive: false });
let toucheY = null;
addEventListener("touchstart", (e) => { toucheY = e.touches[0].clientY; }, { passive: true });
addEventListener("touchmove", (e) => { if (toucheY === null) return; const y = e.touches[0].clientY; cibleS += (toucheY - y) * 0.004; toucheY = y; }, { passive: true });
addEventListener("touchend", () => (toucheY = null));
addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === " ") cibleS += 0.5; if (e.key === "ArrowUp") cibleS -= 0.5; if (e.key === "Escape") arreter(); });
addEventListener("pointermove", (e) => { souris.x = e.clientX; souris.y = e.clientY; souris.nx = e.clientX / innerWidth * 2 - 1; souris.ny = -(e.clientY / innerHeight) * 2 + 1; souris.dedans = true; });
addEventListener("pointerleave", () => (souris.dedans = false));

const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
let survol = null, carteC = null, carteP = 0;
function pick() {
  v2.set(souris.nx, souris.ny); ray.setFromCamera(v2, camera);
  const h = ray.intersectObjects(cibles, false)[0];
  return h ? h.object.userData.c : null;
}

/* ---------- musique ---------- */
let lecture = null;     // { C, src, gain }
const tampons = {};
function jouerC(C) {
  const ctx = audio();
  if (lecture) arreter(true);
  const buf = tampons[C.P.style] ||= (() => { const f = boucle(ctx.sampleRate, C.P.style); const b = ctx.createBuffer(1, f.length, ctx.sampleRate); b.copyToChannel(f, 0); return b; })();
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const gain = ctx.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.15);
  src.connect(gain).connect(ctx.destination); src.start();
  lecture = { C, src, gain }; C.cibleSortie = 1;
  const el = document.getElementById("lecture"); el.textContent = `▶  ${C.P.titre} — ${C.P.qui}   ·   Échap pour arrêter`; el.classList.add("visible");
}
function arreter(enchaine) {
  if (!lecture) return;
  const { src, gain, C } = lecture, ctx = audio();
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => src.stop(), 600);
  C.cibleSortie = 0; lecture = null;
  if (!enchaine) document.getElementById("lecture").classList.remove("visible");
}
gl.addEventListener("click", () => {
  const C = pick(); if (!C) return;
  if (lecture && lecture.C === C) arreter(); else jouerC(C);
});

/* ---------- taille ---------- */
function taille() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.position.z = w / h < 1 ? 2.5 : 1.72;           // portrait : on recule
  camera.updateProjectionMatrix();
  cible.setSize(Math.round(w * DPR), Math.round(h * DPR));
  post.material.uniforms.uRes.value.set(w * DPR, h * DPR);
  hud.width = Math.round(w * DPR); hud.height = Math.round(h * DPR); hx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener("resize", taille); taille();

/* ---------- boucle ---------- */
const horloge = new THREE.Timer(); let t = 0, entree = 0;
const pv = new THREE.Vector3(), qc = new THREE.Quaternion(), qFace = new THREE.Quaternion(), mFace = new THREE.Matrix4(), eul = new THREE.Euler();
document.fonts.ready.then(() => document.body.classList.add("pret"));
function boucleRendu() {
  horloge.update(); const dt = Math.min(horloge.getDelta(), 0.05); t += dt;
  entree = Math.min(1, entree + dt / 1.8);
  const e = 1 - Math.pow(1 - entree, 3);
  // scroll amorti + inertie
  s += (cibleS - s) * amorti(3.2, dt);
  vitesse = lerp(vitesse, (s - sPrec) / Math.max(dt, 1e-3), amorti(10, dt)); sPrec = s;
  const montee = (1 - e) * -0.9;                       // entrée : la colonne monte dans le cadre
  // colonne : tourne doucement au repos, la souris l'oriente un peu
  colonne.rotation.y = t * 0.06 + s * 0.35;
  camera.position.x = lerp(camera.position.x, souris.nx * 0.12, amorti(2, dt));
  camera.position.y = lerp(camera.position.y, 0.32 + souris.ny * 0.06, amorti(2, dt));
  camera.lookAt(0, -0.05, 0);
  for (const C of cassettes) {
    const B = C.base;
    let y = ((-C.i * DY + s) % L + L) % L - L / 2;        // boucle infinie
    y += montee + Math.sin(t * 0.6 + B.ph) * 0.006;
    C.sortie += (C.cibleSortie - C.sortie) * amorti(4, dt);
    const ang = B.ang;
    C.pivot.position.set(Math.cos(ang) * B.rad, y, Math.sin(ang) * B.rad);
    eul.set(B.rx + Math.sin(t * 0.4 + B.ph) * 0.03, ang + B.ry, B.rz, "YXZ");
    C.pivot.quaternion.setFromEuler(eul);
    if (C.sortie > 0.001) {         // la cassette choisie sort de la pile et se tourne vers nous
      colonne.updateMatrixWorld();
      const dest = camera.position.clone().add(camera.getWorldDirection(pv).multiplyScalar(1.5));
      const loc = colonne.worldToLocal(dest.clone());
      C.pivot.position.lerp(loc, C.sortie);
      mFace.lookAt(camera.position, dest, camera.up); qFace.setFromRotationMatrix(mFace);
      qc.copy(colonne.quaternion).invert().multiply(qFace);
      C.pivot.quaternion.slerp(qc, C.sortie);
      C.g.rotation.y = Math.sin(t * 0.8) * 0.15 * C.sortie;
    } else C.g.rotation.y = 0;
    C.pivot.visible = Math.abs(y) < 1.9 || C.sortie > 0.01;
  }
  // lumière qui se promène (attirée par la souris)
  lampe.position.set(Math.sin(t * 0.37) * 0.55 + souris.nx * 0.25, Math.sin(t * 0.23 + 1) * 0.45 + souris.ny * 0.15, 0.25 + Math.cos(t * 0.31) * 0.35);
  halo.position.copy(lampe.position); halo.material.opacity = 0.75 + Math.sin(t * 2.3) * 0.05;
  // survol
  survol = souris.dedans ? pick() : null;
  if (survol !== carteC) { carteP -= dt * 3.2; if (carteP <= 0) { carteC = survol; carteP = 0; } }
  else if (carteC) carteP = Math.min(1, carteP + dt * 1.1);
  // rendu
  renderer.setRenderTarget(cible); renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const U = post.material.uniforms; U.uT.value = t; U.uVit.value = clamp(vitesse * 0.3, -1, 1); U.uFondu.value = e;
  renderer.render(scenePost, camPost);
  // HUD
  hx.clearRect(0, 0, innerWidth, innerHeight);
  if (carteC && carteP > 0) {
    carteC.pivot.getWorldPosition(pv); pv.project(camera);
    carte(carteC, carteP, t, (pv.x * 0.5 + 0.5) * innerWidth, (-pv.y * 0.5 + 0.5) * innerHeight);
  }
  if (souris.dedans) viseur(souris.x, souris.y, !!survol);
  requestAnimationFrame(boucleRendu);
}
requestAnimationFrame(boucleRendu);
window.__k = { cassettes, aller: (v) => (cibleS = v), survolForce: (i) => { carteC = cassettes[i]; carteP = 0.0001; }, jouerC };
