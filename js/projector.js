/* Le projecteur de diapositives (à carrousel rond) posé sur un tabouret-caisse, qui projette les
   portraits sur le mur. Faisceau de lumière visible dans la poussière, image qui scintille un peu,
   le carrousel tourne d'un cran à chaque diapo. Quand on s'est approché : clic = diapo suivante. */
import * as THREE from "three";
import { PROJECTION } from "./data.js";
import { groupeMur, texteMur } from "./paintings.js";
import { ajouterLampe } from "./lights.js";

const ECRAN_L = 3.0, ECRAN_H = 2.0, ECRAN_Y = 2.15;
const DUREE = 5.5;    // secondes par diapo

const vertEcran = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const fragEcran = /* glsl */`
  uniform sampler2D uA, uB; uniform vec2 uRA, uRB; uniform float uMix, uTemps, uFlash, uAllume;
  varying vec2 vUv;
  // l'image est « contenue » dans l'écran (bandes noires si le format diffère)
  vec4 lire(sampler2D t, vec2 ratio, vec2 uv){
    float re = ${(ECRAN_L / ECRAN_H).toFixed(4)};
    vec2 s = ratio.x / ratio.y > re ? vec2(1.0, re / (ratio.x / ratio.y)) : vec2((ratio.x / ratio.y) / re, 1.0);
    vec2 p = (uv - 0.5) / s + 0.5;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return vec4(0.0);
    return texture2D(t, p);
  }
  void main(){
    vec4 a = lire(uA, uRA, vUv), b = lire(uB, uRB, vUv);
    vec3 c = mix(a.rgb, b.rgb, uMix);
    // lumière de lampe : centre plus chaud et plus fort, bords qui tombent
    float v = smoothstep(0.85, 0.2, length((vUv - 0.5) * vec2(1.0, 1.3)));
    float sc = 0.96 + 0.04 * sin(uTemps * 47.0) * sin(uTemps * 13.0);
    c *= (0.55 + 0.6 * v) * sc;
    c += vec3(1.0, 0.93, 0.8) * uFlash * 0.5 * v;
    float bord = smoothstep(0.0, 0.012, vUv.x) * smoothstep(1.0, 0.988, vUv.x) * smoothstep(0.0, 0.016, vUv.y) * smoothstep(1.0, 0.984, vUv.y);
    gl_FragColor = vec4(c * 1.25, 1.0) * bord * uAllume;
  }`;

// faisceau : cône ouvert, additif, plus dense près de l'objectif, avec un peu de « poussière » qui bouge
const fragFaisceau = /* glsl */`
  uniform float uTemps, uAllume; varying vec2 vUv; varying vec3 vP;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
  void main(){
    float le = vUv.y;                                // 0 objectif → 1 mur
    float a = (1.0 - le) * 0.10 + 0.02;
    float bords = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 3.0);
    float g = 0.85 + 0.15 * sin(vP.x * 9.0 + uTemps * 0.7) * sin(vP.y * 7.0 - uTemps * 0.5);
    gl_FragColor = vec4(vec3(1.0, 0.9, 0.75) * a * bords * g * uAllume, 1.0);
  }`;

