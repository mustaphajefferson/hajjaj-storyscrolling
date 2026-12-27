/* Le salon marocain pop : banquette en wax, coussins, poufs taillés dans des pneus, caisse rouge en guise de
   table basse avec plateau, théière et verres, natte au sol. Au-dessus, un néon rose « Andy Wahloo » qui
   grésille. Clic sur un pouf : il rebondit ; la théière sert le thé en continu ; sur le néon : il clignote. */
import * as THREE from "three";
import { SALON } from "./data.js?v=63";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js?v=63";
import { ajouterLampe } from "./lights.js?v=63";
import { motif } from "./cloth.js?v=63";
import { neon as sonNeon } from "./sons.js?v=63";

function texNeon() {
  const W = 1024, H = 400, c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d");
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  const trace = (txt, font, y, couleur) => {
    ctx.font = font;
    for (const [blur, larg, a] of [[40, 14, 0.5], [18, 8, 0.8], [0, 4, 1]]) { ctx.shadowColor = couleur; ctx.shadowBlur = blur; ctx.strokeStyle = a === 1 ? "#fff0fa" : couleur; ctx.globalAlpha = a; ctx.lineWidth = larg; ctx.strokeText(txt, W / 2, y); }
  };
  trace("عندي والو", '400 190px "Rakkas"', 150, "#ff2d9a");
  trace("ANDY WAHLOO", '400 70px "Bodoni Moda"', 320, "#ff2d9a");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, ratio: W / H };
}

