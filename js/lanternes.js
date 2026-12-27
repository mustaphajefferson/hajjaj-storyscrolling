/* Les lanternes de l'entretien : des canettes de soda percées au clou, comme on en fabrique au Maroc,
   posées sur l'eau. Chaque canette porte un mot (arabe + français) lié à sa question. Éteinte, on voit
   la canette peinte ; allumée, la lumière sort par les trous et par les lettres. */
import * as THREE from "three";
import { LEGER, liberer } from "./qualite.js?v=67";

const COULEURS = [
  ["#c0262d", "#fff3e2", "#ffd400"], ["#1d3fbb", "#ffd400", "#fff3e2"], ["#1e8c45", "#fff3e2", "#ffd400"], ["#f2c200", "#c0262d", "#1d3fbb"],
  ["#d9488b", "#fff3e2", "#1e8c45"], ["#0f7f86", "#ffd400", "#fff3e2"], ["#efe6d4", "#151515", "#c0262d"], ["#e8702a", "#fff3e2", "#1d3fbb"],
  ["#6a2c91", "#ffd400", "#fff3e2"], ["#c0262d", "#ffd400", "#1e8c45"], ["#1d3fbb", "#fff3e2", "#d9488b"], ["#1e8c45", "#ffd400", "#c0262d"], ["#d33544", "#fff3e2", "#f2c200"],
];
const etoile8 = (x, cx, cy, R, r = R * 0.62, n = 8) => { x.beginPath(); for (let k = 0; k <= n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); };

