/* Le ciel au-dessus de la ruelle : de vraies étoiles en 3D, très haut (on les voit glisser lentement en
   avançant : parallaxe), qui scintillent. Un clic vers le ciel = on lève la tête, la ruelle s'efface
   dans la nuit. Là-haut, trois constellations des ciels africains se tracent toutes seules, puis leur
   nom et leur histoire s'écrivent à côté.
   Sources : Royal Museums Greenwich, « South African star myths ». */
import * as THREE from "three";
import { COULOIR } from "./data.js?v=64";
import { trait, plume } from "./sons.js?v=64";

export const CONSTELLATIONS = [
  { nom: "Les trois cochons et les trois chiens", peuple: "Tswana · « dintsa le dikolobe »", texte: "Les trois étoiles de la ceinture d'Orion sont trois cochons ; les trois de l'épée, trois chiens qui les poursuivent.",
    az: 2, el: 63, pts: [[-3.2, -1.1], [0, 0], [3.2, 1.1], [0.6, -4.6], [0.9, -6.3], [1.2, -8]], liens: [[0, 1], [1, 2], [3, 4], [4, 5]] },
  { nom: "IsiLimela, les étoiles qui creusent", peuple: "Xhosa · les Pléiades", texte: "Quand elles apparaissent, il est temps de bêcher la terre. Les hommes comptaient leurs années à partir de leur retour, en juin.",
    az: -34, el: 70, pts: [[0, 0], [1.1, 0.5], [2.0, -0.2], [1.4, -1.1], [0.3, -1.3], [-0.8, -0.7], [2.9, 0.6]], liens: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6]] },
  { nom: "Thutlwa, les girafes", peuple: "Venda · la Croix du Sud et les pointeurs", texte: "« Ce qui s'élève au-dessus des arbres. » Quand les girafes frôlent les arbres le soir, il faut finir de semer.",
    az: 36, el: 63, pts: [[0, 3.2], [0, -3.2], [-2.2, 0.2], [2.1, 0.7], [6.5, -2.2], [9.6, -3.4]], liens: [[0, 1], [2, 3], [4, 5]] },
];

const vert = `attribute float aTaille, aPh; uniform float uT, uPx; varying float vA;
  void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
    vA = 0.55 + 0.45 * sin(uT * (1.3 + fract(aPh) * 2.0) + aPh * 6.28);
    gl_PointSize = aTaille * uPx; }`;
const frag = `uniform vec3 uC; uniform float uO; varying float vA;
  void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.0, r); a = a * a + exp(-r * r * 120.0);
    gl_FragColor = vec4(pow(uC, vec3(2.2)) * 1.4, a * vA * uO); }`;

