/* Le bassin : un vrai miroir (Reflector, la scène est rendue une 2e fois, en basse résolution)
   + un shader qui fait onduler le reflet, assombrit l'eau et ajoute des ronds sous la souris. */
import * as THREE from "three";
import { Reflector } from "three";
import { COULOIR } from "./data.js";

const shader = {
  name: "EauHajjaj",
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTemps: { value: 0 },
    uSouris: { value: new THREE.Vector3(0, 0, -1000) },  // x, z dans le monde ; force dans .y
    uForce: { value: 0 },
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
      // ronds dans l'eau sous la souris
      float r = length(p - uSouris.xz);
      d += normalize(p - uSouris.xz + 1e-4) * sin(r * 9.0 - uTemps * 5.0) * exp(-r * 1.3) * 0.02 * uForce;
      vec4 uv = vUv; uv.xy += d * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      // eau sombre, reflets un peu atténués, petites crêtes de lumière
      float crete = smoothstep(0.8, 0.98, b) * 0.012;
      vec3 c = mix(color, refl * 0.72, 0.86) + crete;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
};

export function creerEau(scene, qualite = 1) {
  const { eau: E, debut, rideau } = COULOIR;
  const fin = rideau - 0.8;
  const L = debut - fin;
  const geo = new THREE.PlaneGeometry(E, L);
  const dpr = Math.min(devicePixelRatio, 2);
  const eau = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: Math.round(innerWidth * dpr * 0.5 * qualite),
    textureHeight: Math.round(innerHeight * dpr * 0.5 * qualite),
    color: 0x07080f,
    shader,
  });
  eau.material.fog = true;
  eau.rotation.x = -Math.PI / 2;
  eau.position.set(0, -0.22, (debut + fin) / 2);
  scene.add(eau);
  return eau;
}
