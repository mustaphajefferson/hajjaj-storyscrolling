/* « Ma musique » : les cassettes de Hajjaj, en calque PAR-DESSUS le couloir (pas de rechargement).
   Une traînée de cassettes en désordre (penchées, tournées, en zigzag) parcourue au scroll avec inertie ;
   lumière de ruelle, poussière dorée, grand titre arabe derrière. Survol = le nom ; clic = la cassette
   vient en haut à droite, face à nous ; le petit lecteur dessous lance sa boucle (provisoire).
   monterCassettes() construit tout une seule fois ; ouvrir()/fermer() l'affichent sans rien recharger.
   La boucle de rendu ne tourne que quand le calque est ouvert. */
import * as THREE from "three";
import { audio, boucle } from "./musique.js";

export async function monterCassettes({ auFermer } = {}) {
await Promise.all([document.fonts.load('400 100px "Rakkas"', "الموسيقى"), document.fonts.load('400 100px "Alfa Slab One"'), document.fonts.load('400 60px "Manrope"')]).catch(() => {});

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

/* ---------- le calque ---------- */
const racine = document.createElement("section"); racine.className = "kas"; racine.setAttribute("aria-hidden", "true");
racine.innerHTML = `<canvas class="kas-gl" aria-label="Cassettes en 3D : faites défiler, survolez, cliquez pour choisir"></canvas><canvas class="kas-hud" aria-hidden="true"></canvas>
  <div class="kas-titre"><h2>Ma musique</h2><p>Gnawa de Marrakech, dub et reggae des sound systems de Londres, hip-hop, raï, chaâbi, rock… Hajjaj photographie toujours en musique.</p><blockquote>« Je mets un morceau et je photographie en rythme. C'est presque comme si je dansais avec l'appareil photo et avec le modèle. »<cite>Hassan Hajjaj, entretien avec Taous Dahmani, 2026</cite></blockquote></div>
  <button class="kas-retour" type="button"><span class="kas-fleche">←</span> Revenir dans la ruelle <kbd>Échap</kbd></button>
  <button class="kas-play" type="button" aria-label="Écouter / arrêter"><span class="kas-bobines"><i></i><i></i></span><b></b></button>`;
document.body.appendChild(racine);
let actif = false;
const gl = racine.querySelector(".kas-gl");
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

const matCoque = new THREE.MeshStandardMaterial({ color: 0x45464c, roughness: 0.32, metalness: 0.12 });
const matAretes = new THREE.LineBasicMaterial({ color: 0xbfb8ac, transparent: true, opacity: 0.35 });
const matTrap = new THREE.MeshStandardMaterial({ color: 0x38393e, roughness: 0.3, metalness: 0.12 });
const matBande = new THREE.MeshStandardMaterial({ color: 0x24160d, roughness: 0.42, metalness: 0.35 });
const matBlanc = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.4 });
const matVis = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.25, metalness: 0.9 });