// les trous percés au clou, posés le long d'un dessin (une famille de dessins par canette)
function trous(i, W, H) {
  const T = [], pt = (x, y, r) => T.push([x, y, r]);
  for (let k = 0; k < 64; k++) { const x = (k + 0.5) * W / 64, z = Math.abs((k % 8) - 4) * H * 0.012; pt(x, H * 0.075 + z, 5.2); pt(x, H * 0.925 - z, 5.2); }
  for (const cx of [0, W / 2]) {                             // les deux dessins, entre les deux mots
    const cy = H * 0.5, f = i % 5, R = H * 0.29;
    const pose = (a, q, r) => pt((cx + Math.cos(a) * q + W) % W, cy + Math.sin(a) * q, r);
    if (f === 0) for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; pose(a, R * (0.78 + 0.22 * Math.cos(a * 8)), 5); if (k % 6 === 0) { pose(a, R * 0.5, 9); pose(a, R * 0.26, 5); } }
    if (f === 1) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const u = (a - 2) * R * 0.42, v = (b - 2) * R * 0.42; pt((cx + (u - v) * 0.7 + W) % W, cy + (u + v) * 0.7, (a + b) % 2 ? 5 : 9); }
    if (f === 2) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; for (const [q, r] of [[0.42, 6], [0.62, 5], [0.82, 4.4], [1, k % 2 ? 3.6 : 7]]) pose(a, R * q, r); }
    if (f === 3) for (let k = 0; k < 60; k++) { const a = k * 2.39996; pose(a, R * Math.sqrt(k / 60), 4 + (k % 3) * 1.6); }
    if (f === 4) for (let l = 0; l < 5; l++) for (let k = 0; k < 13; k++) pt((cx + (k - 6) * R * 0.17 + W) % W, cy + (l - 2) * R * 0.4 + Math.abs((k % 6) - 3) * R * 0.1, k % 3 ? 4.6 : 7.4);
    if (f !== 3 && f !== 1) pt(cx || 0.01, cy, 12);
  }
  return T;
}
function mots(x, L, W, H) {
  x.textAlign = "center"; x.textBaseline = "middle";
  for (const cx of [W * 0.25, W * 0.75]) {
    let t = 150; do { x.font = `400 ${t}px "Rakkas"`; t -= 4; } while (x.measureText(L.ar).width > W * 0.27 && t > 40);
    x.fillText(L.ar, cx, H * 0.45);
    t = 46; do { x.font = `400 ${t}px "Alfa Slab One"`; t -= 2; } while (x.measureText(L.lat).width > W * 0.25 && t > 16);
    x.fillText(L.lat, cx, H * 0.73);
  }
}
function textures(L, i) {
  const W = 1024, H = 420, [fond, encre, accent] = COULEURS[i % COULEURS.length], T = trous(i, W, H), e = LEGER ? 0.5 : 1;
  const toile = (dessin) => { const c = document.createElement("canvas"); c.width = W * e; c.height = H * e; const x = c.getContext("2d"); x.scale(e, e); dessin(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return liberer(t); };
  const map = toile((x) => {
    x.fillStyle = fond; x.fillRect(0, 0, W, H);
    // deux frises de losanges, comme sur un wax, et une étoile derrière chaque dessin de trous
    x.fillStyle = accent; x.fillRect(0, 0, W, H * 0.15); x.fillRect(0, H * 0.85, W, H * 0.15);
    x.fillStyle = fond; for (let k = 0; k < 32; k++) for (const y of [H * 0.075, H * 0.925]) { x.beginPath(); x.moveTo(k * 32, y); x.lineTo(k * 32 + 16, y - 20); x.lineTo(k * 32 + 32, y); x.lineTo(k * 32 + 16, y + 20); x.fill(); }
    for (const cx of [0, W / 2, W]) { x.fillStyle = accent; etoile8(x, cx, H / 2, H * 0.33); x.fill(); x.fillStyle = fond; etoile8(x, cx, H / 2, H * 0.27); x.fill(); }
    x.fillStyle = encre; mots(x, L, W, H);
    // tôle froissée, un peu usée
    for (let k = 0; k < 26; k++) { const u = (k * 397) % W, g = x.createLinearGradient(u, 0, u + 60, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, k % 2 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.12)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(u, 0, 60, H); }
    for (const [a, b, r] of T) { x.fillStyle = "#0b0705"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = "rgba(255,255,255,.3)"; x.lineWidth = 1.2; x.beginPath(); x.arc(a, b, r + 1, 0.4, 2.4); x.stroke(); }
  });
  const lueur = toile((x) => {
    x.fillStyle = "#070302"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#a8753c"; mots(x, L, W, H);
    for (const [a, b, r] of T) { const g = x.createRadialGradient(a, b, 0, a, b, r * 2.4); g.addColorStop(0, "#fff"); g.addColorStop(0.42, "#ffe2b0"); g.addColorStop(0.5, "rgba(160,80,20,.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(a - r * 2.4, b - r * 2.4, r * 4.8, r * 4.8); }
  });
  return { map, lueur };
}

// la lumière des trous, projetée sur l'eau tout autour
let texRayons = null;
function rayons() {
  if (texRayons) return texRayons;
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512);
  x.translate(256, 256); x.globalCompositeOperation = "lighter";
  const G = x.createRadialGradient(0, 0, 20, 0, 0, 250); G.addColorStop(0, "rgba(255,190,110,.5)"); G.addColorStop(0.35, "rgba(255,150,70,.14)"); G.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = G; x.fillRect(-256, -256, 512, 512);
  for (let r = 0; r < 6; r++) { const n = 16, q = 66 + r * 31, a = 0.5 * Math.pow(1 - r / 6.4, 1.3);
    for (let k = 0; k < n; k++) { x.save(); x.rotate((k + (r % 2) / 2) / n * Math.PI * 2); x.fillStyle = `rgba(255,196,120,${a})`; x.beginPath(); x.ellipse(q, 0, 7 + r * 2.4, 3 + r * 1.3, 0, 0, 7); x.fill(); x.restore(); } }
  texRayons = new THREE.CanvasTexture(c); texRayons.colorSpace = THREE.SRGBColorSpace; return texRayons;
}

const R = 0.36, HC = 0.92;
const profil = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
let geos = null;
function geometries() {
  if (geos) return geos;
  const corps = new THREE.CylinderGeometry(R, R, HC, 48, 1, true); corps.translate(0, 0.1 + HC / 2, 0);
  const haut = 0.1 + HC;
  return (geos = {
    corps,
    metal: profil([[R * 0.8, 0.03], [R * 0.86, 0.05], [R, 0.1]]),
    col: profil([[R, haut], [R * 0.97, haut + 0.03], [R * 0.84, haut + 0.09], [R * 0.86, haut + 0.115], [R * 0.82, haut + 0.115], [R * 0.8, haut + 0.07]]),
    plateau: profil([[0, 0], [R * 1.5, 0], [R * 1.66, 0.075], [R * 1.6, 0.08], [R * 1.46, 0.025], [0, 0.025]]),
    anse: new THREE.TorusGeometry(R * 0.86, 0.011, 8, 40, Math.PI),
    flamme: new THREE.PlaneGeometry(0.4, 0.62), sol: new THREE.PlaneGeometry(6.4, 6.4), touche: new THREE.CylinderGeometry(0.75, 0.75, 1.9, 8),
  });
}
const matMetal = new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 0.38, metalness: 0.35, side: THREE.DoubleSide });
const matAnse = new THREE.MeshStandardMaterial({ color: 0x8d8272, roughness: 0.4, metalness: 0.4 });

