/* Le ciel au-dessus de la ruelle : de vraies étoiles en 3D, très haut (on les voit glisser lentement en
   avançant : parallaxe), qui scintillent. Un clic vers le ciel = on lève la tête. Là-haut, trois
   constellations des ciels africains, à relier en cliquant sur leurs étoiles ; une fois reliées,
   leur nom et leur histoire s'écrivent.
   Sources : Royal Museums Greenwich, « South African star myths ». */
import * as THREE from "three";
import { COULOIR } from "./data.js";
import { note } from "./peint.js";

export const CONSTELLATIONS = [
  { nom: "Les trois cochons et les trois chiens", peuple: "Tswana · « dintsa le dikolobe »", texte: "Les trois étoiles de la ceinture d'Orion sont trois cochons ; les trois de l'épée, trois chiens qui les poursuivent.",
    az: 0, el: 58, pts: [[-3.2, -1.1], [0, 0], [3.2, 1.1], [0.6, -4.6], [0.9, -6.3], [1.2, -8]], liens: [[0, 1], [1, 2], [3, 4], [4, 5]] },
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
    gl_FragColor = vec4(uC, a * vA * uO); }`;

export function creerCiel(scene, camera) {
  const px = Math.min(devicePixelRatio, 2);
  /* ---------- le champ d'étoiles (fixe dans le monde → parallaxe) ---------- */
  const N = 2200, pos = new Float32Array(N * 3), taille = new Float32Array(N), ph = new Float32Array(N);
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
  const etoiles = [];
  const cons = CONSTELLATIONS.map((C, ci) => {
    const centre = dirDe(C.az, C.el);
    const droite = new THREE.Vector3(0, 1, 0).cross(centre).normalize().negate(), haut = centre.clone().cross(droite).normalize().negate();
    const pts = C.pts.map(([x, y]) => centre.clone().addScaledVector(droite, x * ECH * DEG).addScaledVector(haut, y * ECH * DEG).normalize().multiplyScalar(R));
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setAttribute("aTaille", new THREE.BufferAttribute(new Float32Array(pts.length).fill(9), 1)); g.setAttribute("aPh", new THREE.BufferAttribute(new Float32Array(pts.length).map(() => Math.random() * 10), 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uT: matChamp.uniforms.uT, uPx: { value: px }, uC: { value: new THREE.Color(0xfff1d6) }, uO: { value: 0 } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; dome.add(p);
    const tailles = g.attributes.aTaille;
    const liens = C.liens.map(([a, b]) => {
      const lg = new THREE.BufferGeometry().setFromPoints([pts[a].clone(), pts[a].clone()]);
      const l = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      l.frustumCulled = false; dome.add(l); return { a, b, l, k: 0 };
    });
    pts.forEach((v, i) => etoiles.push({ ci, i, v }));
    return { C, pts, m, tailles, liens, pris: new Set(), fini: false };
  });

  /* ---------- texte (DOM) ---------- */
  const boite = document.createElement("div"); boite.className = "constellation";
  boite.innerHTML = '<small></small><b></b><p></p>'; document.body.appendChild(boite);
  const aide = document.createElement("p"); aide.className = "ciel-aide"; aide.textContent = "Reliez les étoiles en cliquant dessus · Échap ou molette pour redescendre"; document.body.appendChild(aide);
  const montrer = (C) => { boite.children[0].textContent = C.peuple; boite.children[1].textContent = C.nom; boite.children[2].textContent = C.texte; boite.classList.add("visible"); };

  const v = new THREE.Vector3();
  const ecran = (w) => { v.copy(w).add(dome.position).project(camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, devant: v.z < 1 }; };
  const proche = (x, y) => {
    let best = null, d0 = 26;
    for (const e of etoiles) { const s = ecran(e.v); if (!s.devant) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < d0) { d0 = d; best = e; } }
    return best;
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTES = [74, 76, 79, 81, 83, 86, 88];
  const api = {
    k: 0, actif: false, survolee: null,
    ouvrir() { api.actif = true; aide.classList.add("visible"); },
    fermer() { api.actif = false; aide.classList.remove("visible"); boite.classList.remove("visible"); },
    survol(x, y) { api.survolee = api.actif ? proche(x, y) : null; return !!api.survolee; },
    clic(x, y) {
      const e = proche(x, y); if (!e) return false;
      const K = cons[e.ci];
      if (!K.pris.has(e.i)) { K.pris.add(e.i); note(hz(NOTES[K.pris.size % NOTES.length]), { duree: 1.8, gain: 0.07 }); note(hz(NOTES[K.pris.size % NOTES.length] + 12), { duree: 0.8, gain: 0.02 }); }
      if (!K.fini && K.pris.size === K.pts.length) { K.fini = true; setTimeout(() => montrer(K.C), 700); }
      else if (K.fini) montrer(K.C);
      return true;
    },
    maj(dt, t) {
      matChamp.uniforms.uT.value = t;
      dome.position.copy(camera.position);
      const o = THREE.MathUtils.smoothstep(api.k, 0.3, 1);
      for (const K of cons) {
        K.m.uniforms.uO.value = o;
        K.pts.forEach((_, i) => K.tailles.setX(i, (K.pris.has(i) ? 16 : 11) + (api.survolee && cons[api.survolee.ci] === K && api.survolee.i === i ? 6 : 0)));
        K.tailles.needsUpdate = true;
        for (const L of K.liens) {
          const cible = K.pris.has(L.a) && K.pris.has(L.b) ? 1 : 0;
          L.k += (cible - L.k) * (1 - Math.exp(-dt * 3));
          const p = L.l.geometry.attributes.position; const a = K.pts[L.a], b = K.pts[L.b];
          p.setXYZ(1, a.x + (b.x - a.x) * L.k, a.y + (b.y - a.y) * L.k, a.z + (b.z - a.z) * L.k); p.needsUpdate = true;
          L.l.material.opacity = 0.8 * o; L.l.visible = L.k > 0.01 && o > 0.01;
        }
      }
    },
  };
  return api;
}