/* ---------- étiquettes (canvas) : trois familles, marques inventées ---------- */
function etiquette(P, i) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d");
  const fam = i % 3;
  const TH = [
    { fond: "#efe6d4", motif: "rgba(192,38,45,0.16)", encre: "#151515", marque: "HAJJAJ", modele: ["HH-60", "ROCK 46", "SOUK 90"][(i / 3 | 0) % 3] },
    { fond: "#1d3fbb", motif: "rgba(255,212,0,0.35)", encre: "#ffd400", marque: "ANDY WAHLOO", modele: "WS 74" },
    { fond: "#d33544", motif: "rgba(255,255,255,0.18)", encre: "#fff3e2", marque: "SOUK", modele: "METAL-RK 90" },
  ][fam];
  x.fillStyle = TH.fond; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = TH.motif; x.strokeStyle = TH.motif;
  if (fam === 0) { x.lineWidth = 4; for (let k = -512; k < 1024; k += 16) { x.beginPath(); x.moveTo(k, 512); x.lineTo(k + 512, 0); x.stroke(); } }
  else if (fam === 1) { for (let yy = 20; yy < 500; yy += 26) for (let xx = (yy / 26 % 2) * 13; xx < 1024; xx += 26) { x.beginPath(); x.arc(xx, yy, 5, 0, 7); x.fill(); } }
  else { for (let yy = 0; yy < 512; yy += 40) for (let xx = 0; xx < 1024; xx += 40) { x.beginPath(); x.moveTo(xx + 20, yy + 2); x.lineTo(xx + 38, yy + 20); x.lineTo(xx + 20, yy + 38); x.lineTo(xx + 2, yy + 20); x.fill(); } }
  x.fillStyle = TH.encre; x.font = "900 64px Manrope"; x.fillText(TH.marque, 48, 92);
  x.font = "800 italic 52px Manrope"; x.textAlign = "right"; x.fillText(TH.modele, 976, 92); x.textAlign = "left";
  x.fillRect(48, 112, 928, 5);
  // bande blanche écrite à la main
  x.fillStyle = "#f6f1e6"; x.fillRect(44, 132, 936, 90);
  x.fillStyle = "#1a1a1a"; let tp = 60; const lt = P.titre + " — " + P.qui;
  do { x.font = `italic 600 ${tp}px Manrope, sans-serif`; tp -= 2; } while (x.measureText(lt).width > 890 && tp > 30);
  x.fillText(lt, 70, 198);
  // fenêtre en plastique fumé, avec les deux bobines peintes (bande marron, moyeux blancs dentés)
  const rr = (X, Y, w, h, q) => { x.beginPath(); x.moveTo(X + q, Y); x.arcTo(X + w, Y, X + w, Y + h, q); x.arcTo(X + w, Y + h, X, Y + h, q); x.arcTo(X, Y + h, X, Y, q); x.arcTo(X, Y, X + w, Y, q); x.closePath(); };
  rr(250, 248, 524, 128, 22); x.fillStyle = "#1b1714"; x.fill();
  x.save(); rr(250, 248, 524, 128, 22); x.clip();
  const plein = 0.35 + ((i * 37) % 50) / 100;
  for (const [cx, rb] of [[392, 40 + plein * 70], [632, 40 + (1 - plein) * 70]]) {
    const g = x.createRadialGradient(cx, 312, 10, cx, 312, rb); g.addColorStop(0, "#5a3a22"); g.addColorStop(0.85, "#3b2414"); g.addColorStop(1, "#24160c");
    x.fillStyle = g; x.beginPath(); x.arc(cx, 312, rb, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,220,180,0.08)"; x.lineWidth = 1; for (let k = 34; k < rb; k += 4) { x.beginPath(); x.arc(cx, 312, k, 0, 7); x.stroke(); }
    x.fillStyle = "#efefef"; x.beginPath(); x.arc(cx, 312, 30, 0, 7); x.fill();
    x.fillStyle = "#1b1714"; x.beginPath(); for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 2, q = k % 2 ? 11 : 17; x.lineTo(cx + Math.cos(a) * q, 312 + Math.sin(a) * q); } x.fill();
  }
  // reflet sur le plastique
  const gr = x.createLinearGradient(250, 248, 520, 376); gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(0.4, "rgba(255,255,255,0.02)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(250, 248, 524, 128);
  x.restore();
  x.strokeStyle = "rgba(0,0,0,0.55)"; x.lineWidth = 6; rr(250, 248, 524, 128, 22); x.stroke();
  x.fillStyle = TH.encre; x.font = "700 30px Manrope"; x.fillText(fam === 1 ? "A" : "B", 64, 470);
  x.font = "600 22px Manrope"; x.fillText("hassan hajjaj · my rock stars · " + P.an, 110, 466);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- la colonne ---------- */
const N = PISTES.length, DY = 0.88, L = N * DY;
// la traînée traverse l'écran en diagonale, du haut à gauche vers le bas à droite, en zigzag
const DIAG = new THREE.Vector3(1.45, -1, 0).normalize(), PERP = new THREE.Vector3(1, 1.45, 0).normalize();
const colonne = new THREE.Group(); scene.add(colonne);
const cassettes = [], cibles = [];
for (let i = 0; i < N; i++) {
  const P = PISTES[i % PISTES.length];
  const g = new THREE.Group();
  const coque = new THREE.Mesh(geoCoque, matCoque); g.add(coque);
  g.add(new THREE.LineSegments(geoAretes, matAretes));
  const tr = new THREE.Mesh(geoTrap, matTrap); g.add(tr);
  const mEt = new THREE.MeshStandardMaterial({ map: etiquette(P, i), roughness: 0.62 });
  const et = new THREE.Mesh(geoEtiquette, mEt); et.position.set(0, 0.05, EP / 2 + BV + 0.001); g.add(et);
  const dos = new THREE.Mesh(geoEtiquette, mEt); dos.position.set(0, 0.05, -(EP / 2 + BV + 0.001)); dos.rotation.y = Math.PI; g.add(dos);
  for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(geoFenetre, matBlanc); f.position.set(-0.24 + k * 0.12, -H / 2 + 0.006, 0); g.add(f); }
  for (const [vx, vy] of [[-0.46, 0.27], [0.46, 0.27], [-0.46, -0.27], [0.46, -0.27], [0, -0.25]]) {
    for (const sz of [1, -1]) { const v = new THREE.Mesh(geoVis, matVis); v.position.set(vx, vy, sz * (EP / 2 + BV + 0.002)); g.add(v); }
  }
  const pivot = new THREE.Group(); pivot.add(g); colonne.add(pivot);
  const C = {
    i, P, pivot, g, base: {
      // positions « funky » : zigzag de part et d'autre de la diagonale, profondeur variée,
      // certaines à plat, d'autres debout ou sur la tranche, toutes tournées différemment
      ang: 0, rad: 0, dx: (i % 2 ? 1 : -1) * (0.2 + r() * 0.14), dz: (i % 2 ? 0.12 : -0.22) + (r() - 0.5) * 0.12,
      rx: [-Math.PI / 2 + 0.55, -0.25, -Math.PI / 2 + 0.9, 0.15, -1.1][i % 5] + (r() - 0.5) * 0.3,
      rz: (r() - 0.5) * 0.7, ry: (r() - 0.5) * 1.2, ech: 0.82 + r() * 0.14,
      ph: r() * 6.28,
    },
    sortie: 0, cibleSortie: 0, survol: 0,
  };
  for (const o of g.children) if (o.isMesh) { o.userData.c = C; cibles.push(o); }
  cassettes.push(C);
}

