/* La ruelle de médina, la nuit : « comme si on entrait dans la ruelle de son esprit ».
   Façades chaulées de hauteurs différentes (bandeau peint écaillé en bas), portes en fer peintes,
   fenêtres à grilles (certaines allumées), affiches déchirées, enseignes peintes, fils électriques,
   guirlandes d'ampoules colorées, linge qui sèche, auvents en wax et en natte, créneaux sur le ciel
   étoilé, pavés autour du bassin. Au fond : une porte de médina (bab) en arc outrepassé.
   Tout est en plans texturés (rendu « photo »), pas en modèles lisses. Les ampoules ne sont pas de vraies
   lumières : leur éclat sur les murs est peint (flaques de lumière additives), pour rester léger. */
import * as THREE from "three";
import { LEGER } from "./qualite.js?v=65";
import { fusionner } from "./fusion.js?v=65";
import { COULOIR, OCCUPE, TITRES } from "./data.js?v=65";
import { enduit, bandeau, paves, porte, fenetre, affiche, afficheRef, enseigne, creneaux, flaque, grandePorte } from "./medina-textures.js?v=65";
import { textureHalo } from "./textures.js?v=65";
import { motif } from "./cloth.js?v=65";

let graine = 41;
const r = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const entre = (a, b) => a + r() * (b - a);

// zones occupées par les œuvres et les installations, par côté (on n'y met ni porte ni enseigne)
function occupe(cote, z, marge) {
  const st = [...OCCUPE, ...TITRES.flatMap((t) => [{ cote: -1, z: t.z }, { cote: 1, z: t.z }])];
  return st.some((s) => s.cote === cote && Math.abs(s.z - z) < marge + (s.l || 0));
}

// fenêtres allumées : la pièce derrière la grille (lumière qui vit, silhouettes qui passent)
const tempsFen = { value: 0 }, visFen = { value: 1 };
const VERT_FEN = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
const FRAG_FEN = `uniform float uT, uPh, uTele, uV, uVis; varying vec2 vUv;
  float h(float n){ return fract(sin(n) * 43758.5453); }
  void main(){
    vec2 p = vUv;
    vec3 chaud = mix(vec3(0.71,0.39,0.16), vec3(1.0,0.84,0.6), smoothstep(0.75, 0.0, distance(p, vec2(0.5, 0.52))));
    // télé : lumière bleutée qui saute d'un plan à l'autre
    float pl = floor(uT * 0.7 + uPh);
    vec3 tele = vec3(0.35, 0.5, 0.85) * (0.55 + 0.45 * h(pl)) + vec3(0.25, 0.1, 0.0) * h(pl + 3.0);
    vec3 c = mix(chaud, tele * 0.9, uTele) * (0.92 + 0.08 * sin(uT * 3.0 + uPh));
    // une silhouette passe (tête + épaules), une fois toutes les ~14 s, à une vitesse différente par fenêtre
    float cyc = 14.0 + uPh * 0.1, t = mod(uT + uPh, cyc) / (cyc * 0.25 * uV);
    float sens = h(floor((uT + uPh) / cyc)) > 0.5 ? 1.0 : -1.0;
    float x = mix(-0.4, 1.4, t); if (sens < 0.0) x = 1.0 - x;
    vec2 q = p - vec2(x, 0.0);
    float tete = smoothstep(0.1, 0.085, length((q - vec2(0.0, 0.62)) * vec2(1.0, 0.9)));
    float corps = smoothstep(0.24, 0.2, abs(q.x)) * smoothstep(0.52, 0.48, p.y) * (1.0 - smoothstep(0.18, 0.26, abs(q.x) + (0.52 - p.y) * 0.0));
    float ombre = max(tete, corps) * (t < 1.0 ? 1.0 : 0.0);
    c *= 1.0 - ombre * 0.78;
    gl_FragColor = vec4(c * 0.13 * uVis, 1.0);
    #include <colorspace_fragment>
  }`;

function catenaire(a, b, fleche, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * fleche; pts.push(p); }
  return pts;
}

