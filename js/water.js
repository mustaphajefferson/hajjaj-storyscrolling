/* Le bassin : un vrai miroir (Reflector, la scène est rendue une 2e fois, en basse résolution)
   + un shader qui fait onduler le reflet, assombrit l'eau et ajoute des ronds sous la souris. */
import * as THREE from "three";
import { Reflector } from "three";
import { COULOIR } from "./data.js?v=67";

const shader = {
  name: "EauHajjaj",
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTemps: { value: 0 },
    uSouris: { value: new THREE.Vector3(0, 0, -1000) },  // x, z dans le monde ; force dans .y
    uForce: { value: 0 },
    uGouttes: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -100, 0)) },   // x, z, instant, force
  }]),
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vMonde;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    #include <fog_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vMonde = (modelMatrix * vec4(position, 1.0)).xyz;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTemps;
    uniform vec3 uSouris;
    uniform float uForce;
    uniform vec4 uGouttes[10];
    varying vec4 vUv;
    varying vec3 vMonde;
    #include <logdepthbuf_pars_fragment>
    #include <fog_pars_fragment>

    // bruit de valeur lissé
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }

    void main() {
      #include <logdepthbuf_fragment>
      vec2 p = vMonde.xz;
      // ondulations : deux couches de bruit qui glissent lentement
      float a = n(p * vec2(1.6, 0.55) + vec2(0.0, uTemps * 0.22));
      float b = n(p * vec2(3.2, 1.1) - vec2(uTemps * 0.12, uTemps * 0.3));
      vec2 d = vec2(a - 0.5, b - 0.5) * 0.028;
      #ifdef EAU_CALME
      // lac de l'entretien : au loin, un reflet est tout petit à l'écran, la même vague le hacherait
      float loin = distance(cameraPosition, vMonde), doux = 4.0 / max(4.0, loin);
      d *= 0.5 * doux;
      #endif
      // ronds dans l'eau sous la souris
      float r = length(p - uSouris.xz);
      d += normalize(p - uSouris.xz + 1e-4) * sin(r * 9.0 - uTemps * 5.0) * exp(-r * 1.3) * 0.008 * uForce;
      // gouttes : des anneaux qui s'élargissent et s'amortissent (la souris qui passe, un clic = un plouf)
      float lum = 0.0;
      for (int i = 0; i < 10; i++) {
        vec4 G = uGouttes[i];
        float age = uTemps - G.z;
        if (age < 0.0 || age > 4.5) continue;
        vec2 dv = p - G.xy; float rr = length(dv);
        float x = rr - age * 1.25;                                   // front de l'onde
        float onde = exp(-x * x * 10.0) * sin(x * 22.0) * exp(-age * 1.1) * G.w / (1.0 + rr * 1.5);
        #ifdef EAU_CALME
        onde *= smoothstep(0.55, 1.1, rr);                           // rien sous la canette : son reflet ne se déchire plus
        d += dv / (rr + 1e-3) * onde * 0.018 * doux;
        #else
        d += dv / (rr + 1e-3) * onde * 0.05;
        #endif
        lum += max(onde, 0.0);
      }
      vec4 uv = vUv; uv.xy += d * uv.w;
      #ifdef EAU_CALME
      // reflet fondu dans le sens de la hauteur, comme sur une eau presque immobile
      vec3 refl = vec3(0.0); vec2 q0 = uv.xy / uv.w;
      for (int k = 0; k < 7; k++) { float o = float(k) - 3.0; refl += texture2D(tDiffuse, q0 + vec2(0.0, o * 0.0022 * doux)).rgb * (4.0 - abs(o)); }
      refl /= 16.0;
      #else
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      #endif
      // eau sombre, reflets un peu atténués, petites crêtes de lumière
      float crete = smoothstep(0.8, 0.98, b) * 0.012;
      #ifdef EAU_CALME
      crete = 0.0;                                                   // elles faisaient des taches grises sur l'eau noire
      #endif
      vec3 c = mix(color, refl * 0.95, 0.9) + crete + lum * 0.05 * (0.4 + refl);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
};

export function creerEau(scene, qualite = 1, opts = null) {
  const { eau: E, porte, avant } = COULOIR;
  let debut = COULOIR.debut + avant, fin = porte;          // le bassin commence devant l'accueil
  let largeur = E;
  if (opts) { debut = opts.debut; fin = opts.fin; largeur = opts.largeur; }   // le lac de l'accueil
  const L = debut - fin;
  const geo = new THREE.PlaneGeometry(largeur, L);
  const dpr = Math.min(devicePixelRatio, 2);
  const eau = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: Math.round(innerWidth * dpr * 0.5 * qualite),
    textureHeight: Math.round(innerHeight * dpr * 0.5 * qualite),
    color: 0x07080f,
    shader,
    multisample: opts?.calme ? 0 : 4,                             // sans lissage : le bord de la canette perçait la soucoupe d'un trait clair (le flou du shader lisse déjà)
  });
  eau.material.fog = true;
  if (opts?.calme) eau.material.defines = { EAU_CALME: "" };      // reflet net et stable (entretien)
  eau.rotation.x = -Math.PI / 2;
  eau.position.set(0, opts ? opts.y : -0.22, (debut + fin) / 2);
  scene.add(eau);
  return eau;
}

// une goutte dans l'eau (anneau qui s'élargit) ; les plus anciennes sont remplacées
let iGoutte = 0;
export function goutte(eau, x, z, force = 0.6) {
  const u = eau.material.uniforms;
  u.uGouttes.value[iGoutte].set(x, z, u.uTemps.value, force);
  iGoutte = (iGoutte + 1) % u.uGouttes.value.length;
}
