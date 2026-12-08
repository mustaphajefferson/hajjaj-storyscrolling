/* Titres de chapitres : une grande ligne en darija (arabe) + le français + un sous-titre, à hauteur
   d'yeux au milieu du couloir. Invisibles de loin : ils APPARAISSENT en se « développant » comme une
   pellicule qui brûle à l'envers (braises sur les bords des fragments), et quand on entre dedans ils
   BRÛLENT et se désagrègent. Le volume vient de tranches empilées (fausse extrusion), et le bassin
   les reflète. L'arabe est dessiné par le navigateur (formes liées correctes), pas en géométrie. */
import * as THREE from "three";
import { TITRES, TITRES_INVERSES } from "./data.js";
import { Z_DEPART } from "./camera.js";

const LARGEUR = 6.3;      // m (le couloir fait 7 m)
const Y = 2.0;           // centre du titre, à peine au-dessus des yeux
const TRANCHES = 7, PAS = 0.022;

function textureTitre(T) {
  const W = 2400, H = 1250;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff";
  // l'arabe, énorme
  let t = 560; ctx.font = `400 ${t}px "Rakkas"`; ctx.direction = "rtl";
  while (ctx.measureText(T.ar).width > W * 0.96) { t -= 10; ctx.font = `400 ${t}px "Rakkas"`; }
  ctx.fillText(T.ar, W / 2, 600);
  ctx.direction = "ltr";
  // le français
  // ligne latine : slab d'affiche (étiquettes de conserves, enseignes peintes), plus de Bodoni
  let f = 150; ctx.font = `400 ${f}px "Alfa Slab One"`; if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  while (ctx.measureText(T.fr).width > W * 0.86) { f -= 6; ctx.font = `400 ${f}px "Alfa Slab One"`; }
  ctx.fillText(T.fr, W / 2, 900); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  // sous-titre
  ctx.font = `400 58px "Manrope"`; ctx.globalAlpha = 0.85;
  ctx.fillText(T.sous, W / 2, 1060);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  return { tex, ratio: W / H };
}

const vert = /* glsl */`
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const frag = /* glsl */`
  uniform sampler2D map; uniform float uApp, uDisp, uTemps, uSombre, uGraine, uGras; uniform vec2 uSouris;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * n(p); p *= 2.07; a *= 0.5; } return v; }
  void main() {
    float a = texture2D(map, vUv).a;
    // survol : les lettres s'épaississent (on « grossit » le tracé autour de la souris), comme un passage en gras
    float gr = uGras * (1.0 - smoothstep(0.08, 0.42, length((vUv - uSouris) * vec2(1.9, 1.0))));
    if (gr > 0.01) {
      float r = gr * 0.0065;
      for (int k = 0; k < 8; k++) { float ang = float(k) * 0.785; a = max(a, texture2D(map, vUv + vec2(cos(ang), sin(ang) * 1.9) * r).a); }
      a = max(a, texture2D(map, vUv + vec2(r * 0.5, 0.0)).a);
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
    const { tex, ratio } = textureTitre(T);
    const g = new THREE.Group(); g.position.set(0, Y, T.z); scene.add(g);
    const geo = new THREE.PlaneGeometry(LARGEUR, LARGEUR / ratio);
    const mats = [];
    for (let k = TRANCHES - 1; k >= 0; k--) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
          map: { value: tex }, uApp: { value: 0 }, uDisp: { value: 0 }, uTemps: { value: 0 },
          uSombre: { value: k === 0 ? 1.0 : 0.5 - k * 0.04 }, uGraine: { value: i * 13.7 }, uGras: { value: 0 }, uSouris: { value: new THREE.Vector2(0.5, 0.5) },
        }]),
      });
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
    titres.push({ z: T.z, g, mats, intro: !!T.intro, app: 0, disp: 0, gras: 0, face: g.children[TRANCHES - 1] });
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
      T.app = suivre(T.app, app, dt, 0.32); T.disp = suivre(T.disp, disp, dt, 0.3);
      T.gras = suivre(T.gras, survol && survol.object === T.face ? 1 : 0, dt, 2.5);
      if (survol && survol.object === T.face) T.mats[TRANCHES - 1 - 0] && T.mats.forEach((m) => m.uniforms.uSouris.value.lerp(survol.uv, 0.25));
      T.g.visible = T.app > 0.001 && T.disp < 0.999;
      for (const m of T.mats) { m.uniforms.uApp.value = T.app; m.uniforms.uDisp.value = T.disp; m.uniforms.uTemps.value = t; m.uniforms.uGras.value = T.gras; }
    }
  }
  return { maj, faces: titres.map((T) => T.face) };
}
