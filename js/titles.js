/* Titres de chapitres : une grande ligne en darija (arabe) + le français + un sous-titre, à hauteur
   d'yeux au milieu du couloir. Invisibles de loin : ils APPARAISSENT en se « développant » comme une
   pellicule qui brûle à l'envers (braises sur les bords des fragments), et quand on entre dedans ils
   BRÛLENT et se désagrègent. Le volume vient de tranches empilées (fausse extrusion), et le bassin
   les reflète. L'arabe est dessiné par le navigateur (formes liées correctes), pas en géométrie. */
import * as THREE from "three";
import { LEGER, liberer } from "./qualite.js?v=60";
import { TITRES, TITRES_INVERSES } from "./data.js?v=60";
import { Z_DEPART } from "./camera.js?v=60";
import { apparition, desintegration } from "./sons.js?v=60";

const LARGEUR = 6.3;      // m (le couloir fait 7 m)
const Y = 2.0;           // centre du titre, à peine au-dessus des yeux
const TRANCHES = 7, PAS = 0.022;

const NB = 64;             // lettres max par titre (arabe + latin ; le sous-titre ne bouge pas)
// limites des 3 lignes (arabe | latin | sous-titre) : mesurées sur le dessin, à mi-chemin entre le bas
// d'une ligne et le haut de la suivante (sinon le haut des lettres latines dépasse dans la bande de
// l'arabe et suit les lettres arabes quand elles bougent : les fins « cadres blancs »)

export function textureTitre(T) {
  const W = 2400, H = 1250, S = LEGER ? 0.6 : 1;     // tablette : canvas plus petit (mémoire), même mise en page
  const c = document.createElement("canvas"); c.width = W * S; c.height = H * S;
  const ctx = c.getContext("2d"); ctx.scale(S, S);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff";
  // chaque caractère devient une « lettre » qu'on pourra déplacer seule : on note sa colonne (x0, x1)
  const lettres = [];
  const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ar", { granularity: "grapheme" }) : null;
  const graphemes = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);
  function noter(txt, ligne, yCentre, amp, rtl) {
    const g = graphemes(txt), tot = ctx.measureText(txt).width;
    let pre = "";
    for (const ch of g) {
      const a = ctx.measureText(pre).width; pre += ch; const b = ctx.measureText(pre).width;
      if (ch.trim() === "") continue;
      const x0 = rtl ? W / 2 + tot / 2 - b : W / 2 - tot / 2 + a, x1 = rtl ? W / 2 + tot / 2 - a : W / 2 - tot / 2 + b;
      if (lettres.length < NB) lettres.push({ ligne, x0, x1, cx: (x0 + x1) / 2, cy: yCentre, amp });
    }
  }
  // l'arabe, énorme
  let t = 560; ctx.font = `400 ${t}px "Rakkas"`; ctx.direction = "rtl";
  while (ctx.measureText(T.ar).width > W * 0.96) { t -= 10; ctx.font = `400 ${t}px "Rakkas"`; }
  ctx.fillText(T.ar, W / 2, 600);
  const basAr = 600 + ctx.measureText(T.ar).actualBoundingBoxDescent;
  noter(T.ar, 0, 600 - t * 0.32, 1, true);
  ctx.direction = "ltr";
  // ligne latine : slab d'affiche (étiquettes de conserves, enseignes peintes), plus de Bodoni
  let f = 150; ctx.font = `400 ${f}px "Alfa Slab One"`; if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  while (ctx.measureText(T.fr).width > W * 0.86) { f -= 6; ctx.font = `400 ${f}px "Alfa Slab One"`; }
  ctx.fillText(T.fr, W / 2, 900); noter(T.fr, 1, 900 - f * 0.36, 0.55, false);
  const mFr = ctx.measureText(T.fr), hautFr = 900 - mFr.actualBoundingBoxAscent, basFr = 900 + mFr.actualBoundingBoxDescent;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  // sous-titre
  ctx.font = `600 58px "Manrope"`; ctx.globalAlpha = 0.85;
  ctx.fillText(T.sous, W / 2, 1060);
  const hautSous = 1060 - ctx.measureText(T.sous).actualBoundingBoxAscent;
  const b0 = hautFr > basAr ? (basAr + hautFr) / 2 : hautFr - 2, b1 = (basFr + hautSous) / 2;
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  return { tex, ratio: W / H, lettres: creerLettres(lettres, W, H, [1 - b0 / H, 1 - b1 / H]) };
}

/* Au survol, le texte ondule comme une étoffe soulevée : chaque ligne a NN « nœuds » répartis sur sa
   largeur, chacun avec son décalage (x, y) suivi par un ressort. Entre deux nœuds, le décalage est
   interpolé en douceur : les lettres se soulèvent ENTIÈRES (aucune découpe), s'écartent un peu autour
   de la souris, puis retombent en rebondissant. */