export function creerCiel(scene, camera) {
  const px = Math.min(devicePixelRatio, 2);
  /* ---------- le champ d'étoiles (fixe dans le monde → parallaxe) ---------- */
  const N = 950, pos = new Float32Array(N * 3), taille = new Float32Array(N), ph = new Float32Array(N);
  const z0 = COULOIR.debut + 40, z1 = COULOIR.fin - 80;
  for (let i = 0; i < N; i++) {
    const y = 26 + Math.pow(Math.random(), 0.7) * 60;
    pos.set([(Math.random() - 0.5) * (60 + y * 1.5), y, z1 + Math.random() * (z0 - z1)], i * 3);
    taille[i] = Math.random() < 0.06 ? 3.2 + Math.random() * 1.6 : 1.1 + Math.random() * 1.5; ph[i] = Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("aTaille", new THREE.BufferAttribute(taille, 1)); geo.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const matChamp = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: px }, uC: { value: new THREE.Color(0xdfe6ff) }, uO: { value: 0.75 } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const champ = new THREE.Points(geo, matChamp); champ.frustumCulled = false; champ.renderOrder = -1; scene.add(champ);

  /* ---------- constellations : une coupole qui suit la position de la caméra ---------- */
  const dome = new THREE.Group(); scene.add(dome);
  const R = 60, DEG = Math.PI / 180, ECH = 1.7;
  const dirDe = (az, el) => new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
  const cons = CONSTELLATIONS.map((C, ci) => {
    const centre = dirDe(C.az, C.el);
    const droite = new THREE.Vector3(0, 1, 0).cross(centre).normalize().negate(), haut = centre.clone().cross(droite).normalize().negate();
    const pts = C.pts.map(([x, y]) => centre.clone().addScaledVector(droite, x * ECH * DEG).addScaledVector(haut, y * ECH * DEG).normalize().multiplyScalar(R));
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setAttribute("aTaille", new THREE.BufferAttribute(new Float32Array(pts.length).fill(12), 1)); g.setAttribute("aPh", new THREE.BufferAttribute(new Float32Array(pts.length).map(() => Math.random() * 10), 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uT: matChamp.uniforms.uT, uPx: { value: px }, uC: { value: new THREE.Color(0xfff1d6) }, uO: { value: 0 } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; dome.add(p);
    const liens = C.liens.map(([a, b]) => {
      const lg = new THREE.BufferGeometry().setFromPoints([pts[a].clone(), pts[a].clone()]);
      const l = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      l.frustumCulled = false; dome.add(l); return { a, b, l, k: 0 };
    });
    return { C, pts, m, liens };
  });

  /* ---------- textes (DOM) : une introduction, puis une légende à côté de chaque constellation ---------- */
  const intro = document.createElement("div"); intro.className = "ciel-intro";
  intro.innerHTML = "<b>Le ciel au-dessus de la ruelle</b><p>Les mêmes étoiles que Hajjaj voyait enfant à Larache. Sur tout le continent, chaque peuple y lit ses propres histoires : des animaux, des saisons, le temps de semer.</p><p class=\"ciel-jenny\">« Hassan n'a pas vraiment ce concept de frontière. Il est africain. La plupart des frontières en Afrique ont été tracées à la règle, par l'Europe et les colonisateurs. »<cite>Jenny Fremont, directrice du studio</cite></p>";
  document.body.appendChild(intro);
  const aide = document.createElement("p"); aide.className = "ciel-aide"; aide.textContent = "Échap, molette ou clic en bas pour redescendre"; document.body.appendChild(aide);
  cons.forEach((K) => {
    const el = document.createElement("div"); el.className = "constellation";
    el.innerHTML = `<small>${K.C.peuple}</small><b>${K.C.nom}</b><p>${K.C.texte}</p>`;
    document.body.appendChild(el); K.el = el;
    // centre de la constellation, pour placer sa légende à côté
    K.centre = K.pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / K.pts.length);
    K.bas = K.pts.reduce((m, p) => Math.min(m, p.y), Infinity);
  });

  const v = new THREE.Vector3();
  const api = {
    champ, dome,
    k: 0, actif: false, t0: 0,
    ouvrir() { api.actif = true; api.t0 = performance.now(); intro.classList.add("visible"); aide.classList.add("visible"); },
    fermer() { api.actif = false; intro.classList.remove("visible"); aide.classList.remove("visible"); cons.forEach((K) => K.el.classList.remove("visible")); },
    maj(dt, t) {
      matChamp.uniforms.uT.value = t;
      dome.position.copy(camera.position);
      const o = THREE.MathUtils.smoothstep(api.k, 0.3, 1);
      const ecoule = api.actif ? (performance.now() - api.t0) / 1000 : 0;
      cons.forEach((K, ci) => {
        K.m.uniforms.uO.value = o;
        // d'abord les traits (l'un après l'autre), ensuite la légende
        const debut = 1.6 + ci * 1.3;
        K.liens.forEach((L, li) => {
          const cible = api.actif ? THREE.MathUtils.clamp((ecoule - debut - li * 0.35) / 0.7, 0, 1) : 0;
          const k0 = L.k;
          L.k += (cible - L.k) * (1 - Math.exp(-dt * (api.actif ? 6 : 3)));
          if (api.actif && k0 < 0.03 && L.k >= 0.03) trait(ci * 3 + li);          // chaque trait qui se trace chante
          const p = L.l.geometry.attributes.position; const a = K.pts[L.a], b = K.pts[L.b];
          p.setXYZ(1, a.x + (b.x - a.x) * L.k, a.y + (b.y - a.y) * L.k, a.z + (b.z - a.z) * L.k); p.needsUpdate = true;
          L.l.material.opacity = 0.7 * o; L.l.visible = L.k > 0.01 && o > 0.01;
        });
        const prete = api.actif && ecoule > debut + K.liens.length * 0.35 + 0.6;
        if (prete && !K.el.classList.contains("visible")) K.tPlume = 1.8;     // la légende s'écrit : la plume
        if (K.tPlume > 0) { K.tPlume -= dt; plume(); }
        K.el.classList.toggle("visible", prete);
        if (api.k > 0.05) {
          v.copy(K.centre).add(dome.position).project(camera);
          const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
          K.el.style.transform = `translate(${Math.round(THREE.MathUtils.clamp(x, 0, innerWidth - 290))}px, ${Math.round(THREE.MathUtils.clamp(y, 150, innerHeight - 250))}px)`;
        }
      });
    },
  };
  return api;
}
