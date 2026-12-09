/* L'accueil (essai V21, idée de goat) : une grande étendue d'eau, la nuit, qui reflète les étoiles.
   Une chaussée de pavés la traverse jusqu'aux remparts de la médina et à leur bab (la même grande porte
   cloutée que celle de la fin). Au-dessus de l'eau, le titre de l'expo flotte dans l'espace, en 3D, avec
   le même shader que les titres de la ruelle (il se développe, ondule au survol, brûle quand on le
   traverse). « Entrer » : les vantaux s'ouvrent sur la ruelle, et on avance.
   Le rideau de fer (rideau.js) reste en réserve : ACCUEIL = "rideau" dans data.js. */
import * as THREE from "three";
import { COULOIR, TITRE_ACCUEIL } from "./data.js?v=43";
import { creerEau } from "./water.js?v=43";
import { enduit, creneaux, grandePorte, flaque, paves } from "./medina-textures.js?v=43";
import { textureTitre, vertTitre, fragTitre } from "./titles.js?v=43";
import * as sons from "./sons.js?v=43";

export const Z_ACCUEIL = 30;                 // la caméra, au bout de la chaussée
const Z_MUR = COULOIR.debut + 0.55;          // les remparts, devant l'entrée de la ruelle
const Z_TITRE = 21.5;