const NN = 24;
function creerLettres(L, W, H, bandes) {
  const R = W / H;
  const lignes = [0, 1, 2].map((k) => { const l = L.find((x) => x.ligne === k); return { cy: l ? 1 - l.cy / H : 0.5, amp: l ? l.amp : 0 }; });
  const uN = Array.from({ length: NN * 3 }, () => new THREE.Vector2());
  const etat = uN.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  let calme = true;
  function maj(dt, souris) {
    if (calme && !souris) return;
    calme = !souris;
    const n = Math.max(1, Math.round(dt / 0.008)), h = dt / n;
    for (let k = 0; k < 3; k++) {
      const { cy, amp } = lignes[k];
      for (let i = 0; i < NN; i++) {
        const e = etat[k * NN + i];
        let tx = 0, ty = 0;
        if (souris && amp) {
          const dx = (i / (NN - 1) - souris.x) * R, dy = cy - souris.y;
          const g = Math.exp(-(dx * dx) / 0.05 - (dy * dy) / 0.03);
          ty = 0.04 * amp * g;
          tx = Math.sign(dx) * Math.min(Math.abs(dx), 0.25) * 0.05 * amp * g / R;
        }
        for (let j = 0; j < n; j++) {
          e.vx += ((tx - e.x) * 120 - e.vx * 8) * h; e.x += e.vx * h;
          e.vy += ((ty - e.y) * 120 - e.vy * 8) * h; e.y += e.vy * h;
        }
        if (Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.vx) + Math.abs(e.vy) > 1e-4) calme = false;
        uN[k * NN + i].set(e.x, e.y);
      }
    }
  }
  return { uniforms: { uN: { value: uN }, uRatio: { value: R }, uBandes: { value: new THREE.Vector2(...bandes) } }, maj };
}