export function creerCouloir(scene, renderer) {
  const { largeur: W, eau: E, debut, porte: zFond, fin } = COULOIR;
  const L = debut - zFond, zc = (debut + zFond) / 2;
  const g = new THREE.Group(); scene.add(g);
  const aniso = renderer.capabilities.getMaxAnisotropy();

  /* ---------- ciel étoilé ---------- */
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; varying vec3 vD;
      void main(){
        // le dégradé noir du début : un bleu nuit à peine perceptible en bas, du noir en haut
        float el = max(vD.y, 0.0);
        gl_FragColor = vec4(pow(mix(vec3(0.03,0.035,0.06), vec3(0.004,0.004,0.008), pow(el, 0.5)), vec3(2.2)), 1.0);
      }`,
  }));
  ciel.position.set(0, 0, zc); g.add(ciel);

  /* ---------- clair de lune : une lumière froide, rasante, venue d'en haut à gauche ---------- */
  const lune = new THREE.DirectionalLight(0x9fb4e6, 0.05); lune.position.set(4, 10, -6); lune.target.position.set(0, 0, 0); g.add(lune, lune.target);

  /* ---------- façades ---------- */
  const enduits = [enduit(0), enduit(1)];
  const texBandeau = bandeau();
  const texCren = creneaux();
  const TEINTES = [0xffffff, 0xf6eadb, 0xf3dfd2, 0xe2ebf3, 0xf1e3c4];
  const BANDES = [0x2c6fb7, 0x1e8c45, 0xc98a3c, 0x8e2a2a, 0x2aa6a6, 0x1d3fbb];
  const facades = [];
  for (const cote of [-1, 1]) {
    let z = debut + 0.5;
    while (z > zFond) {
      const len = Math.min(entre(4, 7.5), z - zFond), h = entre(5.4, 8.2), zm = z - len / 2;
      const v = Math.floor(r() * 2), T = enduits[v];
      const geo = new THREE.PlaneGeometry(len, h);
      const uv = geo.attributes.uv, u0 = r();
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * len / 6, uv.getY(i) * h / 8);
      const mat = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), color: TEINTES[Math.floor(r() * TEINTES.length)], roughness: 0.95 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(cote * W / 2, h / 2, zm); m.rotation.y = -cote * Math.PI / 2; g.add(m);
      // bandeau peint en bas
      const bh = entre(0.9, 1.35);
      const gb = new THREE.PlaneGeometry(len, bh); const ub = gb.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setX(i, u0 + ub.getX(i) * len / 4);
      const b = new THREE.Mesh(gb, new THREE.MeshStandardMaterial({ map: texBandeau, color: BANDES[Math.floor(r() * BANDES.length)], transparent: true, roughness: 0.6, depthWrite: false }));
      b.position.set(cote * (W / 2 - 0.004), bh / 2, zm); b.rotation.y = m.rotation.y; g.add(b);
      // haut du mur : créneaux en escalier, ou un simple rebord
      if (r() < 0.55) {
        const gc = new THREE.PlaneGeometry(len, 0.5); const uc = gc.attributes.uv; for (let i = 0; i < uc.count; i++) uc.setX(i, uc.getX(i) * len / 2.2);
        const cr = new THREE.Mesh(gc, new THREE.MeshStandardMaterial({ map: texCren, color: mat.color, alphaTest: 0.5, roughness: 0.95 }));
        cr.position.set(cote * W / 2, h + 0.25, zm); cr.rotation.y = m.rotation.y; g.add(cr);
      } else {
        const reb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, len), new THREE.MeshStandardMaterial({ color: 0xcfc3ad, roughness: 0.9 }));
        reb.position.set(cote * (W / 2 - 0.09), h, zm); g.add(reb);
      }
      // gouttière à la jonction
      if (r() < 0.5 && !occupe(cote, z - 0.05, 4.5)) { const tuyau = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 8), new THREE.MeshStandardMaterial({ color: 0x5b5d5a, roughness: 0.6, metalness: 0.4 })); tuyau.position.set(cote * (W / 2 - 0.06), h / 2, z - 0.05); g.add(tuyau); }
      facades.push({ cote, z0: z, z1: z - len, h });
      z -= len;
    }
  }
  const hauteurA = (cote, z) => (facades.find((f) => f.cote === cote && z <= f.z0 && z >= f.z1) || { h: 6 }).h;

  /* ---------- sol : pavés + bordure de pierre autour du bassin ---------- */
  const LS = L + COULOIR.avant, zs = zc + COULOIR.avant / 2;          // le sol continue devant l'entrée (accueil)
  const P = paves(); P.map.repeat.set(1.3 / 1.6, LS / 1.6); P.normalMap.repeat.copy(P.map.repeat); P.map.anisotropy = aniso;
  const bw = (W - E) / 2;
  const matSol = new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.normalMap, roughness: 0.8, color: 0xb0a898 });
  const matBord = new THREE.MeshStandardMaterial({ color: 0x8c8274, roughness: 0.85, map: P.map });
  for (const s of [-1, 1]) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(bw, LS), matSol); sol.rotation.x = -Math.PI / 2; sol.position.set(s * (E / 2 + bw / 2), 0, zs); g.add(sol);
    const bord = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, LS), matBord); bord.position.set(s * (E / 2 + 0.11), -0.17, zs); g.add(bord);
  }

  /* ---------- portes, fenêtres, affiches, enseignes ---------- */
  const REFS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `assets/cartes/carte-${n}.webp`);
  const halo = textureHalo(), texFlaque = flaque();
  const matFlaque = new THREE.MeshBasicMaterial({ map: texFlaque, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const surMur = (obj, cote, z, y, dz = 0.01) => { obj.position.set(cote * (W / 2 - dz), y, z); obj.rotation.y = -cote * Math.PI / 2; g.add(obj); return obj; };
  const lumieres = [];      // éléments qui scintillent
  const matFente = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // interstice entre les battants : plus vif en bas, il s'éteint en douceur vers l'arc (pas de bout net)
  const texInter = (() => { const c = document.createElement("canvas"); c.width = 4; c.height = 128; const x = c.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,192,112,0)"); gr.addColorStop(0.3, "rgba(255,192,112,0.55)"); gr.addColorStop(1, "rgba(255,192,112,1)"); x.fillStyle = gr; x.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); })();
  const matInterstice = new THREE.MeshBasicMaterial({ map: texInter, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // halo doux autour de l'interstice (un dégradé horizontal)
  const texRayon = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d");
    for (let y = 0; y < 256; y++) { const v = Math.pow(y / 255, 1.4) * Math.min(1, (255 - y) / 25); const gr = x.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,170,80,0)"); gr.addColorStop(0.5, `rgba(255,170,80,${v})`); gr.addColorStop(1, "rgba(255,170,80,0)"); x.fillStyle = gr; x.fillRect(0, y, 64, 1); }
    return new THREE.CanvasTexture(c); })();
  const matRayon = new THREE.MeshBasicMaterial({ map: texRayon, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const matSousPorte = new THREE.MeshBasicMaterial({ map: halo, color: 0xff9a40, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  let iP = 0, iF = 0, iA = 0, iE = 0, iAuv = 0;
  const motifsAuvent = ["natte", "wax", "kente", "rouge"];
  for (const cote of [-1, 1]) {
    for (let z = debut - 2; z > zFond + 3; z -= entre(3.2, 5.5)) {
      if (!occupe(cote, z, 3.4) && r() < 0.8) {
        // une porte, avec parfois un auvent et une applique
        const d = surMur(new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.7), new THREE.MeshStandardMaterial({ map: porte(iP++), roughness: 0.55, alphaTest: 0.5 })), cote, z, 1.35);
        const seuil = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 1.4), new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: 0.9 })); seuil.position.set(cote * (W / 2 - 0.17), 0.06, z); g.add(seuil);
        if (r() < 0.7) {
          // un fil de lumière passe sous la porte et entre les deux battants, et s'étale sur les pavés
          const fente = surMur(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.035), matFente), cote, z, 0.135, 0.02);
          surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.02, 2.0), matInterstice), cote, z, 0.14 + 1.0, 0.021);
          surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.1), matRayon), cote, z, 0.14 + 1.05, 0.025);
          const sol = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), matSousPorte); sol.rotation.x = -Math.PI / 2; sol.position.set(cote * (W / 2 - 0.8), 0.012, z); g.add(sol);
          lumieres.push({ o: fente, ph: r() * 6, sous: sol });
        }
        if (r() < 0.55) {
          const t = motif(motifsAuvent[iAuv++ % 4]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.8, 1);
          const auv = new THREE.Group(); auv.position.set(cote * (W / 2 - 0.005), 3.05, z); auv.rotation.y = -cote * Math.PI / 2; g.add(auv);
          const toileA = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
          toileA.rotation.x = -1.05; toileA.position.set(0, 0, 0.44); auv.add(toileA);
          const barre = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0x3a2516 })); barre.position.set(0, -0.43, 0.87); auv.add(barre);
        } else {
          // applique (lanterne) avec sa flaque de lumière
          const lant = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), new THREE.MeshBasicMaterial({ color: 0x8a6a40 }));
          lant.position.set(cote * (W / 2 - 0.2), 3.0, z + 0.95); g.add(lant);
          const chapeau = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x2a2420 })); chapeau.position.set(lant.position.x, 3.19, lant.position.z); g.add(chapeau);
          const fl = surMur(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), matFlaque), cote, z + 0.95, 2.6, 0.02);
          lumieres.push({ o: fl, ph: r() * 6 });
        }
      } else if (!occupe(cote, z, 2.6) && r() < 0.6) {
        // affiches collées les unes sur les autres
        for (let k = 0; k < 2; k++) {
          // celle du dessus : une des références de goat (pochettes, affiches, Kesh Angels)
          const carte = k === 1 ? afficheRef(iA, REFS[iA % REFS.length]) : affiche(iA);
          iA++;
          const a = surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), new THREE.MeshStandardMaterial({ map: carte, transparent: true, roughness: 0.85, depthWrite: false })), cote, z + entre(-0.4, 0.4), entre(1.5, 2.1), 0.012 + k * 0.002);
          a.rotation.z = entre(-0.05, 0.05);
        }
      }
      // fenêtres hautes, parfois allumées
      const hm = hauteurA(cote, z);
      if (hm > 5.6 && r() < 0.8) {
        const allumee = r() < 0.72;
        const zf = z + entre(-1, 1); let yf = entre(4.3, Math.min(hm - 0.8, 5.6));
        if (occupe(cote, zf, 1.6)) yf = Math.max(yf, 4.85);           // au-dessus d'une station (l'enseigne du studio…), plus haut
        if (allumee) {
          // la pièce derrière : lumière chaude (ou télé bleutée) et, de temps en temps, quelqu'un qui passe
          surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), new THREE.ShaderMaterial({ uniforms: { uT: tempsFen, uVis: visFen, uPh: { value: r() * 40 }, uTele: { value: r() < 0.3 ? 1 : 0 }, uV: { value: 0.6 + r() * 0.5 } }, vertexShader: VERT_FEN, fragmentShader: FRAG_FEN })), cote, zf, yf, 0.011);
          surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), new THREE.MeshBasicMaterial({ map: fenetre(true, iF++, true), color: 0x4a4a4a, alphaTest: 0.5 })), cote, zf, yf, 0.013);
        } else surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), new THREE.MeshStandardMaterial({ map: fenetre(false, iF++), roughness: 0.8 })), cote, zf, yf, 0.012);
      }
      // enseigne en drapeau
      if (!occupe(cote, z, 2.4) && r() < 0.35) {
        const t = enseigne(iE++);
        const pan = new THREE.Group(); pan.position.set(cote * (W / 2 - 0.65), 3.4, z); g.add(pan);
        for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); f.rotation.y = s > 0 ? 0 : Math.PI; f.position.z = s * 0.012; pan.add(f); }
        const bras = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); bras.position.set(cote * (W / 2 - 0.65), 3.67, z); g.add(bras);
      }
    }
  }

  /* ---------- fils électriques : des faisceaux qui traversent la ruelle et courent le long des murs ---------- */
  const noirFil = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.6 });
  const fil = (pts, ep = 0.007) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length), ep, 4), noirFil));
  for (let z = debut - 3; z > zFond + 3; z -= entre(4, 8)) {
    // un faisceau de 2 à 4 fils, d'un mur à l'autre, flèches différentes
    const n = 2 + Math.floor(r() * 3), ya = entre(4.4, 6.4), yb = entre(4.4, 6.4), dz = entre(-3, 3);
    for (let k = 0; k < n; k++) {
      const a2 = new THREE.Vector3(-W / 2 + 0.04, ya + k * 0.07, z + k * 0.05), b2 = new THREE.Vector3(W / 2 - 0.04, yb + k * 0.05, z + dz);
      fil(catenaire(a2, b2, entre(0.25, 0.9), 24), entre(0.005, 0.01));
    }
    // un fil qui descend vers une porte ou un compteur
    const coteC = r() < 0.5 ? -1 : 1;
    if (r() < 0.4 && !occupe(coteC, z - 0.2, 3.2)) { const cote = coteC, x = cote * (W / 2 - 0.03); fil([new THREE.Vector3(x, ya, z), new THREE.Vector3(x, ya - 0.6, z - 0.1), new THREE.Vector3(x, 2.9, z - 0.2)], 0.006); const boite = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.22), new THREE.MeshStandardMaterial({ color: 0x6b6b66, roughness: 0.7 })); boite.position.set(cote * (W / 2 - 0.03), 2.75, z - 0.2); g.add(boite); }
  }
  for (const cote of [-1, 1]) for (const hy of [4.9, 5.25]) {
    const x = cote * (W / 2 - 0.04), pts = [];
    for (let z = debut; z > zFond; z -= 2.5) pts.push(...catenaire(new THREE.Vector3(x, hy, z), new THREE.Vector3(x, hy, z - 2.5), 0.1 + r() * 0.08, 6).slice(0, -1));
    fil(pts, 0.008);
  }

  // linge qui sèche, très haut
  const linge = [];
  const matsLinge = ["wax", "kente", "natte", "rouge"].map((n) => { const t = motif(n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.9); return t; });
  const UNIS = [0xe6007e, 0xffd400, 0x1d3fbb, 0xf4f2ee, 0x49b33a, 0xff7a00];
  for (let zl = -8; zl > zFond + 8; zl -= 26 + r() * 8) {
    const a = new THREE.Vector3(-W / 2 + 0.05, 6.1, zl), b = new THREE.Vector3(W / 2 - 0.05, 6.3, zl - 1.5);
    const pts = catenaire(a, b, 0.35, 20), courbe = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(courbe, 20, 0.005, 4), noirFil));
    for (let k = 0; k < 5; k++) {
      const t = 0.15 + k * 0.17 + entre(-0.03, 0.03), p = courbe.getPoint(t), w = entre(0.45, 0.8), h = entre(0.6, 1.2);
      const mat = r() < 0.6 ? new THREE.MeshStandardMaterial({ map: matsLinge[Math.floor(r() * 4)], side: THREE.DoubleSide, roughness: 0.9 }) : new THREE.MeshStandardMaterial({ color: UNIS[Math.floor(r() * UNIS.length)], side: THREE.DoubleSide, roughness: 0.9 });
      const geo = new THREE.PlaneGeometry(w, h, 4, 6); geo.translate(0, -h / 2, 0);
      const pl = new THREE.Mesh(geo, mat); pl.position.copy(p); pl.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; g.add(pl);
      linge.push({ pl, base: geo.attributes.position.array.slice(), ph: r() * 6 });
    }
  }

  /* ---------- la porte de la médina (bab), au fond ---------- */
  const OW = 3.6, RA = OW / 2, YC = 3.4;                // arc outrepassé : le cercle descend sous sa largeur
  const arcForme = (ra, yc, plein) => {
    const s = new THREE.Shape(); const a0 = -Math.PI * 0.18, a1 = Math.PI * 1.18;
    const x0 = Math.cos(a0) * ra;
    s.moveTo(x0, 0); s.lineTo(x0, yc + Math.sin(a0) * ra);
    s.absarc(0, yc, ra, a0, a1, false);
    s.lineTo(-x0, 0); s.closePath(); return s;
  };
  const HM = 9;
  const mur = new THREE.Shape(); mur.moveTo(-W / 2 - 0.5, 0); mur.lineTo(W / 2 + 0.5, 0); mur.lineTo(W / 2 + 0.5, HM); mur.lineTo(-W / 2 - 0.5, HM); mur.closePath();
  mur.holes.push(new THREE.Path(arcForme(RA, YC).getPoints(48)));
  const geoMur = new THREE.ShapeGeometry(mur, 32);
  { const uv = geoMur.attributes.uv, pos = geoMur.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 6, pos.getY(i) / 8); }
  const murFond = new THREE.Mesh(geoMur, new THREE.MeshStandardMaterial({ map: enduits[0].map, normalMap: enduits[0].normalMap, color: 0x8a6440, roughness: 0.95 }));
  murFond.position.set(0, 0, zFond); g.add(murFond);
  // bandeau de zellige autour de l'arc
  const cz = document.createElement("canvas"); cz.width = cz.height = 256; const zx = cz.getContext("2d");
  const ZC = ["#1e8c45", "#f4f2ee", "#1d3fbb", "#c98a3c", "#151515"];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { zx.fillStyle = ZC[(x * 3 + y * 5) % 5]; zx.fillRect(x * 32, y * 32, 32, 32); zx.fillStyle = ZC[(x + y * 2 + 2) % 5]; zx.beginPath(); zx.moveTo(x * 32 + 16, y * 32 + 2); zx.lineTo(x * 32 + 30, y * 32 + 16); zx.lineTo(x * 32 + 16, y * 32 + 30); zx.lineTo(x * 32 + 2, y * 32 + 16); zx.fill(); }
  const tz = new THREE.CanvasTexture(cz); tz.colorSpace = THREE.SRGBColorSpace; tz.wrapS = tz.wrapT = THREE.RepeatWrapping;
  const anneau = arcForme(RA + 0.45, YC); anneau.holes.push(new THREE.Path(arcForme(RA, YC).getPoints(48)));
  const geoAn = new THREE.ShapeGeometry(anneau, 32); { const uv = geoAn.attributes.uv, pos = geoAn.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 2, pos.getY(i) * 2); }
  const zel = new THREE.Mesh(geoAn, new THREE.MeshStandardMaterial({ map: tz, roughness: 0.35 })); zel.position.set(0, 0, zFond + 0.02); g.add(zel);
  // la grande porte : deux vantaux cloutés qui s'ouvrent vers l'intérieur quand on arrive
  const texPorte = grandePorte();
  const matPorte = new THREE.MeshStandardMaterial({ map: texPorte.map, normalMap: texPorte.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.8, metalness: 0.05 });
  const HP = YC + RA, x0p = Math.cos(-Math.PI * 0.18) * RA;
  const vantaux = [-1, 1].map((sg) => {
    const sh = new THREE.Shape();
    const aBas = sg < 0 ? Math.PI * 1.18 : -Math.PI * 0.18;
    sh.moveTo(0, 0); sh.lineTo(0, YC + RA);
    sh.absarc(0, YC, RA, Math.PI / 2, aBas, sg > 0);
    sh.lineTo(sg * x0p, 0); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh, 24);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / (2 * RA) + 0.5, pos.getY(k) / HP);
    geo.translate(-sg * x0p, 0, 0);                    // pivot sur le gond
    const piv = new THREE.Group(); piv.position.set(sg * x0p, 0, zFond - 0.06); g.add(piv);
    const m = new THREE.Mesh(geo, matPorte); piv.add(m);
    // épaisseur du vantail (chant sombre)
    const chant = new THREE.Mesh(new THREE.BoxGeometry(0.1, YC + RA * 0.6, 0.12), new THREE.MeshStandardMaterial({ color: 0x1a120b, roughness: 0.9 }));
    chant.position.set(-sg * x0p, (YC + RA * 0.6) / 2, -0.06); piv.add(chant);
    return { piv, sg };
  });
  // fil de lumière entre les deux vantaux (porte entrouverte)
  const fente = new THREE.Mesh(new THREE.PlaneGeometry(0.035, YC + RA - 0.1), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.55, toneMapped: false, fog: false }));
  fente.position.set(0, (YC + RA) / 2 - 0.05, zFond - 0.2); g.add(fente);
  // derrière : une grande lumière chaude (au-delà de 1 : le bloom la fait déborder par la porte).
  // C'est la même couleur que le fond de la fin, qui prend le relais quand on y est.
  const cg = document.createElement("canvas"); cg.width = 256; cg.height = 256;
  const cx = cg.getContext("2d"), gr = cx.createRadialGradient(128, 120, 0, 128, 128, 182);
  gr.addColorStop(0, "#fffaf0"); gr.addColorStop(0.3, "#f6dfae"); gr.addColorStop(0.75, "#efc77e"); gr.addColorStop(1, "#e8b663");
  cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
  const tg = new THREE.CanvasTexture(cg); tg.colorSpace = THREE.SRGBColorSpace;
  const prof = zFond - fin;
  const matSas = new THREE.MeshBasicMaterial({ map: tg, side: THREE.BackSide, fog: false, toneMapped: false, color: new THREE.Color(1.6, 1.5, 1.35) });
  const sas = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, HM, prof), matSas);
  sas.position.set(0, HM / 2, zFond - prof / 2 - 0.1); g.add(sas);
  const lumiereFond = new THREE.PointLight(0xffc080, 4, 22, 1.6); lumiereFond.position.set(0, 2.6, zFond + 0.6); g.add(lumiereFond);
  // deux lanternes de part et d'autre de la porte, et leur lumière peinte sur le mur
  for (const s of [-1, 1]) {
    const lant = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0x8a6a40 })); lant.position.set(s * (RA + 0.85), 3.3, zFond + 0.2); g.add(lant);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), matFlaque); fl.position.set(s * (RA + 0.85), 3.0, zFond + 0.03); g.add(fl);
  }
  const eclaire = new THREE.PointLight(0xffb060, 1.5, 10, 1.8); eclaire.position.set(0, 4.5, zFond + 2.5); g.add(eclaire);

  // tablette : objets fixes fusionnés par tronçons (beaucoup moins de dessins), rien au-delà de 60 m
  ciel.userData.toujours = true;
  const fusion = LEGER ? fusionner(g, [ciel, fente, sas, ...linge.map((L) => L.pl), ...vantaux.map((V) => V.piv)]) : null;

  function maj(camZ, t) {
    tempsFen.value = t;
    fusion?.cacherLoin(camZ, 60);
    ciel.material.uniforms.uT.value = t;
    ciel.position.z = camZ;
    { const o = THREE.MathUtils.smoothstep(zFond + 9 - camZ, 0, 6);    // s'ouvre en grand quand on approche
      const a = 0.035 + o * 1.45 + Math.sin(t * 0.7) * 0.006;
      for (const V of vantaux) V.piv.rotation.y = V.sg < 0 ? a : -a;
      fente.material.opacity = 0.55 * (1 - o);
      // tant que la porte est fermée, la lumière du fond n'est pas reflétée par le bassin : sous les vantaux,
      // les vaguelettes l'étalaient en grandes taches éblouissantes qui clignotaient (calque 1 = caméra principale seule)
      const masque = o > 0.02 ? 3 : 2; sas.layers.mask = masque; fente.layers.mask = masque;
      lumiereFond.intensity = 4 + o * 30;                                   // la lumière se répand sur les pavés et les murs
      // plus on avance dedans, plus elle éblouit
      const d = THREE.MathUtils.clamp((zFond + 1 - camZ) / 5, 0, 1); matSas.color.setRGB(1.6 + d * 1.2, 1.5 + d * 1.1, 1.35 + d * 0.9); }
    // le linge bouge dans la brise (seulement celui qui est proche)
    for (const Lg of linge) {
      if (Math.abs(Lg.pl.position.z - camZ) > 30) continue;
      const pos = Lg.pl.geometry.attributes.position, b = Lg.base;
      for (let i = 0; i < pos.count; i++) { const y = b[i * 3 + 1]; pos.setZ(i, b[i * 3 + 2] + Math.sin(t * 1.6 + Lg.ph + b[i * 3] * 3) * 0.08 * (-y)); }
      pos.needsUpdate = true;
    }
  }
  // le ciel est-il visible dans cette direction ? (les façades le cachent jusqu'à leur haut)
  function versLeCiel(o, d) {
    if (d.y < 0.3) return false;            // le ciel, c'est vraiment en l'air
    for (const cote of [-1, 1]) {
      const dx = d.x * cote; if (dx <= 1e-4) continue;
      const t = (cote * W / 2 - o.x) / d.x, y = o.y + d.y * t, z = o.z + d.z * t;
      const f = facades.find((F) => F.cote === cote && z <= F.z0 && z >= F.z1);
      if (f ? y < f.h + 0.55 : y < 9) return false;
    }
    return true;
  }
  // on lève la tête : ce qui n'est pas pris par le brouillard (fenêtres allumées) s'éteint en même temps
  const fondu = (c) => { visFen.value = 1 - c; };
  return { groupe: g, maj, versLeCiel, fondu };
}
