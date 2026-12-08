/* Le couloir : murs à panneaux (très sombres, seuls les halos des lampes les révèlent),
   pas de plafond visible (le haut se perd dans le noir), parquet des deux côtés du bassin,
   plinthes, cimaise en laiton, et au fond une ouverture lumineuse (placeholder à la place du rideau). */
import * as THREE from "three";
import { COULOIR } from "./data.js";
import { textureMur, textureParquet } from "./textures.js";

export function creerCouloir(scene, renderer) {
  const { largeur: W, eau: E, hauteur: H, debut, porte, fin } = COULOIR;
  const zFond = porte;
  const L = debut - zFond, zc = (debut + zFond) / 2;
  const g = new THREE.Group(); scene.add(g);

  // --- murs ---
  const tMur = textureMur(renderer);
  tMur.repeat.set(L / 5.6, 1);
  const matMur = new THREE.MeshStandardMaterial({ map: tMur, roughness: 0.9, metalness: 0 });
  const geoMur = new THREE.PlaneGeometry(L, H);
  const matPlinthe = new THREE.MeshStandardMaterial({ color: 0x10121d, roughness: 0.55 });
  const matLaiton = new THREE.MeshStandardMaterial({ color: 0x8f7346, metalness: 1, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(geoMur, matMur);
    m.position.set(s * W / 2, H / 2, zc); m.rotation.y = -s * Math.PI / 2;
    g.add(m);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, L), matPlinthe);
    p.position.set(s * (W / 2 - 0.025), 0.11, zc); g.add(p);
    // cimaise (rail d'accrochage) : une fine ligne qui accroche la lumière des lampes
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, L), matLaiton);
    r.position.set(s * (W / 2 - 0.015), 4.35, zc); g.add(r);
  }

  // --- parquet : deux bandes de part et d'autre du bassin ---
  const tPar = textureParquet(renderer);
  const bw = (W - E) / 2;
  tPar.repeat.set(1, L / 2.8);
  const matPar = new THREE.MeshStandardMaterial({ map: tPar, roughness: 0.55, metalness: 0.05 });
  const matBord = new THREE.MeshStandardMaterial({ color: 0x24170c, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const top = new THREE.Mesh(new THREE.PlaneGeometry(bw, L), matPar);
    top.rotation.x = -Math.PI / 2; top.position.set(s * (E / 2 + bw / 2), 0, zc); g.add(top);
    // nez de marche côté eau : son dessus est 1 cm SOUS le parquet (sinon les deux surfaces se battent → texture qui clignote)
    const nez = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, L), matBord);
    nez.position.set(s * (E / 2 + 0.03), -0.15, zc); g.add(nez);
  }

  // --- mur du fond avec l'ouverture ---
  const ow = E + 0.2, oh = 5;
  const matFond = new THREE.MeshStandardMaterial({ color: 0x1b2033, roughness: 0.9 });
  const cote = (W - ow) / 2;
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(cote, H, 0.4), matFond);
    m.position.set(s * (ow / 2 + cote / 2), H / 2, zFond - 0.2); g.add(m);
  }
  const linteau = new THREE.Mesh(new THREE.BoxGeometry(ow, H - oh, 0.4), matFond);
  linteau.position.set(0, oh + (H - oh) / 2, zFond - 0.2); g.add(linteau);

  // placeholder : un voile de lumière qui frémit dans l'ouverture (élément final à définir)
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(ow, oh + 0.25), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTemps: { value: 0 }, uOuvert: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTemps, uOuvert; varying vec2 vUv;
      void main(){
        float bande = 0.5 + 0.5 * sin(vUv.x * 40.0 + sin(vUv.y * 3.0 + uTemps * 0.6) * 2.0);
        float bord = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float a = (0.55 + 0.25 * bande) * bord * (1.0 - uOuvert);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.66), a);
      }`,
  }));
  voile.position.set(0, (oh + 0.25) / 2 - 0.25, zFond - 0.05); g.add(voile);

  // --- derrière : une pièce baignée de lumière chaude ---
  const cg = document.createElement("canvas"); cg.width = 8; cg.height = 256;
  const cx = cg.getContext("2d"), gr = cx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#fff3dc"); gr.addColorStop(0.6, "#f0d2a6"); gr.addColorStop(1, "#c99b6a");
  cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
  const tg = new THREE.CanvasTexture(cg); tg.colorSpace = THREE.SRGBColorSpace;
  const prof = zFond - fin;
  const sas = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, H + 0.6, prof), new THREE.MeshBasicMaterial({ map: tg, side: THREE.BackSide, fog: false }));
  sas.position.set(0, H / 2, zFond - prof / 2 - 0.4); g.add(sas);
  const lumiereFond = new THREE.PointLight(0xffd6a0, 40, 26, 1.6);
  lumiereFond.position.set(0, 3, zFond - 3); g.add(lumiereFond);

  function maj(camZ, t) {
    voile.material.uniforms.uTemps.value = t;
    voile.material.uniforms.uOuvert.value = THREE.MathUtils.smoothstep(zFond + 6 - camZ, 0, 5.5);
  }
  return { groupe: g, maj };
}