export const vertTitre = /* glsl */`
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
export const fragTitre = /* glsl */`
  uniform sampler2D map; uniform vec2 uN[${NN * 3}]; uniform float uApp, uDisp, uTemps, uSombre, uGraine, uGras, uRatio; uniform vec2 uSouris, uBandes;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * n(p); p *= 2.07; a *= 0.5; } return v; }
  void main() {
    // chaque ligne ondule : décalage interpolé entre ses nœuds, on va chercher le texte à sa nouvelle place
    float a = 0.0;
    vec2 gx = dFdx(vUv), gy = dFdy(vUv);
    float u = clamp(vUv.x, 0.0, 1.0) * ${NN - 1}.0;
    int i0 = int(min(floor(u), ${NN - 2}.0)); float f = smoothstep(0.0, 1.0, u - float(i0));
    for (int L = 0; L < 3; L++) {
      float haut = L == 0 ? 1.0 : (L == 1 ? uBandes.x : uBandes.y);
      float bas = L == 0 ? uBandes.x : (L == 1 ? uBandes.y : 0.0);
      vec2 o = mix(uN[L * ${NN} + i0], uN[L * ${NN} + i0 + 1], f);
      vec2 q = vUv - o;
      if (q.y > haut || q.y <= bas) continue;
      if (L == 2 && uSombre < 0.99) continue;          // la phrase du dessous : seulement sur la face avant (plus d'épaisseur floue)
      a = max(a, textureGrad(map, q, gx, gy).a);
    }
    if (a < 0.02) discard;
    // apparition : des fragments se « développent » depuis le noir
    float nA = fbm(vUv * vec2(7.0, 4.2) + uGraine);
    float sA = uApp * 1.3 - 0.15;
    float visA = 1.0 - smoothstep(sA - 0.06, sA - 0.02, nA);
    float braiseA = (1.0 - smoothstep(0.0, 0.09, abs(nA - sA))) * step(0.001, uApp) * step(uApp, 0.999);
    // disparition : ça brûle, du bas vers le haut et par plaques
    float nD = fbm(vUv * vec2(5.0, 3.0) - uGraine * 1.7 + vec2(0.0, uTemps * 0.05)) * 0.8 + 0.12;
    float sD = uDisp * 1.35;
    float visD = smoothstep(sD, sD + 0.04, nD);
    float braiseD = (1.0 - smoothstep(0.0, 0.07, abs(nD - sD))) * step(0.001, uDisp);
    float carbone = (1.0 - smoothstep(sD, sD + 0.14, nD)) * step(0.001, uDisp);   // bords noircis
    float vis = visA * visD;
    vec3 creme = vec3(0.93, 0.89, 0.82) * uSombre;
    vec3 col = mix(creme, creme * 0.15, carbone * 0.8);
    float scint = 0.8 + 0.2 * sin(uTemps * 31.0 + vUv.x * 40.0);
    vec3 braise = mix(vec3(1.0, 0.33, 0.05), vec3(1.0, 0.85, 0.5), 0.5 + 0.5 * sin(uTemps * 7.0 + vUv.y * 30.0)) * 2.2 * scint;
    float b = max(braiseA, braiseD);
    col = mix(col, braise, b);
    float alpha = a * max(vis, b * 0.9);
    if (alpha < 0.01) discard;
  #ifdef INVERSE
    // tranche de face en « négatif » : elle inverse ce qu'il y a derrière (blending 1-dst)
    gl_FragColor = vec4(vec3(alpha * (1.0 - b)) + braise * b * alpha * 0.5, alpha);
  #else
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
    #include <fog_fragment>
  #endif
  }`;

export async function creerTitres(scene) {
  await Promise.all([document.fonts.load('400 100px "Rakkas"', "عندي"), document.fonts.load('400 100px "Alfa Slab One"'), document.fonts.load('400 58px "Manrope"')]);
  const titres = [];
  TITRES.forEach((T, i) => {
    const { tex, ratio, lettres } = textureTitre(T);
    const g = new THREE.Group(); g.position.set(0, Y, T.z); scene.add(g);
    const geo = new THREE.PlaneGeometry(LARGEUR, LARGEUR / ratio);
    const mats = [];
    for (let k = TRANCHES - 1; k >= 0; k--) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: vertTitre, fragmentShader: fragTitre, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
          map: { value: tex }, uApp: { value: 0 }, uDisp: { value: 0 }, uTemps: { value: 0 },
          uSombre: { value: k === 0 ? 1.0 : 0.5 - k * 0.04 }, uGraine: { value: i * 13.7 }, uGras: { value: 0 }, uSouris: { value: new THREE.Vector2(0.5, 0.5) },
        }]),
      });
      Object.assign(mat.uniforms, lettres.uniforms);   // partagés (pas clonés) : un seul jeu de décalages
      liberer(mat.uniforms.map.value);                 // tablette : canvas vidé après envoi à la carte graphique
      if (TITRES_INVERSES && k === 0) {
        mat.defines = { INVERSE: "" };
        mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation;
        mat.blendSrc = THREE.OneMinusDstColorFactor; mat.blendDst = THREE.OneMinusSrcColorFactor;
      }
      const m = new THREE.Mesh(geo, mat);
      m.position.z = -k * PAS; m.renderOrder = 10 - k;
      g.add(m); mats.push(mat);
    }
    g.children[TRANCHES - 1].userData.titre = true;
    titres.push({ z: T.z, g, mats, lettres, intro: !!T.intro, app: 0, disp: 0, face: g.children[TRANCHES - 1] });
  });

  // apparition ET disparition lentes : la cible dépend de la distance, mais on ne la suit qu'à vitesse
  // limitée (même en scrollant vite, ça prend quelques secondes)
  const suivre = (v, c, dt, vit) => v + THREE.MathUtils.clamp(c - v, -vit * dt, vit * dt);
  function maj(camZ, t, dt = 0.016, survol = null) {
    for (const T of titres) {
      const d = camZ - T.z;                                         // distance restante (négative = traversé)
      const app = T.intro
        ? THREE.MathUtils.smoothstep(Z_DEPART - camZ, 0.4, 7.5)    // titre de l'expo : se développe lentement sur les premiers mètres
        : THREE.MathUtils.smoothstep(25 - d, 0, 8);                // invisible au loin, apparaît vers 25 → 17 m
      const disp = THREE.MathUtils.smoothstep(12 - d, 0, 10);        // brûle doucement, de 12 m à 2 m
      const a0 = T.app, d0 = T.disp;
      T.app = suivre(T.app, app, dt, 0.32); T.disp = suivre(T.disp, disp, dt, 0.3);
      // un son quand le titre commence à apparaître, un autre quand il se désintègre
      if (a0 <= 0.04 && T.app > 0.04 && T.disp < 0.05) apparition();
      if (d0 <= 0.04 && T.disp > 0.04) desintegration();
      // survol : les lettres sous la souris se soulèvent (même taille, seule leur place change)
      if (T.g.visible || T.app > 0) T.lettres.maj(dt, survol && survol.object === T.face && T.disp < 0.05 ? survol.uv : null);
      T.g.visible = T.app > 0.001 && T.disp < 0.999;
      for (const m of T.mats) { m.uniforms.uApp.value = T.app; m.uniforms.uDisp.value = T.disp; m.uniforms.uTemps.value = t; }
    }
  }
  return { maj, faces: titres.map((T) => T.face), groupes: titres.map((T) => T.g) };
}