/* ---------- lumières : la nuit de la ruelle, en plus clair ---------- */
scene.background = new THREE.Color(0x070a16); scene.fog = new THREE.FogExp2(0x070a16, 0.16);
scene.add(new THREE.HemisphereLight(0x7f8cc0, 0x2a1a0e, 0.7));
const douche = new THREE.SpotLight(0xffd9a8, 26, 9, 0.62, 0.7, 1.3); douche.position.set(0.3, 2.8, 2.4); douche.target.position.set(-0.4, 0, 0); scene.add(douche, douche.target);
const dessus = new THREE.DirectionalLight(0xffe2c0, 0.45); dessus.position.set(-1.2, 3, 1.5); scene.add(dessus);
const contre = new THREE.DirectionalLight(0x5468b0, 0.35); contre.position.set(2, -1, -2); scene.add(contre);
const lampe = new THREE.PointLight(0xffb070, 0.7, 2.6, 1.8); scene.add(lampe);
const eclairSel = new THREE.PointLight(0xfff0dc, 0, 3, 1.5); scene.add(eclairSel);
// poussière dorée qui flotte (comme dans la ruelle)
const poussiere = (() => {
  const n = 420, pos = new Float32Array(n * 3), vit = new Float32Array(n);
  for (let k = 0; k < n; k++) { pos[k * 3] = (Math.random() - 0.5) * 6; pos[k * 3 + 1] = (Math.random() - 0.5) * 4; pos[k * 3 + 2] = -2.5 + Math.random() * 4; vit[k] = 0.02 + Math.random() * 0.05; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,220,170,1)"); g.addColorStop(1, "rgba(255,220,170,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.022, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  return { maj(dt, t) { for (let k = 0; k < n; k++) { pos[k * 3 + 1] += vit[k] * dt; pos[k * 3] += Math.sin(t * 0.3 + k) * 0.002; if (pos[k * 3 + 1] > 2) pos[k * 3 + 1] = -2; } geo.attributes.position.needsUpdate = true; } };
})();
// le titre arabe, immense, derrière la traînée de cassettes
const titreFond = (() => {
  const c = document.createElement("canvas"); c.width = 4096; c.height = 900; const x = c.getContext("2d");
  x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#e9c98f"; x.font = '400 560px "Rakkas"'; x.fillText("الموسيقى ديالي", 2048, 470);
  x.font = '400 300px "Rakkas"'; x.fillText("·", 120, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.096, 0.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.13, fog: false, depthWrite: false }));
  m.renderOrder = -1; scene.add(m); return m;
})();
function placerTitre() {
  camera.position.set(0, 0.55, camera.position.z); camera.lookAt(0, -0.08, 0); camera.updateMatrixWorld();
  const paysage = innerWidth > innerHeight;
  titreFond.position.copy(camera.localToWorld(new THREE.Vector3(0, paysage ? 0.1 : 0.4, -9)));
  titreFond.quaternion.copy(camera.quaternion);
  titreFond.scale.setScalar(paysage ? 4.2 : 2.6);
}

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
      float actif = step(0.9, hb);
      float dec = (hb - 0.5) * v * 0.0025 * actif;
      uv.x += dec;
      // pixels arrachés : petits sauts aléatoires de l'échantillon, visibles sur les bords
      vec2 cel = floor(gl_FragCoord.xy / 1.0);
      float hj = h2(cel + floor(uT * 30.0));
      vec2 saut = vec2(0.0) * hj;
      vec3 c = vec3(0.0);
      const int K = 6;
      for (int k = 0; k < K; k++) {
        float f = float(k) / float(K - 1);
        c += texture2D(tScene, uv + saut + vec2(f * v * 0.0012 * (0.4 + hb), 0.0)).rgb;
      }
      c /= float(K);
      c += (h2(gl_FragCoord.xy + fract(uT) * 100.0) - 0.5) * 0.035;      // grain
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.7;                    // vignette
      gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uFondu, 1.0);
    }`,
  depthTest: false, depthWrite: false,
}));
const scenePost = new THREE.Scene(), camPost = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scenePost.add(post);

/* ---------- le HUD : carte de projet (canvas 2D) ---------- */
const hud = racine.querySelector(".kas-hud"), hx = hud.getContext("2d");
function carte(C, p, t, sx, sy) {
  // juste le nom de l'album, qui s'écrit lettre à lettre
  const S = Math.min(innerWidth / 1440, 1.25);
  const fx = clamp(sx + 30 * S, 20, innerWidth - 360 * S), fy = clamp(sy, 120, innerHeight - 90);
  hx.save(); hx.globalAlpha = Math.min(1, p * 2.2);
  hx.shadowColor = "rgba(0,0,0,0.85)"; hx.shadowBlur = 12;
  hx.fillStyle = "#f1e7d6"; hx.font = `400 ${Math.round(24 * S + 6)}px "Alfa Slab One", serif`;
  const titre = C.P.titre.toUpperCase(); const nb = Math.round(titre.length * clamp(p * 1.8, 0, 1));
  hx.fillText(titre.slice(0, nb), fx, fy);
  hx.font = `500 ${Math.round(13 * S + 3)}px "Manrope", sans-serif`; hx.fillStyle = "rgba(241,231,214,0.8)";
  hx.fillText(`${C.P.qui}  ·  ${C.P.an}  ·  ${choisie === C ? "sélectionnée" : "cliquer pour choisir"}`, fx, fy + 24 * S);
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
let cibleS = 0, s = 0, sPrec = 0, vitesse = 0, calme = 0;
const bouge = () => (calme = 0);
racine.addEventListener("wheel", (e) => { e.preventDefault(); bouge(); cibleS += (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0011; }, { passive: false });
let toucheY = null;
racine.addEventListener("touchstart", (e) => { toucheY = e.touches[0].clientY; }, { passive: true });
racine.addEventListener("touchmove", (e) => { if (toucheY === null) return; const y = e.touches[0].clientY; bouge(); cibleS += (toucheY - y) * 0.004; toucheY = y; }, { passive: true });
addEventListener("touchend", () => (toucheY = null));
addEventListener("keydown", (e) => { if (!actif) return; bouge(); if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); cibleS += 0.5; } if (e.key === "ArrowUp") cibleS -= 0.5; if (e.key === "Escape") { if (choisie) choisir(null); else fermer(); } });
racine.addEventListener("pointermove", (e) => { souris.x = e.clientX; souris.y = e.clientY; souris.nx = e.clientX / innerWidth * 2 - 1; souris.ny = -(e.clientY / innerHeight) * 2 + 1; souris.dedans = true; });
racine.addEventListener("pointerleave", () => (souris.dedans = false));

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
let choisie = null;
const btPlay = racine.querySelector(".kas-play");
function choisir(C) {
  if (lecture) arreter();
  for (const K of cassettes) K.cibleSortie = K === C ? 1 : 0;
  choisie = C;
  btPlay.querySelector("b").textContent = C ? C.P.titre : "";
  btPlay.classList.toggle("visible", !!C); btPlay.classList.remove("joue");
}
btPlay.addEventListener("click", (e) => { e.stopPropagation(); if (!choisie) return; if (lecture) arreter(); else jouerC(choisie); });
function jouerC(C) {
  const ctx = audio();
  if (lecture) arreter(true);
  const buf = tampons[C.P.style] ||= (() => { const f = boucle(ctx.sampleRate, C.P.style); const b = ctx.createBuffer(1, f.length, ctx.sampleRate); b.copyToChannel(f, 0); return b; })();
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const gain = ctx.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.15);
  src.connect(gain).connect(ctx.destination); src.start();
  lecture = { C, src, gain }; btPlay.classList.add("joue");
}
function arreter(enchaine) {
  if (!lecture) return;
  const { src, gain, C } = lecture, ctx = audio();
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => src.stop(), 600);
  lecture = null; btPlay.classList.remove("joue");
}
gl.addEventListener("click", () => {
  const C = pick(); if (!C) return;
  choisir(choisie === C ? null : C);
});

/* ---------- taille ---------- */
function taille() {
  if (!actif) return;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.position.z = w / h < 1 ? 4.6 : 4.1;           // portrait : on recule
  camera.updateProjectionMatrix();
  cible.setSize(Math.round(w * DPR), Math.round(h * DPR));
  post.material.uniforms.uRes.value.set(w * DPR, h * DPR);
  hud.width = Math.round(w * DPR); hud.height = Math.round(h * DPR); hx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener("resize", () => { taille(); placerTitre(); });

/* ---------- boucle ---------- */
const horloge = new THREE.Timer(); let t = 0, entree = 0;
const camFixe = new THREE.PerspectiveCamera();
const pv = new THREE.Vector3(), qc = new THREE.Quaternion(), qFace = new THREE.Quaternion(), mFace = new THREE.Matrix4(), eul = new THREE.Euler();
let raf = 0;
function boucleRendu() {
  if (!actif) { raf = 0; return; }
  horloge.update(); const dt = Math.min(horloge.getDelta(), 0.05); t += dt;
  entree = Math.min(1, entree + dt / 1.8);
  const e = 1 - Math.pow(1 - entree, 3);
  // scroll amorti + inertie
  calme += dt;
  const repos = clamp((calme - 2.5) / 2, 0, 1);        // personne ne touche : la traînée défile toute seule
  cibleS += dt * 0.16 * repos;
  titreFond.material.map.offset.x = (titreFond.material.map.offset.x + dt * 0.012) % 1;
  titreFond.material.opacity = 0.11 + Math.sin(t * 0.4) * 0.03;
  s += (cibleS - s) * amorti(3.2, dt);
  vitesse = lerp(vitesse, (s - sPrec) / Math.max(dt, 1e-3), amorti(10, dt)); sPrec = s;
  const montee = (1 - e) * -0.9;                       // entrée : la colonne monte dans le cadre
  // colonne : tourne doucement au repos, la souris l'oriente un peu
  colonne.rotation.y = Math.sin(t * 0.2) * 0.06;
  colonne.position.x = innerWidth > innerHeight ? 0.45 : 0;
  camera.position.x = lerp(camera.position.x, souris.nx * 0.12, amorti(2, dt));
  camera.position.y = lerp(camera.position.y, 0.55 + souris.ny * 0.06, amorti(2, dt));
  camera.lookAt(0, -0.08, 0);
  camFixe.position.set(0, 0.55, camera.position.z); camFixe.lookAt(0, -0.08, 0); camFixe.updateMatrixWorld();
  for (const C of cassettes) {
    const B = C.base;
    let y = ((-C.i * DY + s) % L + L) % L - L / 2;        // boucle infinie
    y += Math.sin(t * 0.6 + B.ph) * 0.02;
    C.survol += ((survol === C && !C.cibleSortie ? 1 : 0) - C.survol) * amorti(7, dt);
    C.sortie += (C.cibleSortie - C.sortie) * amorti(4, dt);
    const ang = B.ang;
    C.pivot.position.copy(DIAG).multiplyScalar(-y).add(new THREE.Vector3(B.dx, 0, B.dz)); C.pivot.position.y += montee;
    eul.set(B.rx + Math.sin(t * 0.5 + B.ph) * 0.05 - C.survol * 0.35, B.ry + Math.sin(t * 0.35 + B.ph) * 0.1 + C.survol * Math.sin(t * 3) * 0.08, B.rz * (1 - C.survol * 0.5), "YXZ");
    C.pivot.quaternion.setFromEuler(eul);
    C.pivot.position.addScaledVector(PERP, B.dx + Math.sin(y * 1.7 + B.ph) * 0.06).sub(new THREE.Vector3(B.dx, 0, 0));
    C.pivot.position.z += C.survol * 0.28; C.pivot.position.y += C.survol * 0.05;
    C.pivot.scale.setScalar(lerp(B.ech * (1 + C.survol * 0.06), 0.72, C.sortie));   // la choisie passe DEVANT la traînée
    if (C.sortie > 0.001) {         // la cassette choisie sort de la pile et se tourne vers nous
      colonne.updateMatrixWorld();
      const dest = camFixe.localToWorld(new THREE.Vector3(innerWidth > innerHeight ? 0.8 : 0.07, innerWidth > innerHeight ? 0.31 : 0.43, -2.7));
      const loc = colonne.worldToLocal(dest.clone());
      C.pivot.position.lerp(loc, C.sortie);
      mFace.lookAt(camFixe.position.clone().add(new THREE.Vector3(0, 0.35, 0)), dest, camera.up); qFace.setFromRotationMatrix(mFace);
      qc.copy(colonne.quaternion).invert().multiply(qFace);
      C.pivot.quaternion.slerp(qc, C.sortie);
      C.g.rotation.y = (Math.sin(t * 0.8) * 0.18 - 0.25) * C.sortie;
      eclairSel.position.copy(camera.localToWorld(new THREE.Vector3(0.6, 1.0, -1.2))); eclairSel.intensity = 1.1 * C.sortie;
    } else C.g.rotation.y = 0;
    C.pivot.visible = Math.abs(y) < 2.3 || C.sortie > 0.01;
  }
  // lumière qui se promène (attirée par la souris)
  lampe.position.set(Math.sin(t * 0.17) * 0.8 + souris.nx * 0.2, Math.sin(t * 0.11 + 1) * 0.5 + souris.ny * 0.1, 0.6 + Math.cos(t * 0.13) * 0.2);
  poussiere.maj(dt, t);
  // survol
  survol = souris.dedans ? pick() : null;
  if (survol !== carteC) { carteP -= dt * 3.2; if (carteP <= 0) { carteC = survol; carteP = 0; } }
  else if (carteC) carteP = Math.min(1, carteP + dt * 1.1);
  // rendu
  renderer.setRenderTarget(cible); renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const U = post.material.uniforms; U.uT.value = t; U.uVit.value = clamp(vitesse * 0.2, -1, 1); U.uFondu.value = e;
  renderer.render(scenePost, camPost);
  // HUD
  hx.clearRect(0, 0, innerWidth, innerHeight);
  if (choisie && choisie.sortie > 0.6) {
    choisie.pivot.getWorldPosition(pv); pv.y -= 0.4; pv.project(camera);
    btPlay.style.transform = `translate(${(pv.x * 0.5 + 0.5) * innerWidth}px, ${(-pv.y * 0.5 + 0.5) * innerHeight + 8}px) translate(-50%, 0)`;
  }
  if (carteC && carteP > 0 && carteC !== choisie) {
    carteC.pivot.getWorldPosition(pv); pv.project(camera);
    carte(carteC, carteP, t, (pv.x * 0.5 + 0.5) * innerWidth, (-pv.y * 0.5 + 0.5) * innerHeight);
  }
  gl.style.cursor = survol ? "pointer" : "default";
  raf = requestAnimationFrame(boucleRendu);
}
/* ---------- ouvrir / fermer (le couloir reste derrière, en pause) ---------- */
function ouvrir(x = innerWidth / 2, y = innerHeight / 2) {
  if (actif) return;
  actif = true; entree = 0; racine.setAttribute("aria-hidden", "false");
  taille(); placerTitre(); horloge.update();
  racine.style.setProperty("--x", x + "px"); racine.style.setProperty("--y", y + "px");
  racine.classList.remove("sort"); void racine.offsetWidth; racine.classList.add("ouvert");
  if (!raf) raf = requestAnimationFrame(boucleRendu);
}
function fermer() {
  if (!actif || racine.classList.contains("sort")) return;
  if (lecture) arreter();
  choisir(null);
  racine.classList.add("sort");
  setTimeout(() => { actif = false; racine.classList.remove("ouvert", "sort"); racine.setAttribute("aria-hidden", "true"); auFermer?.(); }, 900);
}
racine.querySelector(".kas-retour").addEventListener("click", fermer);
window.__k = { THREE, cassettes, aller: (v) => (cibleS = v), choisir: (i) => choisir(cassettes[i]), jouerC, ouvrir, fermer };
return { ouvrir, fermer, get actif() { return actif; } };
}
