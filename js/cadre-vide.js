/* Partie III. Le cadre vide : un cadre de canettes autour d'une natte, une caisse rouge, et « À ton tour de
   poser ». Clic : la caméra de l'ordinateur s'allume (si on l'autorise) et on se voit dans le cadre, en
   couleurs saturées façon Hajjaj. Clic encore : flash, la photo se fige. Encore : on libère le cadre. */
import * as THREE from "three";
import { CADRE_VIDE } from "./data.js";
import { station, toile, souffle } from "./peint.js";
import { texCanette } from "./canettes.js";

export function creerCadreVide(scene) {
  const S = CADRE_VIDE;
  const { g, it } = station(scene, S, { type: "cadre-vide", titre: "À ton tour de poser", sous: "Cliquez : votre caméra s'allume", hauteurVue: 2.7, cible: [0, 2.0, 0.3], force: 0.7 });
  const LI = 1.2, HI = 1.55, cw = 0.135, ch = 0.22, nx = Math.ceil(LI / cw) + 2, ny = Math.ceil(HI / ch) + 2, LT = nx * cw, HT = ny * ch, YC = 2.0;
  const fond = new THREE.Mesh(new THREE.BoxGeometry(LT + 0.06, HT + 0.06, 0.08), new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.6 })); fond.position.set(0, YC, 0); g.add(fond);
  const geo = new THREE.CylinderGeometry(0.052, 0.052, 0.19, 20);
  const metal = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, metalness: 0.9, roughness: 0.35 });
  const mats = [1, 2, 0].map((i) => [new THREE.MeshStandardMaterial({ map: texCanette(i), metalness: 0.35, roughness: 0.38 }), metal, metal]);
  const canettes = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (i > 0 && i < nx - 1 && j > 0 && j < ny - 1) continue;
    const m = new THREE.Mesh(geo, mats[(i + j) % 3]); m.position.set(-LT / 2 + cw * (i + 0.5), YC - HT / 2 + ch * (j + 0.5), 0.1); m.rotation.y = -Math.PI / 2; g.add(m); canettes.push(m);
  }
  // l'intérieur : la natte (ou la caméra)
  // l'intérieur est vide : un fond crème, juste une invitation (la caméra le remplit au clic)
  const tn = toile(512, 660, (c, W, H) => { c.fillStyle = "#e9e1d2"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(40,30,20,.35)"; c.setLineDash([10, 10]); c.lineWidth = 3; c.strokeRect(40, 40, W - 80, H - 80); c.setLineDash([]); c.fillStyle = "rgba(40,30,20,.55)"; c.textAlign = "center"; c.font = '400 40px "Alfa Slab One"'; c.fillText("VOTRE PORTRAIT", W / 2, H / 2 - 10); c.font = '600 26px "Manrope"'; c.fillText("cliquez pour allumer la caméra", W / 2, H / 2 + 34); }, { grainA: 0.05 });
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tn }, video: { value: null }, uV: { value: 0 }, uFlash: { value: 0 }, uT: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map, video; uniform float uV, uFlash, uT; varying vec2 vUv;
      vec3 pop(vec3 c){ float l = dot(c, vec3(.3,.59,.11)); c = mix(vec3(l), c, 1.9); c = floor(clamp(c,0.,1.) * 5.0 + 0.5) / 5.0; return c; }
      void main(){
        vec3 n = texture2D(map, vUv).rgb * 0.85;
        vec3 v = vec3(0.0);
        if (uV > 0.0) { vec3 cam = texture2D(video, vec2(1.0 - vUv.x, vUv.y)).rgb; v = pop(cam); }
        vec3 c = mix(n, v, uV) + uFlash;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const ecran = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(LI + 0.02, HI + 0.02), mat), "cadre"); ecran.position.set(0, YC, 0.045); g.add(ecran);
  // « À ton tour de poser » peint sous le cadre
  const tt = toile(1024, 200, (c, W, H) => { c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f4f2ee"; c.font = '400 92px "Rakkas"'; c.fillText("دورك", W * 0.1, H * 0.5); c.font = '400 54px "Alfa Slab One"'; c.fillText("À TON TOUR DE POSER", W * 0.6, H * 0.52); }, { grainA: 0 });
  const titre = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.41), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, opacity: 0.9 })); titre.position.set(0, YC - HT / 2 - 0.35, 0.02); g.add(titre);
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.36), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.55 })); caisse.position.set(0.7, 0.17, 0.5); caisse.rotation.y = 0.3; g.add(caisse);
  it.texte({ date: "Le studio", titre: "Ton portrait", technique: ["Cadre de canettes, natte", "Cliquez : caméra · re-cliquez : flash"], paragraphes: ["Rien n'est enregistré ni envoyé : l'image reste dans votre navigateur. Hajjaj photographie ses amis comme des stars. À vous."] }, LT, YC);

  let flux = null, video = null, etat = 0, flash = 0;   // 0 natte, 1 caméra, 2 photo figée
  const arreter = () => { flux?.getTracks().forEach((t) => t.stop()); flux = null; mat.uniforms.uV.value = 0; etat = 0; };
  it.saisir = () => {
    if (etat === 0) {
      if (!navigator.mediaDevices?.getUserMedia) return true;
      navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false }).then((s) => {
        flux = s; video = document.createElement("video"); video.srcObject = s; video.muted = true; video.playsInline = true; video.play();
        const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.SRGBColorSpace; mat.uniforms.video.value = vt; mat.uniforms.uV.value = 1; etat = 1;
      }).catch(() => {});
    } else if (etat === 1) { flash = 1; video.pause(); etat = 2; souffle(0.1, { freq: 2500, q: 0.5, gain: 0.3 }); }
    else arreter();
    return true;
  };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (etat && (Math.abs(camZ - S.z) > 14 || it.k < 0.2 && etat === 1 && Math.abs(camZ - S.z) > 8)) arreter();   // on s'éloigne : on coupe la caméra
    if (Math.abs(camZ - S.z) > 25) return;
    flash = Math.max(0, flash - dt * 2.5); mat.uniforms.uFlash.value = flash * flash;
    canettes.forEach((m, i) => (m.rotation.y = -Math.PI / 2 + Math.sin(t * 2 + i * 0.4) * 0.25 * it.survol));
  };
  return it;
}
