/* Poussière dans l'air : quelques centaines de points qui dérivent lentement et scintillent. */
import * as THREE from "three";
import { COULOIR } from "./data.js?v=38";

export function creerParticules(scene, nombre = 900) {
  const { largeur: W, hauteur: H, debut, fin } = COULOIR;
  const pos = new Float32Array(nombre * 3), graine = new Float32Array(nombre);
  for (let i = 0; i < nombre; i++) {
    pos[i * 3] = (Math.random() - 0.5) * (W - 0.4);
    pos[i * 3 + 1] = Math.random() * (H - 0.3);
    pos[i * 3 + 2] = fin + 8 + Math.random() * (debut - fin - 8);
    graine[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("graine", new THREE.BufferAttribute(graine, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTemps: { value: 0 }, uTaille: { value: 34 * Math.min(devicePixelRatio, 2) }, uH: { value: H } },
    vertexShader: /* glsl */`
      attribute float graine; uniform float uTemps, uTaille, uH; varying float vA;
      void main() {
        vec3 p = position;
        float t = uTemps * (0.05 + graine * 0.06);
        p.y = mod(p.y + t, uH);
        p.x += sin(uTemps * 0.3 + graine * 40.0) * 0.25;
        p.z += cos(uTemps * 0.21 + graine * 23.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uTaille * (0.35 + graine * 0.8) / -mv.z;
        float scint = 0.55 + 0.45 * sin(uTemps * (0.8 + graine * 2.0) + graine * 60.0);
        vA = scint * smoothstep(40.0, 6.0, -mv.z) * smoothstep(0.2, 1.2, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(1.0, 0.85, 0.6) * pow(a * vA * 0.55, 2.2), 1.0);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return { points: pts, maj: (t) => { mat.uniforms.uTemps.value = t; } };
}
