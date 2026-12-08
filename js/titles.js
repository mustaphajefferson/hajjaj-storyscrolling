/* Titres de chapitres : une grande ligne en darija (arabe) + le français + un sous-titre, à hauteur
   d'yeux au milieu du couloir. Invisibles de loin : ils APPARAISSENT en se « développant » comme une
   pellicule qui brûle à l'envers (braises sur les bords des fragments), et quand on entre dedans ils
   BRÛLENT et se désagrègent. Le volume vient de tranches empilées (fausse extrusion), et le bassin
   les reflète. L'arabe est dessiné par le navigateur (formes liées correctes), pas en géométrie. */
import * as THREE from "three";
import { TITRES } from "./data.js";

const LARGEUR = 6.3;      // m (le couloir fait 7 m)
const Y = 1.85;           // centre du titre, à peine au-dessus des yeux
const TRANCHES = 7, PAS = 0.022;

function textureTitre(T) {
  const W = 2400, H = 1450;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff";
  // l'arabe, énorme
  let t = 560; ctx.font = `400 ${t}px "Rakkas"`; ctx.direction = "rtl";
  while (ctx.measureText(T.ar).width > W * 0.96) { t -= 10; ctx.font = `400 ${t}px "Rakkas"`; }
  ctx.fillText(T.ar, W / 2, 700);
  ctx.direction = "ltr";
  // le français : en grotesque très grasse, marqué dans le canal rouge (r = 0) pour être rempli de pois
  let f = 190; ctx.font = `800 ${f}px "Manrope"`; if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  while (ctx.measureText(T.fr).width > W * 0.9) { f -= 6; ctx.font = `800 ${f}px "Manrope"`; }
  ctx.fillStyle = "#00ffff"; ctx.fillText(T.fr, W / 2, 1060); ctx.fillStyle = "#fff";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  // sous-titre
  ctx.font = `400 58px "Manrope"`; ctx.globalAlpha = 0.85;
  ctx.fillText(T.sous, W / 2, 1230);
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
  uniform sampler2D map; uniform float uApp, uDisp, uTemps, uSombre, uGraine;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * n(p); p *= 2.07; a *= 0.5; } return v; }
  void main() {
    vec4 tx = texture2D(map, vUv);
    float a = tx.a;
    if (a < 0.02) discard;
    // ligne française : les lettres se remplissent de pois colorés (palette Hajjaj), de gauche à droite
    float fr = 1.0 - step(0.5, tx.r);
    vec3 couleurPois = vec3(0.0);
    if (fr > 0.5) {
      vec2 g = vUv * vec2(${(2400 / 1450 * 150).toFixed(1)}, 150.0);
      vec2 cell = floor(g), fp = fract(g) - 0.5;
      float hc = h(cell + uGraine);
      float prog = clamp(uApp * 2.2 - 0.9 - vUv.x * 0.9 + hc * 0.25, 0.0, 1.0);
      float r = 0.47 * smoothstep(0.0, 1.0, prog) + 0.035 * sin(uTemps * 3.0 + hc * 6.28) * prog;
      a *= 1.0 - smoothstep(r - 0.06, r, length(fp));
      if (a < 0.02) discard;
      int k = int(floor(hc * 6.0));
      couleurPois = k == 0 ? vec3(0.89,0.12,0.15) : k == 1 ? vec3(1.0,0.83,0.0) : k == 2 ? vec3(0.29,0.70,0.23) : k == 3 ? vec3(0.11,0.25,0.73) : k == 4 ? vec3(0.9,0.0,0.49) : vec3(1.0,0.48,0.0);
    }
    // apparition : des fragments se « développent » depuis le noir
    float nA = fbm(vUv * vec2(7.0, 4.2) + uGraine);
    float sA = uApp * 1.3 - 0.15;
    float visA = 1.0 - smoothstep(sA - 0.06, sA - 0.02, nA);
    float braiseA = (1.0 - smoothstep(0.0, 0.09, abs(nA - sA))) * step(0.001, uApp) * step(uApp, 0.999);
    // disparition : ça brûle, du bas vers le haut et par plaques
    float nD = fbm(vUv * vec2(5.0, 3.0) - uGraine * 1.7 + vec2(0.0, uTemps * 0.05)) * 0.8 + (1.0 - vUv.y) * 0.35;
    float sD = uDisp * 1.35;
    float visD = smoothstep(sD, sD + 0.04, nD);
    float braiseD = (1.0 - smoothstep(0.0, 0.07, abs(nD - sD))) * step(0.001, uDisp);
    float carbone = (1.0 - smoothstep(sD, sD + 0.14, nD)) * step(0.001, uDisp);   // bords noircis
    float vis = visA * visD;
    vec3 creme = vec3(0.93, 0.89, 0.82) * uSombre;
    vec3 base = fr > 0.5 ? couleurPois * (0.55 + 0.45 * uSombre) : creme;
    vec3 col = mix(base, base * 0.15, carbone * 0.8);
    float scint = 0.8 + 0.2 * sin(uTemps * 31.0 + vUv.x * 40.0);
    vec3 braise = mix(vec3(1.0, 0.33, 0.05), vec3(1.0, 0.85, 0.5), 0.5 + 0.5 * sin(uTemps * 7.0 + vUv.y * 30.0)) * 2.2 * scint;
    float b = max(braiseA, braiseD);
    col = mix(col, braise, b);
    float alpha = a * max(vis, b * 0.9);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export async function creerTitres(scene) {
  await Promise.all([document.fonts.load('400 100px "Rakkas"', "عندي"), document.fonts.load('400 100px "Bodoni Moda"'), document.fonts.load('400 58px "Manrope"')]);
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
          uSombre: { value: k === 0 ? 1 : 0.42 - k * 0.04 }, uGraine: { value: i * 13.7 },
        }]),
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.z = -k * PAS; m.renderOrder = 10 - k;
      g.add(m); mats.push(mat);
    }
    titres.push({ z: T.z, g, mats });
  });

  function maj(camZ, t) {
    for (const T of titres) {
      const d = camZ - T.z;                                         // distance restante (négative = traversé)
      const app = THREE.MathUtils.smoothstep(21 - d, 0, 6.5);        // invisible au loin, apparaît vers 21 → 14,5 m
      const disp = THREE.MathUtils.smoothstep(8 - d, 0, 5.5);        // brûle avant qu'on y arrive (8 m → 2,5 m)
      T.g.visible = app > 0.001 && disp < 0.999;
      for (const m of T.mats) { m.uniforms.uApp.value = app; m.uniforms.uDisp.value = disp; m.uniforms.uTemps.value = t; }
    }
  }
  return { maj };
}