export function creerArrivee(scene, renderer, { onOuvrir } = {}) {
  const g = new THREE.Group(); scene.add(g);

  /* ---------- le lac (un 2e miroir, seulement pendant l'accueil) ---------- */
  const lac = creerEau(scene, 0.6, { debut: Z_MUR + 130, fin: Z_MUR - 140, largeur: 260, y: -0.34 });
  // bords de la chaussée (pierre)
  const pierre = new THREE.MeshStandardMaterial({ color: 0x5c5248, roughness: 0.9 });
  const LC = 24;
  // la chaussée de pavés (la même pierre que la ruelle), qui mène à la porte
  const P = paves(); P.map.repeat.set(1.3 / 1.6, LC / 1.6); P.normalMap.repeat.copy(P.map.repeat);
  for (const t of [P.map, P.normalMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const chaussee = new THREE.Mesh(new THREE.PlaneGeometry(COULOIR.largeur, LC), new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.normalMap, roughness: 0.85 }));
  chaussee.rotation.x = -Math.PI / 2; chaussee.position.set(0, 0.002, Z_MUR + LC / 2); g.add(chaussee);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, LC), pierre); b.position.set(s * (COULOIR.largeur / 2 + 0.15), -0.17, Z_MUR + LC / 2); g.add(b); }
  const bout = new THREE.Mesh(new THREE.BoxGeometry(COULOIR.largeur + 0.6, 0.42, 0.3), pierre); bout.position.set(0, -0.17, Z_MUR + LC + 0.15); g.add(bout);

  /* ---------- la porte, seule au milieu de l'eau (comme dans Narnia) ----------
     Pas de remparts : un portail de pierre posé au bout de la chaussée. Autour, rien que l'eau et les
     étoiles. Derrière, quand on fait le tour… rien non plus. Mais À TRAVERS l'ouverture, on voit la
     médina entière : la ruelle est rendue à part, dans une texture, et n'apparaît que dans l'arche
     (un « portail »). Passé le seuil, on rend la ruelle normalement. */
  const OW = 3.6, RA = OW / 2, YC = 3.4, LP = 8, HP2 = 7.2, EP = 1.2;
  const arcForme = (ra, yc) => {
    const s = new THREE.Shape(); const a0 = -Math.PI * 0.18, a1 = Math.PI * 1.18, x0 = Math.cos(a0) * ra;
    s.moveTo(x0, 0); s.lineTo(x0, yc + Math.sin(a0) * ra); s.absarc(0, yc, ra, a0, a1, false); s.lineTo(-x0, 0); s.closePath(); return s;
  };
  const x0p = Math.cos(-Math.PI * 0.18) * RA;
  const murS = new THREE.Shape(); murS.moveTo(-LP / 2, 0); murS.lineTo(LP / 2, 0); murS.lineTo(LP / 2, HP2); murS.lineTo(-LP / 2, HP2); murS.closePath();
  murS.holes.push(new THREE.Path(arcForme(RA, YC).getPoints(48)));
  const geoMur = new THREE.ShapeGeometry(murS, 32);
  { const uv = geoMur.attributes.uv, pos = geoMur.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 6, pos.getY(i) / 7); }
  const E = enduit(2); E.map.wrapS = E.map.wrapT = E.normalMap.wrapS = E.normalMap.wrapT = THREE.RepeatWrapping;
  const matPierre = new THREE.MeshStandardMaterial({ map: E.map, normalMap: E.normalMap, color: 0x8a6440, roughness: 0.95 });
  const devant = new THREE.Mesh(geoMur, matPierre); devant.position.z = Z_MUR; g.add(devant);
  const dos = new THREE.Mesh(geoMur, matPierre); dos.position.z = Z_MUR - EP; dos.rotation.y = Math.PI; g.add(dos);
  const matCote = new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.95 });
  for (const sg of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(EP, HP2), matCote); c.rotation.y = sg * Math.PI / 2; c.position.set(sg * LP / 2, HP2 / 2, Z_MUR - EP / 2); g.add(c);
  }
  const dessus = new THREE.Mesh(new THREE.PlaneGeometry(LP, EP), matCote); dessus.rotation.x = -Math.PI / 2; dessus.position.set(0, HP2, Z_MUR - EP / 2); g.add(dessus);
  // l'épaisseur de l'arc (on voit la profondeur du passage)
  const matTun = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.95, side: THREE.DoubleSide });
  for (const sg of [-1, 1]) { const jou = new THREE.Mesh(new THREE.PlaneGeometry(EP, YC), matTun); jou.rotation.y = Math.PI / 2; jou.position.set(sg * x0p, YC / 2, Z_MUR - EP / 2); g.add(jou); }
  // créneaux
  const tc = creneaux(); tc.wrapS = THREE.RepeatWrapping; tc.repeat.set(LP / 2.4, 1);
  const cren = new THREE.Mesh(new THREE.PlaneGeometry(LP, 0.6), new THREE.MeshStandardMaterial({ map: tc, color: 0x8a6440, alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide }));
  cren.position.set(0, HP2 + 0.3, Z_MUR); g.add(cren);
  // bandeau de zellige autour de l'arc
  const cz = document.createElement("canvas"); cz.width = cz.height = 256; const zx = cz.getContext("2d");
  const ZC = ["#1e8c45", "#f4f2ee", "#1d3fbb", "#c98a3c", "#151515"];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { zx.fillStyle = ZC[(x * 3 + y * 5) % 5]; zx.fillRect(x * 32, y * 32, 32, 32); zx.fillStyle = ZC[(x + y * 2 + 2) % 5]; zx.beginPath(); zx.moveTo(x * 32 + 16, y * 32 + 2); zx.lineTo(x * 32 + 30, y * 32 + 16); zx.lineTo(x * 32 + 16, y * 32 + 30); zx.lineTo(x * 32 + 2, y * 32 + 16); zx.fill(); }
  const tz = new THREE.CanvasTexture(cz); tz.colorSpace = THREE.SRGBColorSpace; tz.wrapS = tz.wrapT = THREE.RepeatWrapping;
  const anneau = arcForme(RA + 0.45, YC); anneau.holes.push(new THREE.Path(arcForme(RA, YC).getPoints(48)));
  const geoAn = new THREE.ShapeGeometry(anneau, 32); { const uv = geoAn.attributes.uv, pos = geoAn.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 2, pos.getY(i) * 2); }
  const zel = new THREE.Mesh(geoAn, new THREE.MeshStandardMaterial({ map: tz, roughness: 0.35 })); zel.position.set(0, 0, Z_MUR + 0.02); g.add(zel);
  // les deux vantaux, qui pivotent vers l'intérieur
  const texPorte = grandePorte();
  const matPorte = new THREE.MeshStandardMaterial({ map: texPorte.map, normalMap: texPorte.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.8, metalness: 0.05, side: THREE.DoubleSide });
  const HP = YC + RA;
  const vantaux = [-1, 1].map((sg) => {
    const sh = new THREE.Shape(); const aBas = sg < 0 ? Math.PI * 1.18 : -Math.PI * 0.18;
    sh.moveTo(0, 0); sh.lineTo(0, YC + RA); sh.absarc(0, YC, RA, Math.PI / 2, aBas, sg > 0); sh.lineTo(sg * x0p, 0); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh, 24);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / (2 * RA) + 0.5, pos.getY(k) / HP);
    geo.translate(-sg * x0p, 0, 0);
    const piv = new THREE.Group(); piv.position.set(sg * x0p, 0, Z_MUR - 0.08); g.add(piv);
    piv.add(new THREE.Mesh(geo, matPorte));
    const chant = new THREE.Mesh(new THREE.BoxGeometry(0.1, YC + RA * 0.6, 0.12), new THREE.MeshStandardMaterial({ color: 0x1a120b, roughness: 0.9 }));
    chant.position.set(-sg * x0p, (YC + RA * 0.6) / 2, -0.06); piv.add(chant);
    return { piv, sg };
  });
  // le fil de lumière entre les vantaux (la médina est derrière)
  const fente = new THREE.Mesh(new THREE.PlaneGeometry(0.03, YC + RA - 0.1), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.6, toneMapped: false, fog: false }));
  fente.position.set(0, (YC + RA) / 2 - 0.05, Z_MUR - 0.03); g.add(fente);
  // deux lanternes de part et d'autre, et leur lumière peinte sur la pierre
  const matFlaque = new THREE.MeshBasicMaterial({ map: flaque(), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lanternes = [];
  for (const s of [-1, 1]) {
    const lant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.6), toneMapped: false })); lant.position.set(s * (RA + 0.95), 3.4, Z_MUR + 0.2); g.add(lant);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), matFlaque); fl.position.set(s * (RA + 0.95), 3.2, Z_MUR + 0.03); g.add(fl);
    const pl = new THREE.PointLight(0xffb060, 3, 9, 1.6); pl.position.set(s * (RA + 0.95), 3.3, Z_MUR + 0.8); g.add(pl);
    lanternes.push({ lant, pl, ph: Math.random() * 10 });
  }
  // derrière la porte, la médina s'allume quand elle s'ouvre (une lumière chaude qui sort de l'arche)
  const dedans = new THREE.PointLight(0xffa04a, 0, 22, 1.3); dedans.position.set(0, 3.4, Z_MUR - 6); g.add(dedans);
  const dedans2 = new THREE.PointLight(0xff8a3a, 0, 18, 1.4); dedans2.position.set(0, 2.2, Z_MUR - 15); g.add(dedans2);
  // un clair de lune froid sur la pierre (seulement pendant l'accueil)
  const lune = new THREE.DirectionalLight(0x9fb2ff, 0.35); lune.position.set(-20, 30, Z_MUR + 40); lune.target.position.set(0, 3, Z_MUR); g.add(lune, lune.target);

  /* ---------- le portail : la médina, vue seulement à travers l'arche ---------- */
  const rtP = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 2 });
  const taillePortail = new THREE.Vector2();
  const matPortail = new THREE.ShaderMaterial({
    uniforms: { tP: { value: rtP.texture }, uRes: { value: taillePortail }, uVrai: { value: 1 }, uO: { value: 0 } },
    vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tP; uniform vec2 uRes; uniform float uVrai, uO;
      void main(){
        if (uVrai > 0.5) gl_FragColor = vec4(texture2D(tP, gl_FragCoord.xy / uRes).rgb, 1.0);
        else gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * (0.04 + 0.5 * uO), 1.0);      // dans le reflet du lac : une lueur chaude
      }`,
  });
  const portail = new THREE.Mesh(new THREE.ShapeGeometry(arcForme(RA, YC), 32), matPortail);
  portail.position.z = Z_MUR + 0.012; g.add(portail);
  let cameraPrincipale = null;
  portail.onBeforeRender = (r, s, c) => { matPortail.uniforms.uVrai.value = c === cameraPrincipale ? 1 : 0; };

  /* ---------- les étoiles, partout, jusqu'à toucher l'eau ---------- */
  const NE = 4200, pe = new Float32Array(NE * 3), te = new Float32Array(NE), ph = new Float32Array(NE);
  for (let i = 0; i < NE; i++) {
    const az = Math.random() * Math.PI * 2, el = Math.pow(Math.random(), 1.7) * Math.PI * 0.48 + 0.004, R = 140;
    pe[i * 3] = Math.cos(el) * Math.sin(az) * R; pe[i * 3 + 1] = Math.sin(el) * R; pe[i * 3 + 2] = Math.cos(el) * Math.cos(az) * R;
    te[i] = Math.random() < 0.04 ? 3.2 + Math.random() * 2 : 1.1 + Math.pow(Math.random(), 3) * 2.2; ph[i] = Math.random() * 100;
  }
  const geoE = new THREE.BufferGeometry();
  geoE.setAttribute("position", new THREE.BufferAttribute(pe, 3)); geoE.setAttribute("aT", new THREE.BufferAttribute(te, 1)); geoE.setAttribute("aP", new THREE.BufferAttribute(ph, 1));
  const matE = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTemps: { value: 0 }, uK: { value: 1 }, uPix: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `attribute float aT, aP; uniform float uTemps, uK, uPix; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float sc = 0.55 + 0.45 * sin(uTemps * (0.6 + fract(aP) * 2.2) + aP);
        vA = uK * (0.35 + 0.65 * sc) * min(1.0, aT / 2.0); gl_PointSize = aT * uPix * (0.8 + 0.3 * sc); }`,
    fragmentShader: `varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d);
      float a = smoothstep(0.5, 0.0, r); a = a * a; gl_FragColor = vec4(pow(vec3(1.0, 0.95, 0.86) * a * vA, vec3(2.2)) * 3.0, 1.0); }` });
  const etoiles = new THREE.Points(geoE, matE); etoiles.frustumCulled = false; etoiles.renderOrder = -2; scene.add(etoiles);

  /* ---------- le titre, qui flotte au-dessus de l'eau ---------- */
  const T = TITRE_ACCUEIL;
  let titre = null, mats = [], lettres = null, app = 0, disp = 0, face = null;
  Promise.all([document.fonts.load('400 100px "Rakkas"', T.ar), document.fonts.load('400 100px "Alfa Slab One"'), document.fonts.load('400 58px "Manrope"')]).then(() => {
    const { tex, ratio, lettres: Lt } = textureTitre(T); lettres = Lt;
    const geo = new THREE.PlaneGeometry(6.6, 6.6 / ratio);
    titre = new THREE.Group(); titre.position.set(0, 2.55, Z_TITRE); g.add(titre);
    for (let k = 6; k >= 0; k--) {
      const m = new THREE.ShaderMaterial({ vertexShader: vertTitre, fragmentShader: fragTitre, transparent: true, depthWrite: false, fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: tex }, uApp: { value: 0 }, uDisp: { value: 0 }, uTemps: { value: 0 }, uSombre: { value: k === 0 ? 1.0 : 0.5 - k * 0.04 }, uGraine: { value: 3.1 }, uGras: { value: 0 }, uSouris: { value: new THREE.Vector2() } }]) });
      m.uniforms.map.value = tex; Object.assign(m.uniforms, Lt.uniforms);
      const mesh = new THREE.Mesh(geo, m); mesh.position.z = -k * 0.022; mesh.renderOrder = 10 - k; titre.add(mesh); mats.push(m);
      if (k === 0) face = mesh;
    }
  });

  // la molette : on avance d'un pas, et on entre
  let cumul = 0;
  addEventListener("wheel", (ev) => { if (ouvert >= 0) return; cumul += Math.max(0, ev.deltaY); if (cumul > 160) onOuvrir?.(); }, { passive: true });
  let zCam = Z_ACCUEIL; const caches = [];
  let ouvert = -1, surTitre = null, t0 = performance.now(), sonApparu = false, sonBrule = false;
  const maintenant = () => performance.now() / 1000;
  return {
    lac, cibleTitre: () => face,
    survol(ray) {
      const h = face && disp < 0.05 ? ray.intersectObject(face, false)[0] : null;
      if (h && !surTitre) sons.survol("titre");
      surTitre = h ? h.uv.clone() : null;
      return !!h;
    },
    maj(dt, t, camZ) {
      // la porte s'ouvre en grand, la lumière de la ruelle passe
      const o = ouvert >= 0 ? THREE.MathUtils.smoothstep(maintenant() - ouvert, 0, 2.6) : 0;
      const a = 0.03 + o * 1.45 + Math.sin(t * 0.7) * 0.005;
      for (const V of vantaux) V.piv.rotation.y = V.sg < 0 ? a : -a;
      fente.material.opacity = 0.6 * (1 - o);
      for (const L of lanternes) { const f = 0.9 + Math.sin(t * 7 + L.ph) * 0.04 + (Math.random() < 0.01 ? -0.4 : 0); L.pl.intensity = 3 * f; }
      // le titre : il se développe au début, il brûle quand on passe au travers
      if (titre) {
        const ts = (performance.now() - t0) / 1000;
        if (ts > 1.2) app = Math.min(1, app + dt * 0.28);
        const cible = THREE.MathUtils.smoothstep(Z_TITRE + 6 - camZ, 0, 5.5);
        disp += THREE.MathUtils.clamp(cible - disp, -dt * 0.5, dt * 0.5);
        if (app > 0.05 && !sonApparu) { sonApparu = true; sons.apparition(); }
        if (disp > 0.05 && !sonBrule) { sonBrule = true; sons.desintegration(); }
        lettres.maj(dt, disp < 0.05 ? surTitre : null);
        titre.rotation.y = Math.sin(t * 0.3) * 0.05; titre.position.y = 2.55 + Math.sin(t * 0.5) * 0.06;
        for (const m of mats) { m.uniforms.uApp.value = app; m.uniforms.uDisp.value = disp; m.uniforms.uTemps.value = t; }
        titre.visible = disp < 0.999;
      }
      matE.uniforms.uTemps.value = t;
      lac.material.uniforms.uTemps.value = t; lac.material.uniforms.uForce.value = 1;
      matPortail.uniforms.uO.value = o;
      { const k = o * THREE.MathUtils.smoothstep(camZ, Z_MUR - 14, Z_MUR + 2); dedans.intensity = 26 * k; dedans2.intensity = 18 * k; }
      zCam = camZ;
    },
    /* rendu en deux temps, tant qu'on est devant la porte : 1) la médina seule, dans la texture du
       portail ; 2) la scène sans la médina (l'eau, les étoiles, la porte, le titre). */
    avantRendu(renderer, scene, camera, garder) {
      cameraPrincipale = camera;
      const dehors = zCam > Z_MUR + 0.8;
      lac.visible = etoiles.visible = dehors; g.visible = zCam > COULOIR.debut - 6;
      lune.intensity = 0.35 * THREE.MathUtils.smoothstep(zCam, Z_MUR - 2, Z_MUR + 6);
      if (!dehors) return;
      const li = lune.intensity; lune.intensity = 0;
      renderer.getDrawingBufferSize(taillePortail);
      if (rtP.width !== taillePortail.x || rtP.height !== taillePortail.y) rtP.setSize(taillePortail.x, taillePortail.y);
      // 1) la médina (sans le lac, les étoiles ni le titre)
      lac.visible = etoiles.visible = false; if (titre) titre.visible = false; portail.visible = false;
      renderer.setRenderTarget(rtP); renderer.render(scene, camera);
      lac.visible = etoiles.visible = true; if (titre) titre.visible = disp < 0.999; portail.visible = true; lune.intensity = li;
      // 2) tout ce qui est la médina disparaît du rendu principal
      caches.length = 0;
      for (const o of scene.children) if (o.visible && !o.isLight && o !== g && o !== lac && o !== etoiles && !garder.includes(o)) { o.visible = false; caches.push(o); }
    },
    apresRendu() { for (const o of caches) o.visible = true; caches.length = 0; },
    ouvrir() { if (ouvert >= 0) return; ouvert = maintenant(); sons.portes(); },
    // pour l'ancien flux (molette, clic sur le rideau) : rien à secouer ici
    secouer() {}, tole: null,
  };
}