export function creerProjection(scene, loader) {
  const P = PROJECTION;
  const g = groupeMur(scene, P.cote, P.z);
  const it = { type: "projection", ...P, groupe: g, survol: 0, k: 0, hauteurVue: ECRAN_H * 1.25, interactif: true, titre: "Projection" };

  // images
  const tex = P.images.map((n) => {
    const t = loader.load(`assets/oeuvres/${n}.jpg`, () => { t.userData.ratio.set(t.image.width, t.image.height); });
    t.colorSpace = THREE.SRGBColorSpace; t.userData.ratio = new THREE.Vector2(3, 4); return t;
  });
  const uni = {
    uA: { value: tex[0] }, uB: { value: tex[1] }, uRA: { value: tex[0].userData.ratio }, uRB: { value: tex[1].userData.ratio },
    uMix: { value: 0 }, uTemps: { value: 0 }, uFlash: { value: 0 }, uAllume: { value: 0 },
  };
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(ECRAN_L, ECRAN_H), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vertEcran, fragmentShader: fragEcran, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ecran.position.set(0, ECRAN_Y, 0.015); g.add(ecran);
  ecran.userData.station = it;

  // le projecteur, sur une caisse rouge renversée, contre le mur à côté de l'image
  const PX = 2.55, PZ = 1.25;
  const caisse = new THREE.Group(); caisse.position.set(PX, 0, PZ); g.add(caisse);
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.55 });
  const sombre = new THREE.MeshStandardMaterial({ color: 0x8a1218, roughness: 0.6 });
  for (const [w, h, d, x, y, z] of [[0.62, 0.04, 0.42, 0, 0.5, 0], [0.04, 0.5, 0.42, -0.29, 0.25, 0], [0.04, 0.5, 0.42, 0.29, 0.25, 0], [0.62, 0.5, 0.03, 0, 0.25, -0.195], [0.62, 0.5, 0.03, 0, 0.25, 0.195]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), Math.abs(z) > 0.1 ? sombre : rouge); b.position.set(x, y, z); caisse.add(b);
  }
  // deuxième caisse dessus pour monter à hauteur
  const c2 = caisse.clone(); c2.position.set(PX, 0.52, PZ); c2.rotation.y = 0.12; g.add(c2);
  const proj = new THREE.Group(); proj.position.set(PX, 1.12, PZ); g.add(proj);
  const creme = new THREE.MeshStandardMaterial({ color: 0xd9cdb4, roughness: 0.5 });
  const brun = new THREE.MeshStandardMaterial({ color: 0x3a2a1f, roughness: 0.45, metalness: 0.2 });
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.3), creme); corps.position.y = 0.08; proj.add(corps);
  const bandeau = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.03, 0.305), brun); bandeau.position.y = 0.04; proj.add(bandeau);
  const carrousel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.5 }));
  carrousel.position.y = 0.185; proj.add(carrousel);
  const crans = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.03, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.6, wireframe: false }));
  crans.position.y = 0.19; carrousel.add(crans);
  // l'objectif vise le centre de l'image
  const visee = new THREE.Vector3(0, ECRAN_Y, 0);
  proj.rotation.y = Math.atan2(visee.x - PX, visee.z - PZ);
  const objectif = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 24), brun);
  objectif.rotation.x = Math.PI / 2; objectif.position.set(0, 0.08, 0.2); proj.add(objectif);
  const verre = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), new THREE.MeshBasicMaterial({ color: 0xfff2d8, toneMapped: false }));
  verre.position.set(0, 0.08, 0.262); proj.add(verre);
  for (const c of proj.children) c.userData.station = it;

  // le faisceau : un cône de l'objectif jusqu'aux 4 coins de l'image
  g.updateMatrixWorld();
  const src = new THREE.Vector3(0, 0.08, 0.262).applyMatrix4(proj.matrix);
  const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * ECRAN_L / 2, ECRAN_Y + b * ECRAN_H / 2, 0.02));
  const geoF = new THREE.BufferGeometry();
  const pos = [], uv = [];
  for (let i = 0; i < 4; i++) {
    const A = coins[i], B = coins[(i + 1) % 4];
    pos.push(src.x, src.y, src.z, A.x, A.y, A.z, B.x, B.y, B.z); uv.push(0.5, 0, 0, 1, 1, 1);
  }
  geoF.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geoF.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const uniF = { uTemps: uni.uTemps, uAllume: uni.uAllume };
  const faisceau = new THREE.Mesh(geoF, new THREE.ShaderMaterial({
    uniforms: uniF, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: fragFaisceau,
  }));
  g.add(faisceau);

  // un peu de lumière réelle qui rebondit de l'image sur le sol et la caisse
  const rebond = new THREE.PointLight(0xffe2c0, 0, 5, 2); rebond.position.set(0, 1.4, 1.2); g.add(rebond);

  it.cible = ecran; it.cibles = [ecran, ...proj.children];
  it.lampe = ajouterLampe(g, new THREE.Vector3(PX, 3.6, PZ + 0.6), new THREE.Vector3(PX, 0.8, PZ), 0.35);
  texteMur(g, { date: "Diapositives", titre: "Le studio", technique: ["Portraits de la série My Rock Stars", "Cliquez sur l'image : diapo suivante", "Visuels provisoires"], paragraphes: ["Texte provisoire. Hajjaj installe son studio partout : dans la rue, dans un riad, dans une cour. Une natte au mur, des caisses, et la séance commence."] }, ECRAN_L, ECRAN_Y)
    .forEach((m) => (it.textes ||= []).push(m));

  let i = 0, tDiapo = 0, transit = 1, rotC = 0;
  function suivante() {
    uni.uA.value = tex[i % tex.length]; uni.uRA.value = tex[i % tex.length].userData.ratio;
    i++;
    uni.uB.value = tex[i % tex.length]; uni.uRB.value = tex[i % tex.length].userData.ratio;
    uni.uMix.value = 0; transit = 0; tDiapo = 0; uni.uFlash.value = 1;
    rotC += Math.PI * 2 / 40;
  }
  // l'image de départ = la première (uB affichée à uMix = 1)
  uni.uB.value = tex[0]; uni.uRB.value = tex[0].userData.ratio; uni.uMix.value = 1;

  it.saisir = () => { suivante(); return true; };
  it.glisser = () => {}; it.lacher = () => {};
  it.maj = (dt, t, camZ) => {
    const d = camZ - P.z;
    const allume = THREE.MathUtils.clamp(1 - (Math.abs(d + 3) - 6) / 10, 0, 1);
    uni.uAllume.value += (allume - uni.uAllume.value) * (1 - Math.exp(-dt * 2));
    if (uni.uAllume.value < 0.01) return;
    uni.uTemps.value = t;
    tDiapo += dt;
    if (tDiapo > DUREE && it.k < 0.5) suivante();
    if (transit < 1) { transit = Math.min(1, transit + dt * 2.2); uni.uMix.value = transit < 0.25 ? 0 : (transit - 0.25) / 0.75; }
    uni.uFlash.value *= Math.exp(-dt * 6);
    carrousel.rotation.y += (rotC - carrousel.rotation.y) * (1 - Math.exp(-dt * 10));
    rebond.intensity = 1.6 * uni.uAllume.value * (0.9 + 0.1 * Math.sin(t * 40));
    if (it.textes) for (const m of it.textes) m.material.opacity = THREE.MathUtils.smoothstep(it.k, 0.35, 1) * 0.95;
  };
  return it;
}
