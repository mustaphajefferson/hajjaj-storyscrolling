/* Halo « vintage » : comme une photo prise en hiver, les lumières qui brillent bavent un peu (bloom
   chaud), et l'ensemble est très légèrement diffus. Fait maison et léger : la scène est rendue dans une
   texture, les zones claires sont floutées à 1/4 puis 1/8 de la taille, et on recompose (+ tone mapping). */
import * as THREE from "three";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export function creerBloom(renderer, { force = 0.85, diffus = 0.05 } = {}) {
  const opts = { type: THREE.HalfFloatType, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const a4 = new THREE.WebGLRenderTarget(2, 2, opts), b4 = new THREE.WebGLRenderTarget(2, 2, opts);
  const a8 = new THREE.WebGLRenderTarget(2, 2, opts), b8 = new THREE.WebGLRenderTarget(2, 2, opts);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; sc.add(quad);
  const mat = (frag, uniforms, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped });

  // seuil doux : les lumières vives, plus un peu de tout (la diffusion)
  const seuil = mat(`uniform sampler2D t; uniform float uD; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * (uD + smoothstep(0.45, 1.6, l)), 1.0); }`, { t: { value: null }, uD: { value: diffus } });
  const flou = mat(`uniform sampler2D t; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227;
      c += (texture2D(t, vUv + uDir * 1.385).rgb + texture2D(t, vUv - uDir * 1.385).rgb) * 0.316;
      c += (texture2D(t, vUv + uDir * 3.231).rgb + texture2D(t, vUv - uDir * 3.231).rgb) * 0.07;
      gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, uDir: { value: new THREE.Vector2() } });
  const compo = mat(`uniform sampler2D tS, tB4, tB8; uniform float uF; varying vec2 vUv;
    void main(){ vec3 s = texture2D(tS, vUv).rgb;
      vec3 b = texture2D(tB4, vUv).rgb * 0.6 + texture2D(tB8, vUv).rgb * 0.9;
      vec3 c = s + b * uF * vec3(1.0, 0.88, 0.74);                   // un halo un peu chaud, façon pellicule
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { tS: { value: rtScene.texture }, tB4: { value: b4.texture }, tB8: { value: b8.texture }, uF: { value: force } }, true);

  const passe = (m, cible) => { quad.material = m; renderer.setRenderTarget(cible); renderer.render(sc, cam); };
  const flouter = (src, tmp, w, h) => {
    flou.uniforms.t.value = src.texture; flou.uniforms.uDir.value.set(1 / w, 0); passe(flou, tmp);
    flou.uniforms.t.value = tmp.texture; flou.uniforms.uDir.value.set(0, 1 / h); passe(flou, src);
  };
  const v = new THREE.Vector2();
  function taille() {
    renderer.getDrawingBufferSize(v);
    rtScene.setSize(v.x, v.y);
    const w4 = Math.max(2, Math.round(v.x / 4)), h4 = Math.max(2, Math.round(v.y / 4));
    a4.setSize(w4, h4); b4.setSize(w4, h4);
    a8.setSize(Math.max(2, w4 >> 1), Math.max(2, h4 >> 1)); b8.setSize(Math.max(2, w4 >> 1), Math.max(2, h4 >> 1));
  }
  taille();
  function rendre(scene, camera) {
    renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
    seuil.uniforms.t.value = rtScene.texture; passe(seuil, b4);
    flouter(b4, a4, b4.width, b4.height);
    // 1/8 : on part du 1/4 flouté, pour un halo large
    flou.uniforms.t.value = b4.texture; flou.uniforms.uDir.value.set(0, 0); passe(flou, b8);      // simple copie réduite
    flouter(b8, a8, b8.width, b8.height); flouter(b8, a8, b8.width, b8.height);
    passe(compo, null);
  }
  return { rendre, taille, uniforms: compo.uniforms };
}