export function creerSalon(scene) {
  const S = SALON;
  const g = groupeMur(scene, S.cote, S.z);
  const it = { type: "salon", ...S, groupe: g, survol: 0, k: 0, hauteurVue: 3.1, interactif: true, titre: "Le salon Andy Wahloo", sous: "Poufs en pneus · thé · néon" };
  const cibles = [];
  const ajoute = (m, part) => { m.userData = { station: it, part }; cibles.push(m); return m; };
  const mat = (nom, rx, ry) => { const t = motif(nom); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); };

  const chargeurC = new THREE.TextureLoader();
  const wax = (i) => { const t = chargeurC.load(`assets/coussins/coussin-${i}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 }); };
  // natte au sol (de la plinthe jusqu'au bord de l'eau)
  const natte = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), mat("natte", 3, 1.2)); natte.rotation.x = -Math.PI / 2; natte.position.set(0, 0.012, 0.65); g.add(natte);
  // banquette contre le mur
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.62), new THREE.MeshStandardMaterial({ color: 0x3a2516, roughness: 0.7 })); base.position.set(0, 0.15, 0.31); g.add(base);
  const matMatelas = wax(6); matMatelas.map.wrapS = matMatelas.map.wrapT = THREE.RepeatWrapping; matMatelas.map.repeat.set(3, 1);
  const matelas = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.64), matMatelas); matelas.position.set(0, 0.37, 0.32); g.add(matelas);
  // coussins : les wax de goat, en vrais coussins rembourrés (bombés au centre, pincés aux coins)
  const geoCoussin = new THREE.BoxGeometry(0.58, 0.48, 0.05, 14, 12, 2);
  { const p = geoCoussin.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / 0.29, v = p.getY(k) / 0.24, gonfle = (1 - u * u) * (1 - v * v);
      p.setZ(k, p.getZ(k) * (0.4 + 2.6 * Math.sqrt(Math.max(0, gonfle))));
      p.setX(k, p.getX(k) * (1 - 0.06 * v * v)); p.setY(k, p.getY(k) * (1 - 0.06 * u * u));     // bords qui rentrent un peu
    }
    geoCoussin.computeVertexNormals(); }
  const coussins = [1, 2, 3, 4].map((n, i) => {
    const c = new THREE.Mesh(geoCoussin, wax(n)); c.position.set(-0.93 + i * 0.62, 0.66, 0.1); c.rotation.x = -0.18; c.rotation.z = (i % 2 ? 1 : -1) * 0.04; g.add(c); return c;
  });
  // poufs en pneus
  const caoutchouc = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const poufs = [[-0.85, 0.95, 5], [0.88, 0.95, 2]].map(([x, z, n]) => {
    const p = new THREE.Group(); p.position.set(x, 0, z); g.add(p);
    const pneu = ajoute(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.11, 14, 32), caoutchouc), "pouf"); pneu.rotation.x = Math.PI / 2; pneu.position.y = 0.12; pneu.scale.z = 1.1; p.add(pneu);
    const dessus = ajoute(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 32), wax(n)), "pouf"); dessus.position.y = 0.24; p.add(dessus);
    pneu.userData.pouf = dessus.userData.pouf = p;
    return { p, v: 0, e: 0 };
  });
  // table basse = caisse de soda rouge renversée + plateau
  const rouge = new THREE.MeshStandardMaterial({ color: 0xd2232a, roughness: 0.5 });
  it.notes = [[0, 2.05, 0.05, "Néon « عندي والو » : « je n'ai rien », le nom de sa marque"], [0.05, 0.5, 0.95, "Théière en métal : le thé se verse de haut, pour qu'il mousse (cliquez)"], [-0.9, 0.46, 0.35, "Banquette en wax : le salon marocain, version pop"]].map(([x, y, z, t]) => ({ p: new THREE.Vector3(x, y, z), u: x < 0 ? 0.3 : 0.7, t }));
  const caisse = new THREE.Group(); caisse.position.set(0.05, 0, 0.95); g.add(caisse);
  for (const [w, h, d, x, y, z] of [[0.62, 0.03, 0.44, 0, 0.36, 0], [0.03, 0.36, 0.44, -0.3, 0.18, 0], [0.03, 0.36, 0.44, 0.3, 0.18, 0], [0.62, 0.36, 0.03, 0, 0.18, -0.205], [0.62, 0.36, 0.03, 0, 0.18, 0.205], [0.62, 0.03, 0.03, 0, 0.1, 0.21]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rouge); b.position.set(x, y, z); caisse.add(b); }
  const argent = new THREE.MeshStandardMaterial({ color: 0xd6d6d6, metalness: 1, roughness: 0.2 });
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.015, 40), argent); plateau.position.y = 0.385; caisse.add(plateau);
  const theiere = new THREE.Group(); theiere.position.set(-0.06, 0.39, 0); caisse.add(theiere);
  const corps = ajoute(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.085, 0.04], [0.08, 0.09], [0.05, 0.12], [0.03, 0.15], [0.035, 0.17], [0.02, 0.19], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 24), argent), "theiere");
  theiere.add(corps);
  const bec = ajoute(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.07, 0.05, 0), new THREE.Vector3(0.12, 0.1, 0), new THREE.Vector3(0.15, 0.17, 0)]), 10, 0.01, 8), argent), "theiere"); theiere.add(bec);
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), argent); anse.position.set(-0.08, 0.09, 0); anse.rotation.z = Math.PI / 2; theiere.add(anse);
  const verres = ["#2fa84f", "#e6007e", "#ffd400"].map((c, i) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 14), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false })); v.position.set(0.08 + i * 0.06, 0.435, 0.08 - i * 0.05); v.renderOrder = 2; caisse.add(v); return v; });
  // le thé dans chaque verre (il se remplit) et sa mousse
  const geoThe = new THREE.CylinderGeometry(0.0205, 0.0175, 1, 14); geoThe.translate(0, 0.5, 0);
  const matThe = new THREE.MeshStandardMaterial({ color: 0x7a3c0e, roughness: 0.15, emissive: 0x3a1a04, emissiveIntensity: 0.6 });
  const matMousse = new THREE.MeshStandardMaterial({ color: 0xe9d6a8, roughness: 0.9 });
  const thes = verres.map((v) => {
    const l = new THREE.Mesh(geoThe, matThe); l.position.set(v.position.x, 0.398, v.position.z); l.scale.y = 0.0001; l.visible = false; caisse.add(l);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), matMousse); m.rotation.x = -Math.PI / 2; m.visible = false; caisse.add(m);
    return { l, m, n: 0 };
  });
  // le filet de thé, versé de haut (geste marocain : on monte la théière pour faire mousser)
  const filet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0045, 1, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xb0601a, roughness: 0.1, emissive: 0x8a4410, emissiveIntensity: 1.2, transparent: true, opacity: 0.92 }));
  filet.visible = false; caisse.add(filet);
  // vapeur au-dessus de la théière
  const vapeur = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.3), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0.35 } }, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform float uT, uA; varying vec2 vUv; void main(){ float x = vUv.x - 0.5 - sin(vUv.y * 9.0 - uT * 2.0) * 0.12 * vUv.y; float a = exp(-x * x * 60.0) * smoothstep(0.0, 0.2, vUv.y) * (1.0 - vUv.y) * uA; gl_FragColor = vec4(vec3(1.0), a); }",
  }));
  vapeur.position.set(0.09, 0.78, 0.95); g.add(vapeur);

  // néon rose
  const { t, ratio } = texNeon();
  const NL = 2.3;
  const neon = ajoute(new THREE.Mesh(new THREE.PlaneGeometry(NL, NL / ratio), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), "neon");
  neon.position.set(0, 2.05, 0.03); g.add(neon);
  const lueur = new THREE.PointLight(0xff2d9a, 1.2, 4, 1.6); lueur.position.set(0, 2.0, 0.6); g.add(lueur);
  // petites fixations du néon
  for (const x of [-0.9, 0, 0.9]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 6), argent); f.rotation.x = Math.PI / 2; f.position.set(x, 2.32, 0.02); g.add(f); }

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 1.3, 0.5); g.add(it.cible);
  it.cibles = cibles;
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, 3.0, 2.4), new THREE.Vector3(0, 0.3, 0.7), 0.35);
  texteMur(g, { date: "Andy Wahloo", titre: "Le salon", technique: ["Pneus, caisses, natte, wax", "Cliquez : poufs, néon"], paragraphes: ["« On a toujours à manger, du café, du thé, tous les vêtements. On joue toujours de la musique. On prend le temps : on ne met pas les gens à froid sur la natte en plastique. » — Jenny Fremont, sur ses séances photo", "Il meuble avec ce qu'on jette : pneus devenus poufs, caisses de soda en tables, plaques de rue en plateaux. Comme dans le Riad Yima, sa maison-galerie-café de Marrakech.", "« C'est quelqu'un qui aime énormément manger. Manger fait partie du travail aussi. Et avoir une bonne odeur de bouffe. » — Jenny Fremont"] }, 2.6, 2.0)
    .forEach((m) => { m.position.y += 0.2; (it.textes ||= []).push(m); });

  let verse = 0, coupure = 0, gresil = 0, cible = 0;
  const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  it.saisir = (hit) => {
    const d = hit.object.userData;
    if (d.part === "pouf") { const p = poufs.find((q) => q.p === d.pouf); p.v = 6; }
    else if (d.part === "neon") coupure = 1.2;
    return true;
  };
  it.glisser = () => {}; it.lacher = () => {};
  let onPrec = 1;
  it.maj = (dt, tps, camZ) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    if (Math.abs(camZ - S.z) > 28) return;
    // néon : grésille de temps en temps, s'éteint quand on clique
    gresil = Math.random() < 0.004 ? 0.4 : Math.max(0, gresil - dt);
    coupure = Math.max(0, coupure - dt);
    let on = 1;
    if (gresil > 0) on = Math.random() < 0.5 ? 0.25 : 1;
    if (coupure > 0) on = coupure > 0.9 ? 0 : Math.random() < 0.6 ? 0.1 : 1;
    neon.material.opacity = (0.35 + 0.65 * on) * 0.6; lueur.intensity = 1.2 * on;
    // chaque coupure du néon s'entend (plus fort quand on est devant)
    if (on < 0.5 && onPrec >= 0.5) sonNeon(THREE.MathUtils.clamp(1.4 - Math.abs(camZ - S.z) / 12, 0, 1));
    onPrec = on;
    // poufs : ressort amorti
    for (const p of poufs) { p.v += -p.e * 120 * dt; p.v *= Math.exp(-dt * 5); p.e += p.v * dt; p.p.scale.set(1 - p.e * 0.3, 1 + p.e, 1 - p.e * 0.3); }
    // le thé versé de haut : la théière se lève au-dessus d'un verre, s'incline, monte très haut pendant
    // que le filet coule (le thé mousse), redescend, puis revient sur le plateau
    // le thé est servi en continu (idle) : la théière monte et descend sans arrêt, verre après verre ;
    // quand les trois sont pleins, on les vide et on recommence
    if (verse === 0) {
      if (thes.every((x) => x.n >= 1)) thes.forEach((x) => { x.n = 0; x.l.visible = x.m.visible = false; });
      cible = thes.findIndex((x) => x.n < 1); verse = 0.0001;
    }
    if (verse > 0) {
      verse = Math.min(1.0001, verse + dt / 5.2);
      const p = verse, T = thes[cible], V = verres[cible];
      const va = ss(0.0, 0.16, p) * (1 - ss(0.86, 1.0, p));                        // de la pose de repos à la pose « verser »
      const incl = ss(0.12, 0.24, p) * (1 - ss(0.8, 0.9, p)) * 1.0;
      const haut = 0.1 + 0.5 * Math.sin(Math.PI * THREE.MathUtils.clamp((p - 0.24) / 0.58, 0, 1));
      theiere.rotation.z = -incl;
      // on place la théière pour que le bec soit juste au-dessus du verre
      const c = Math.cos(-incl), si = Math.sin(-incl);
      const bx = 0.15 * c - 0.17 * si, by = 0.15 * si + 0.17 * c;
      const viseX = V.position.x - bx, viseY = 0.475 + haut - by, viseZ = V.position.z;
      theiere.position.set(THREE.MathUtils.lerp(-0.06, viseX, va), THREE.MathUtils.lerp(0.39, viseY, va), THREE.MathUtils.lerp(0, viseZ, va));
      const coule = p > 0.25 && p < 0.82;
      filet.visible = coule;
      if (coule) {
        const yb = theiere.position.y + by, yv = 0.398 + 0.065 * T.n;
        filet.position.set(V.position.x, (yb + yv) / 2, V.position.z); filet.scale.set(1 + Math.sin(tps * 40) * 0.15, Math.max(0.001, yb - yv), 1);
        T.n = Math.min(1, T.n + dt / 2.6);
      }
      T.l.visible = T.n > 0; T.l.scale.y = 0.065 * T.n;
      T.m.visible = T.n > 0.25; T.m.position.set(V.position.x, 0.4 + 0.065 * T.n, V.position.z); T.m.scale.setScalar(0.9 + Math.sin(tps * 7) * 0.05);
      if (p >= 1) { verse = 0; theiere.rotation.z = 0; theiere.position.set(-0.06, 0.39, 0); filet.visible = false; }
    }
    vapeur.material.uniforms.uT.value = tps;
  };
  return it;
}
