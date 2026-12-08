/* Le rideau du fond : deux grands pans de velours, géométrie subdivisée déformée dans le shader
   (plis verticaux, léger mouvement d'air). Quand la caméra approche, les pans se retroussent vers
   les côtés (les plis se resserrent), de plus en plus vite, et la lumière de derrière traverse. */
import * as THREE from "three";
import { COULOIR } from "./data.js";

const vert = /* glsl */`
  uniform float uOuvert, uTemps, uLarg, uSens;
  varying vec3 vN; varying float vPhase, vU, vV;
  #include <fog_pars_vertex>
  void main() {
    float u = position.x / uLarg;            // 0 = bord extérieur, 1 = bord du milieu
    float v = position.y;                     // 0 = bas, 1 = haut (hauteur normalisée)
    float serre = 1.0 - 0.8 * uOuvert * (0.55 + 0.45 * (1.0 - v * 0.6));   // retroussé, un peu plus en bas
    float freq = 6.2831 / 0.36;
    // plis irréguliers : la fréquence varie le long du pan
    float phase = position.x * freq + sin(position.x * 2.3) * 1.6 + sin(position.x * 5.7 + 1.0) * 0.5;
    float A = 0.06 + 0.17 * uOuvert;
    float vent = sin(uTemps * 0.7 + v * 2.3 + u * 5.0) * 0.03 * (1.0 - v) + sin(uTemps * 1.3 + u * 9.0) * 0.008;
    vec3 p = vec3(position.x * serre, position.y, sin(phase) * A + vent);
    p.x *= uSens;
    float dz = cos(phase) * A * freq / max(serre, 0.15);
    vN = normalize(vec3(-dz * uSens, 0.0, 1.0));
    vPhase = phase; vU = u; vV = v;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const frag = /* glsl */`
  uniform vec3 uCouleur; uniform float uDerriere, uOuvert;
  varying vec3 vN; varying float vPhase, vU, vV;
  #include <fog_pars_fragment>
  void main() {
    vec3 n = normalize(vN);
    vec3 L = normalize(vec3(0.25, 0.5, 1.0));
    float dif = 0.12 + 0.88 * pow(max(dot(n, L), 0.0), 1.6);
    float creuxOmbre = 0.55 + 0.45 * sin(vPhase);                  // ombre au fond des plis
    float lustre = pow(1.0 - abs(n.z), 3.0) * 0.6;                 // reflet du velours sur les arêtes
    vec3 c = uCouleur * dif * creuxOmbre + vec3(1.0, 0.3, 0.32) * uCouleur * lustre * 1.6;
    // lumière qui traverse : plus forte au creux des plis et près de l'ouverture
    float creux = 0.5 + 0.5 * sin(vPhase + 1.57);
    vec3 chaud = vec3(1.0, 0.62, 0.38);
    c += chaud * uDerriere * (0.03 + 0.12 * creux) * (0.3 + 0.7 * vU * vU);
    c *= 0.75 + 0.25 * smoothstep(0.0, 0.25, vV);                  // un peu plus sombre en bas
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export function creerRideau(scene) {
  const { eau: E, hauteur: H, rideau } = COULOIR;
  const ow = E + 0.2, oh = H - 1.1;
  const larg = ow / 2 + 0.18;            // chaque pan dépasse un peu au milieu
  const pans = [];
  for (const sens of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(larg, 1, 120, 30);
    geo.translate(larg / 2, 0.5, 0);    // x de 0 (bord extérieur) à larg ; y de 0 à 1
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uOuvert: { value: 0 }, uTemps: { value: 0 }, uLarg: { value: larg }, uSens: { value: -sens },
        uCouleur: { value: new THREE.Color(0x5e0f18) }, uDerriere: { value: 0.3 },
      }]),
    });
    const m = new THREE.Mesh(geo, mat);
    // pan de gauche : ancré au bord gauche (x = -ow/2 - 0.1), s'étend vers la droite (uSens = +1)
    m.scale.y = oh + 0.2;
    m.position.set(sens * (ow / 2 + 0.1), -0.25, rideau);
    m.frustumCulled = false;
    scene.add(m); pans.push(m);
  }

  function maj(camZ, t) {
    const d = camZ - rideau;
    const s = THREE.MathUtils.smoothstep(16 - d, 0, 14.5);          // de 16 m à 1,5 m
    const ouvert = Math.pow(s, 1.7);                                   // s'accélère à l'approche
    for (const p of pans) {
      p.material.uniforms.uOuvert.value = ouvert;
      p.material.uniforms.uTemps.value = t;
      p.material.uniforms.uDerriere.value = 0.3 + ouvert * 1.3;
    }
    return ouvert;
  }
  return { maj };
}
