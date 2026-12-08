/* La ruelle de médina, la nuit : « comme si on entrait dans la ruelle de son esprit ».
   Façades chaulées de hauteurs différentes (bandeau peint écaillé en bas), portes en fer peintes,
   fenêtres à grilles (certaines allumées), affiches déchirées, enseignes peintes, fils électriques,
   guirlandes d'ampoules colorées, linge qui sèche, auvents en wax et en natte, créneaux sur le ciel
   étoilé, pavés autour du bassin. Au fond : une porte de médina (bab) en arc outrepassé.
   Tout est en plans texturés (rendu « photo »), pas en modèles lisses. Les ampoules ne sont pas de vraies
   lumières : leur éclat sur les murs est peint (flaques de lumière additives), pour rester léger. */
import * as THREE from "three";
import { COULOIR, PAIRES, FIL, MOTO, SALON, VINYLE, ETAGERE, TITRES } from "./data.js";
import { enduit, bandeau, paves, porte, fenetre, affiche, enseigne, creneaux, flaque } from "./medina-textures.js";
import { textureHalo } from "./textures.js";
import { motif } from "./cloth.js";

let graine = 41;
const r = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const entre = (a, b) => a + r() * (b - a);

// zones occupées par les œuvres et les installations, par côté (on n'y met ni porte ni enseigne)
function occupe(cote, z, marge) {
  const st = [...PAIRES.flatMap((p) => [{ cote: -1, z: p.z }, { cote: 1, z: p.z }]), FIL, MOTO, SALON, VINYLE, ETAGERE];
  return st.some((s) => s.cote === cote && Math.abs(s.z - z) < marge);
}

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
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        float el = max(vD.y, 0.0);
        vec3 c = mix(vec3(0.05,0.07,0.16), vec3(0.008,0.01,0.03), pow(el, 0.6));
        vec2 uv = vec2(atan(vD.z, vD.x) * 120.0, vD.y * 160.0);
        vec2 id = floor(uv), f = fract(uv) - 0.5;
        float s = h(id); float etoile = step(0.985, s) * smoothstep(0.18, 0.0, length(f + (vec2(h(id+3.1), h(id+7.7)) - 0.5) * 0.6));
        etoile *= 0.6 + 0.4 * sin(uT * (1.0 + s * 3.0) + s * 40.0);
        c += vec3(1.0, 0.95, 0.85) * etoile * smoothstep(0.05, 0.3, el);
        // voie lactée très discrète
        float voie = exp(-pow((vD.x * 0.8 + vD.y * 0.6 - 0.35) * 5.0, 2.0)) * 0.05;
        c += vec3(0.5, 0.55, 0.8) * voie * (0.6 + 0.4 * h(floor(uv * 0.3)));
        // le croissant de lune au-dessus de la porte du fond
        vec3 dl = normalize(vec3(0.15, 0.42, -1.0));
        float d1 = distance(vD, dl), d2 = distance(vD, normalize(dl + vec3(0.012, 0.008, 0.0)));
        float lune = smoothstep(0.03, 0.028, d1) * smoothstep(0.026, 0.03, d2);
        c += vec3(1.0, 0.92, 0.75) * lune * 1.6 + vec3(0.4, 0.45, 0.7) * exp(-d1 * 18.0) * 0.12;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  ciel.position.set(0, 0, zc); g.add(ciel);

  /* ---------- clair de lune : une lumière froide, rasante, venue d'en haut à gauche ---------- */
  const lune = new THREE.DirectionalLight(0x9fb4e6, 0.55); lune.position.set(4, 10, -6); lune.target.position.set(0, 0, 0); g.add(lune, lune.target);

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
      if (r() < 0.5) { const tuyau = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 8), new THREE.MeshStandardMaterial({ color: 0x5b5d5a, roughness: 0.6, metalness: 0.4 })); tuyau.position.set(cote * (W / 2 - 0.06), h / 2, z - 0.05); g.add(tuyau); }
      facades.push({ cote, z0: z, z1: z - len, h });
      z -= len;
    }
  }
  const hauteurA = (cote, z) => (facades.find((f) => f.cote === cote && z <= f.z0 && z >= f.z1) || { h: 6 }).h;

  /* ---------- sol : pavés + bordure de pierre autour du bassin ---------- */
  const P = paves(); P.map.repeat.set(1.3 / 1.6, L / 1.6); P.normalMap.repeat.copy(P.map.repeat); P.map.anisotropy = aniso;
  const bw = (W - E) / 2;
  const matSol = new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.normalMap, roughness: 0.8, color: 0xb0a898 });
  const matBord = new THREE.MeshStandardMaterial({ color: 0x8c8274, roughness: 0.85, map: P.map });
  for (const s of [-1, 1]) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(bw, L), matSol); sol.rotation.x = -Math.PI / 2; sol.position.set(s * (E / 2 + bw / 2), 0, zc); g.add(sol);
    const bord = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, L), matBord); bord.position.set(s * (E / 2 + 0.11), -0.17, zc); g.add(bord);
  }

  /* ---------- portes, fenêtres, affiches, enseignes ---------- */
  const halo = textureHalo(), texFlaque = flaque();
  const matFlaque = new THREE.MeshBasicMaterial({ map: texFlaque, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const surMur = (obj, cote, z, y, dz = 0.01) => { obj.position.set(cote * (W / 2 - dz), y, z); obj.rotation.y = -cote * Math.PI / 2; g.add(obj); return obj; };
  const lumieres = [];      // éléments qui scintillent
  let iP = 0, iF = 0, iA = 0, iE = 0, iAuv = 0;
  const motifsAuvent = ["natte", "wax", "kente", "rouge"];
  for (const cote of [-1, 1]) {
    for (let z = debut - 2; z > zFond + 3; z -= entre(3.2, 5.5)) {
      if (!occupe(cote, z, 3.4) && r() < 0.8) {
        // une porte, avec parfois un auvent et une applique
        const d = surMur(new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.7), new THREE.MeshStandardMaterial({ map: porte(iP++), roughness: 0.55, alphaTest: 0.5 })), cote, z, 1.35);
        const seuil = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 1.4), new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: 0.9 })); seuil.position.set(cote * (W / 2 - 0.17), 0.06, z); g.add(seuil);
        if (r() < 0.55) {
          const t = motif(motifsAuvent[iAuv++ % 4]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.8, 1);
          const auv = new THREE.Group(); auv.position.set(cote * (W / 2 - 0.005), 3.05, z); auv.rotation.y = -cote * Math.PI / 2; g.add(auv);
          const toileA = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
          toileA.rotation.x = -1.05; toileA.position.set(0, 0, 0.44); auv.add(toileA);
          const barre = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0x3a2516 })); barre.position.set(0, -0.43, 0.87); auv.add(barre);
        } else {
          // applique (lanterne) avec sa flaque de lumière
          const lant = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }));
          lant.position.set(cote * (W / 2 - 0.2), 3.0, z + 0.95); g.add(lant);
          const chapeau = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x2a2420 })); chapeau.position.set(lant.position.x, 3.19, lant.position.z); g.add(chapeau);
          const fl = surMur(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), matFlaque), cote, z + 0.95, 2.6, 0.02);
          lumieres.push({ o: fl, ph: r() * 6 });
        }
      } else if (!occupe(cote, z, 2.6) && r() < 0.6) {
        // affiches collées les unes sur les autres
        for (let k = 0; k < 2; k++) {
          const a = surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), new THREE.MeshStandardMaterial({ map: affiche(iA++), transparent: true, roughness: 0.85, depthWrite: false })), cote, z + entre(-0.4, 0.4), entre(1.5, 2.1), 0.012 + k * 0.002);
          a.rotation.z = entre(-0.05, 0.05);
        }
      }
      // fenêtres hautes, parfois allumées
      const hm = hauteurA(cote, z);
      if (hm > 5.6 && r() < 0.55) {
        const allumee = r() < 0.5;
        surMur(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), allumee ? new THREE.MeshBasicMaterial({ map: fenetre(true, iF++), toneMapped: false }) : new THREE.MeshStandardMaterial({ map: fenetre(false, iF++), roughness: 0.8 })), cote, z + entre(-1, 1), entre(4.3, Math.min(hm - 0.8, 5.6)), 0.012);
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

  /* ---------- fils électriques, guirlandes d'ampoules, linge ---------- */
  const noirFil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
  const ampoules = [], couleursAmp = [0xffd59a, 0xffd59a, 0xffd59a, 0xff4060, 0x60ff90, 0x6aa0ff, 0xffe040];
  for (let z = debut - 4; z > zFond + 4; z -= entre(6, 9)) {
    // une guirlande qui traverse la ruelle en biais
    const a = new THREE.Vector3(-W / 2 + 0.05, entre(4.6, 5.6), z), b = new THREE.Vector3(W / 2 - 0.05, entre(4.6, 5.6), z - entre(-2.5, 2.5));
    const pts = catenaire(a, b, entre(0.5, 1.0), 40);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.007, 4), noirFil));
    const n = Math.floor(a.distanceTo(b) / 0.42);
    for (let i = 1; i < n; i++) { const p = new THREE.CatmullRomCurve3(pts).getPoint(i / n); p.y -= 0.05; ampoules.push({ p, c: couleursAmp[Math.floor(r() * couleursAmp.length)], ph: r() * 6 }); }
    // l'éclat des ampoules sur les murs, aux deux bouts
    for (const [pt, cote] of [[a, -1], [b, 1]]) { const fl = surMur(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), matFlaque), cote, pt.z, pt.y - 0.6, 0.02); lumieres.push({ o: fl, ph: r() * 6 }); }
    // fils électriques en plus, le long des murs et en travers
    if (r() < 0.7) { const c1 = new THREE.Vector3(-W / 2 + 0.05, entre(5.8, 6.6), z - 1), c2 = new THREE.Vector3(W / 2 - 0.05, entre(5.8, 6.6), z - entre(2, 5)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catenaire(c1, c2, entre(0.3, 0.7))), 24, 0.006, 4), noirFil)); }
  }
  for (const cote of [-1, 1]) { const a = new THREE.Vector3(cote * (W / 2 - 0.04), 4.9, debut), b = new THREE.Vector3(cote * (W / 2 - 0.04), 4.9, zFond); const pts = []; for (let z = debut; z > zFond; z -= 2.5) pts.push(...catenaire(new THREE.Vector3(a.x, 4.9, z), new THREE.Vector3(a.x, 4.9, z - 2.5), 0.12, 6).slice(0, -1)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, 0.008, 4), noirFil)); }
  const imAmp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), ampoules.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  ampoules.forEach((A, i) => { m4.makeTranslation(A.p.x, A.p.y, A.p.z); imAmp.setMatrixAt(i, m4); imAmp.setColorAt(i, col.setHex(A.c).multiplyScalar(1.6)); });
  g.add(imAmp);
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.Float32BufferAttribute(ampoules.flatMap((A) => [A.p.x, A.p.y, A.p.z]), 3));
  gp.setAttribute("color", new THREE.Float32BufferAttribute(ampoules.flatMap((A) => col.setHex(A.c).toArray()), 3));
  const lueurs = new THREE.Points(gp, new THREE.PointsMaterial({ map: halo, size: 0.55, vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
  g.add(lueurs);

  // linge qui sèche, très haut
  const linge = [];
  const matsLinge = ["wax", "kente", "natte", "rouge"].map((n) => { const t = motif(n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.9); return t; });
  const UNIS = [0xe6007e, 0xffd400, 0x1d3fbb, 0xf4f2ee, 0x49b33a, 0xff7a00];
  for (const zl of [-22, -56, -80, -104]) {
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
  const murFond = new THREE.Mesh(geoMur, new THREE.MeshStandardMaterial({ map: enduits[0].map, normalMap: enduits[0].normalMap, color: 0xd29456, roughness: 0.95 }));
  murFond.position.set(0, 0, zFond); g.add(murFond);
  // bandeau de zellige autour de l'arc
  const cz = document.createElement("canvas"); cz.width = cz.height = 256; const zx = cz.getContext("2d");
  const ZC = ["#1e8c45", "#f4f2ee", "#1d3fbb", "#c98a3c", "#151515"];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { zx.fillStyle = ZC[(x * 3 + y * 5) % 5]; zx.fillRect(x * 32, y * 32, 32, 32); zx.fillStyle = ZC[(x + y * 2 + 2) % 5]; zx.beginPath(); zx.moveTo(x * 32 + 16, y * 32 + 2); zx.lineTo(x * 32 + 30, y * 32 + 16); zx.lineTo(x * 32 + 16, y * 32 + 30); zx.lineTo(x * 32 + 2, y * 32 + 16); zx.fill(); }
  const tz = new THREE.CanvasTexture(cz); tz.colorSpace = THREE.SRGBColorSpace; tz.wrapS = tz.wrapT = THREE.RepeatWrapping;
  const anneau = arcForme(RA + 0.45, YC); anneau.holes.push(new THREE.Path(arcForme(RA, YC).getPoints(48)));
  const geoAn = new THREE.ShapeGeometry(anneau, 32); { const uv = geoAn.attributes.uv, pos = geoAn.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 2, pos.getY(i) * 2); }
  const zel = new THREE.Mesh(geoAn, new THREE.MeshStandardMaterial({ map: tz, roughness: 0.35 })); zel.position.set(0, 0, zFond + 0.02); g.add(zel);
  // placeholder : voile de lumière dans l'arc
  const geoVoile = new THREE.ShapeGeometry(arcForme(RA, YC), 32);
  { const uv = geoVoile.attributes.uv, pos = geoVoile.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / OW + 0.5, pos.getY(i) / (YC + RA)); }
  const voile = new THREE.Mesh(geoVoile, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uTemps: { value: 0 }, uOuvert: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uTemps, uOuvert; varying vec2 vUv;
      void main(){ float bande = 0.5 + 0.5 * sin(vUv.x * 40.0 + sin(vUv.y * 3.0 + uTemps * 0.6) * 2.0);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.66), (0.55 + 0.25 * bande) * (1.0 - uOuvert)); }`,
  }));
  voile.position.set(0, 0, zFond - 0.05); g.add(voile);
  // derrière : lumière chaude
  const cg = document.createElement("canvas"); cg.width = 8; cg.height = 256;
  const cx = cg.getContext("2d"), gr = cx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#fff3dc"); gr.addColorStop(0.6, "#f0d2a6"); gr.addColorStop(1, "#c99b6a");
  cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
  const tg = new THREE.CanvasTexture(cg); tg.colorSpace = THREE.SRGBColorSpace;
  const prof = zFond - fin;
  const sas = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, HM, prof), new THREE.MeshBasicMaterial({ map: tg, side: THREE.BackSide, fog: false }));
  sas.position.set(0, HM / 2, zFond - prof / 2 - 0.1); g.add(sas);
  const lumiereFond = new THREE.PointLight(0xffd6a0, 40, 26, 1.6); lumiereFond.position.set(0, 3, zFond - 3); g.add(lumiereFond);
  // deux lanternes de part et d'autre de la porte, et leur lumière peinte sur le mur
  for (const s of [-1, 1]) {
    const lant = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); lant.position.set(s * (RA + 0.85), 3.3, zFond + 0.2); g.add(lant);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), matFlaque); fl.position.set(s * (RA + 0.85), 3.0, zFond + 0.03); g.add(fl);
  }
  const eclaire = new THREE.PointLight(0xffb060, 6, 9, 1.8); eclaire.position.set(0, 4.5, zFond + 2.5); g.add(eclaire);

  function maj(camZ, t) {
    ciel.material.uniforms.uT.value = t;
    ciel.position.z = camZ;
    voile.material.uniforms.uTemps.value = t;
    voile.material.uniforms.uOuvert.value = THREE.MathUtils.smoothstep(zFond + 6 - camZ, 0, 5.5);
    for (const L of lumieres) L.o.material.opacity = 1;   // (matériau partagé)
    lueurs.material.opacity = 0.45 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    // le linge bouge dans la brise (seulement celui qui est proche)
    for (const Lg of linge) {
      if (Math.abs(Lg.pl.position.z - camZ) > 30) continue;
      const pos = Lg.pl.geometry.attributes.position, b = Lg.base;
      for (let i = 0; i < pos.count; i++) { const y = b[i * 3 + 1]; pos.setZ(i, b[i * 3 + 2] + Math.sin(t * 1.6 + Lg.ph + b[i * 3] * 3) * 0.08 * (-y)); }
      pos.needsUpdate = true;
    }
  }
  return { groupe: g, maj };
}