export function creerLanterne(L, i) {
  const G = geometries(), g = new THREE.Group(), flotte = new THREE.Group(), tourne = new THREE.Group(); g.add(flotte); flotte.add(tourne);
  const { map, lueur } = textures(L, i);
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: lueur, emissive: new THREE.Color(1, 0.72, 0.42), emissiveIntensity: 0, roughness: 0.42, metalness: 0.15 });
  const dedans = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
  const col = new THREE.Mesh(G.col, matMetal), pied = new THREE.Mesh(G.metal, matMetal);
  const anse = new THREE.Mesh(G.anse, matAnse); anse.position.y = 0.1 + HC + 0.07; anse.scale.y = 1.25;
  const fond = new THREE.Mesh(G.corps, dedans); fond.scale.set(0.96, 1, 0.96);
  tourne.add(new THREE.Mesh(G.corps, mat), fond, col, pied, anse);
  tourne.rotation.y = i * 1.3;
  const cp = COULEURS[(i + 4) % COULEURS.length][0], mp = new THREE.MeshStandardMaterial({ color: cp, emissive: cp, emissiveIntensity: 0, roughness: 0.5, side: THREE.DoubleSide });   // un peu de lueur : son dessous se voit dans le reflet
  const plateau = new THREE.Mesh(G.plateau, mp); flotte.add(plateau); plateau.position.y = tourne.position.y = 0.045;      // juste au-dessus de la lumière projetée sur l'eau
  // la flamme : un petit voile de feu, toujours face à nous, plus haut quand Jenny parle
  const mf = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: i * 7 }, uK: { value: 0 }, uV: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uK, uV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float y = vUv.y / (0.5 + 0.5 * uV) , x = (vUv.x - 0.5) * 2.0;
        x += (n(vec2(uT * 1.3, y * 2.2 - uT * 1.6)) - 0.5) * 0.7 * y;
        float l = 0.46 * pow(max(0.0, 1.0 - y), 0.75) * smoothstep(-0.06, 0.24, y);
        float f = smoothstep(l, l * 0.25, abs(x)) * step(y, 1.0);
        float coeur = smoothstep(l * 0.6, 0.0, abs(x)) * (1.0 - y);
        vec3 c = mix(vec3(1.0, 0.24, 0.03), vec3(1.0, 0.78, 0.36), coeur + 0.25) * f * uK * 1.5;
        gl_FragColor = vec4(c, 1.0);
      }` });
  const flamme = new THREE.Mesh(G.flamme, mf); flamme.position.y = 0.1 + HC + 0.27; flamme.renderOrder = 5; flotte.add(flamme);
  // la lumière s'efface là où l'eau montre déjà la canette (entre elle et nous), sinon ses points se posent sur le reflet
  const ms = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uCarte: { value: rayons() }, uO: { value: 0 }, uC: { value: new THREE.Vector2() } },
    vertexShader: `varying vec2 vUv, vM; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(position, 1.0); vM = m.xz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: `varying vec2 vUv, vM; uniform sampler2D uCarte; uniform float uO; uniform vec2 uC;
      void main(){
        vec2 v = vM - uC, u = normalize(cameraPosition.xz - uC); float devant = dot(v, u), cote = abs(v.x * u.y - v.y * u.x);
        float k = 1.0 - smoothstep(-0.3, 0.5, devant) * (1.0 - smoothstep(0.42, 0.75, cote));
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;      // casse les cercles du dégradé
        gl_FragColor = vec4(max(vec3(0.0), texture2D(uCarte, vUv).rgb + grain * 0.004) * uO * k, 1.0);
      }` });
  const sol = new THREE.Mesh(G.sol, ms); sol.rotation.x = -Math.PI / 2; sol.position.y = 0.015; sol.layers.set(1); g.add(sol);   // calque 1 : pas dans le reflet
  const touche = new THREE.Mesh(G.touche, new THREE.MeshBasicMaterial({ visible: false })); touche.position.y = 0.8; touche.userData.i = i; g.add(touche);

  const o = { g, tourne, touche, i, feu: 0, allumee: false, survol: 0, vise: 0, ph: i * 2.1, base: new THREE.Vector3() };
  /* voix : 0..1 (le volume de Jenny à cet instant) ; active : on est devant ; envol : 0..1 (toutes s'élèvent) */
  o.maj = (dt, t, { voix = 0, active = false, survol = false, envol = 0 } = {}) => {
    const cible = o.allumee ? 1 : survol || active ? 0.3 : 0.1;
    o.feu += (cible - o.feu) * (1 - Math.exp(-dt * (o.allumee ? 1.6 : 3)));
    const vac = 0.88 + 0.07 * Math.sin(t * 7.1 + o.ph) + 0.05 * Math.sin(t * 12.7 + o.ph * 3);
    const k = o.feu * vac * (1 + voix * 0.75);
    mat.emissiveIntensity = k * 2.3; dedans.color.setRGB(1.3 * k, 0.55 * k, 0.16 * k);
    mf.uniforms.uT.value = t + o.ph; mf.uniforms.uK.value = Math.min(1.4, o.feu * 1.15); mf.uniforms.uV.value += ((0.25 + o.feu * 0.35 + voix * 0.55) - mf.uniforms.uV.value) * (1 - Math.exp(-dt * 12));
    ms.uniforms.uO.value = Math.max(0, (o.feu - 0.12)) * (0.55 + voix * 0.45) * vac * (1 - Math.min(1, envol * 4)); sol.rotation.z = t * 0.05 + o.ph; sol.visible = ms.uniforms.uO.value > 0.01; mp.emissiveIntensity = k * 0.22;
    // devant nous, le mot reste lisible (elle se balance) ; au loin, elle tourne doucement
    o.vise += ((active ? 1 : 0) - o.vise) * (1 - Math.exp(-dt * 2.5));
    const face = Math.PI * 1.5 + Math.sin(t * 0.35 + o.ph) * 0.3, libre = tourne.rotation.y + dt * 0.18;
    const d = THREE.MathUtils.euclideanModulo(face - libre + Math.PI / 2, Math.PI) - Math.PI / 2;        // deux mots, un de chaque côté : au plus court
    tourne.rotation.y = libre + d * (1 - Math.exp(-dt * 3)) * o.vise;
    const e = THREE.MathUtils.clamp(envol * 1.9 - (i % 13) * 0.07, 0, 1), h = e * e * (3 - 2 * e);
    g.position.set(o.base.x * (1 + h * (0.8 + (i % 4) * 1.5)) + Math.sin(t * 0.4 + o.ph) * (0.04 + h * 0.5), o.base.y + Math.sin(t * 0.8 + o.ph) * (0.025 + h * 0.15) + h * (4.6 + ((i * 7) % 5) * 1.25 + i * 0.75), o.base.z - h * 6);
    ms.uniforms.uC.value.set(g.position.x, g.position.z); sol.position.y = 0.02 - g.position.y;            // la lumière reste à plat sur l'eau, même quand la lanterne tangue
    flotte.rotation.z = Math.sin(t * 0.7 + o.ph) * 0.025; flotte.rotation.x = Math.sin(t * 0.55 + o.ph * 2) * 0.02;
  };
  return o;
}
