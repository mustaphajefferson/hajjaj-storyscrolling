/* Partie II. Le mur de graffiti : un pan de mur déjà couvert de tags (darija, lettrages, couronnes) et,
   par terre, des bombes de peinture. On s'approche, on clique sur une bombe pour prendre sa couleur,
   puis on peint sur le mur en glissant. Le pschhh suit le geste ; la peinture coule parfois. */
import * as THREE from "three";
import { GRAFFITI } from "./data.js?v=38";
import { station, toile, usure } from "./peint.js?v=38";
import { audio } from "./musique.js?v=38";

const COULEURS = ["#e6007e", "#ffd400", "#1d3fbb", "#49b33a", "#ff7a00", "#f4f2ee"];
const LW = 3.4, LH = 2.4, TW = 1280, TH = Math.round(TW * LH / LW);

function bulle(c, txt, x, y, taille, fond, contour, rot = -0.08) {
  c.save(); c.translate(x, y); c.rotate(rot); c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `400 ${taille}px "Alfa Slab One"`; c.lineJoin = "round";
  c.strokeStyle = "#111"; c.lineWidth = taille * 0.28; c.strokeText(txt, 0, 0);
  c.strokeStyle = contour; c.lineWidth = taille * 0.16; c.strokeText(txt, 0, 0);
  const g = c.createLinearGradient(0, -taille / 2, 0, taille / 2); g.addColorStop(0, fond); g.addColorStop(1, "#fff"); c.fillStyle = g; c.fillText(txt, 0, 0);
  c.restore();
}
function coulure(c, x, y, coul, l) { c.strokeStyle = coul; c.lineWidth = 3 + Math.random() * 3; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 2, y + l); c.stroke(); c.fillStyle = coul; c.beginPath(); c.arc(x, y + l, 4, 0, 7); c.fill(); }
function murTag(c, W, H) {
  // enduit gris-rose, taches, bas plus sale
  c.fillStyle = "#b7aca0"; c.fillRect(0, 0, W, H);
  usure(c, W, H, 300, 0.12);
  const g = c.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, "rgba(40,30,20,0)"); g.addColorStop(1, "rgba(40,30,20,.45)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // vieux aplats repeints
  c.fillStyle = "rgba(29,63,187,.55)"; c.fillRect(W * 0.62, H * 0.08, W * 0.34, H * 0.34);
  c.fillStyle = "rgba(230,0,126,.35)"; c.fillRect(W * 0.04, H * 0.55, W * 0.3, H * 0.3);
  bulle(c, "WAHLOO", W * 0.42, H * 0.36, 150, "#ffd400", "#e6007e");
  for (let i = 0; i < 9; i++) coulure(c, W * 0.2 + Math.random() * W * 0.45, H * 0.43, "#e6007e", 20 + Math.random() * 70);
  c.save(); c.translate(W * 0.78, H * 0.24); c.rotate(0.05); c.fillStyle = "#fff"; c.font = '400 120px "Rakkas"'; c.textAlign = "center"; c.fillText("حجاج", 0, 30); c.restore();
  // couronne
  c.strokeStyle = "#ffd400"; c.lineWidth = 6; c.beginPath(); c.moveTo(W * 0.13, H * 0.2); c.lineTo(W * 0.15, H * 0.1); c.lineTo(W * 0.18, H * 0.17); c.lineTo(W * 0.21, H * 0.08); c.lineTo(W * 0.24, H * 0.17); c.lineTo(W * 0.27, H * 0.1); c.lineTo(W * 0.29, H * 0.2); c.closePath(); c.stroke();
  c.fillStyle = "#111"; c.font = '400 40px "Rakkas"'; c.fillText("زنقة", W * 0.15, H * 0.29);
  // tags fins
  c.strokeStyle = "#111"; c.lineWidth = 4; c.lineCap = "round";
  for (let k = 0; k < 6; k++) { const x0 = Math.random() * W * 0.8, y0 = H * (0.6 + Math.random() * 0.3); c.beginPath(); c.moveTo(x0, y0); for (let i = 0; i < 9; i++) c.quadraticCurveTo(x0 + i * 14 + 10, y0 - 30 + Math.random() * 40, x0 + i * 16 + 16, y0 + Math.random() * 10); c.stroke(); }
  bulle(c, "نجوم", W * 0.66, H * 0.72, 150, "#49b33a", "#1d3fbb", 0.04);
  c.fillStyle = "#f4f2ee"; c.font = '400 36px "Alfa Slab One"'; c.fillText("ANDI WALOU 1440", W * 0.24, H * 0.93);
}
function texBombe(coul) {
  return toile(256, 256, (c, W, H) => {
    c.fillStyle = coul; c.fillRect(0, 0, W, H);
    c.fillStyle = "#111"; c.fillRect(0, H * 0.4, W, H * 0.24);
    c.fillStyle = coul; c.font = '400 40px "Alfa Slab One"'; c.textAlign = "center"; c.fillText("SPRAY", W / 4, H * 0.58); c.fillText("SPRAY", W * 0.75, H * 0.58);
    c.fillStyle = "rgba(0,0,0,.25)"; for (let i = 0; i < 6; i++) c.fillRect(Math.random() * W, H * 0.64, 4, 20 + Math.random() * 60);
    usure(c, W, H, 30, 0.2);
  });
}

export function creerGraffiti(scene) {
  const S = GRAFFITI;
  const { g, it } = station(scene, S, { type: "graffiti", titre: "Le mur", sous: "Prenez une bombe, peignez par-dessus", hauteurVue: 2.9, cible: [0, 1.5, 0.1], lampe: [[0, 5.0, 2.7], [0, 1.4, 0]], force: 0.95 });
  const tex = toile(TW, TH, murTag, { grainA: 0.05 });
  const ctx = tex.userData.ctx;
  const mur = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 })), "mur");
  mur.position.set(0, 0.25 + LH / 2, 0.02); g.add(mur);
  it.noter([[-0.6, 0.18, 0.5, "Bombes aérosol : l'outil des graffeurs du hip-hop"]]);
  // les bombes, debout par terre devant le mur
  const geoB = new THREE.CylinderGeometry(0.033, 0.033, 0.2, 18);
  const tete = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.03, 10), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 }));
  const bombes = COULEURS.map((c, i) => {
    const m = it.ajoute(new THREE.Mesh(geoB, new THREE.MeshStandardMaterial({ map: texBombe(c), metalness: 0.4, roughness: 0.35 })), "bombe");
    m.position.set(-1.1 + i * 0.16 + (i % 2) * 0.03, 0.1, 0.4 + (i % 3) * 0.07); m.rotation.y = i;
    const t = tete.clone(); t.position.y = 0.115; m.add(t); g.add(m);
    const B = { m, c, v: 0, e: 0 }; m.userData.bombe = B; return B;
  });
  // l'état d'origine (pour effacer ce qu'on a peint) + deux plaques : la consigne et « effacer »
  let origine = ctx.getImageData(0, 0, TW, TH);
  // les graffitis de goat (détourés en code : le blanc devient transparent), collés un peu partout,
  // à des tailles et des angles différents, certains repassés en couleur, comme sur un vrai mur
  const GRAFS = [
    ["graf-1", 0.07, 0.58, 0.2, -0.06, "#111111"], ["graf-2", 0.5, 0.08, 0.3, 0.05, "#111111"], ["graf-3", 0.9, 0.5, 0.1, 0.02, "#f4f2ee"],
    ["graf-4", 0.36, 0.86, 0.26, -0.04, "#1d3fbb"], ["graf-5", 0.83, 0.88, 0.22, 0.07, "#111111"], ["graf-2", 0.14, 0.42, 0.16, -0.12, "#e6007e"],
  ];
  let restants = GRAFS.length;
  for (const [nom, x, y, l, rot, coul] of GRAFS) {
    const im = new Image();
    im.onload = () => {
      const w = l * TW, h = w * im.height / im.width;
      const o = document.createElement("canvas"); o.width = Math.ceil(w); o.height = Math.ceil(h); const oc = o.getContext("2d");
      oc.drawImage(im, 0, 0, w, h); oc.globalCompositeOperation = "source-in"; oc.fillStyle = coul; oc.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(x * TW, y * TH); ctx.rotate(rot); ctx.globalAlpha = 0.92; ctx.drawImage(o, -w / 2, -h / 2); ctx.restore();
      tex.needsUpdate = true;
      if (--restants === 0) origine = ctx.getImageData(0, 0, TW, TH);
    };
    im.src = `assets/graffiti/${nom}.webp`;
  }
  const plaque = (txt, w, fond, encre) => toile(512, 96, (c, W2, H2) => { c.fillStyle = fond; c.fillRect(0, 0, W2, H2); c.fillStyle = encre; c.font = '400 34px "Alfa Slab One"'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, W2 / 2, H2 / 2 + 2); }, { grainA: 0.04 });
  const consigne = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshStandardMaterial({ map: plaque("PEIGNEZ PAR-DESSUS", 1.5, "#111111", "#ffd400"), roughness: 0.6 }));
  consigne.position.set(-LW / 2 + 0.85, 0.25 + LH + 0.2, 0.025); g.add(consigne);
  const effacer = it.ajoute(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.21), new THREE.MeshStandardMaterial({ map: plaque("✕ EFFACER MES TAGS", 1.1, "#f4f2ee", "#111111"), roughness: 0.6 })), "effacer");
  effacer.position.set(LW / 2 - 0.6, 0.25 + LH + 0.2, 0.025); g.add(effacer);
  it.texte({ date: "La rue", titre: "Le mur", technique: ["Bombes de peinture", "Cliquez une bombe, peignez"], paragraphes: ["Londres, années 80 : hip-hop, funk, soul, reggae. En 1984, Hajjaj ouvre sur Carnaby Street sa boutique R.A.P., pour « Real Artistic People », qui devient le repaire de ses amis artistes.", "À votre tour de laisser une trace sur le mur."] }, LW, 1.7);

  let couleur = COULEURS[0], peint = false, dernier = null, sifflement = null;
  bombes[0].e = 1;
  const rc = new THREE.Raycaster();
  const uvSous = (ray) => { rc.set(ray.origin, ray.direction); const h = rc.intersectObject(mur, false)[0]; return h ? h.uv : null; };
  const pschhh = (on) => {
    const a = audio();
    if (on && !sifflement) {
      const n = a.sampleRate, b = a.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource(); s.buffer = b; s.loop = true;
      const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 3000;
      const gg = a.createGain(); gg.gain.value = 0; gg.gain.linearRampToValueAtTime(0.07, a.currentTime + 0.05);
      s.connect(f).connect(gg).connect(a.destination); s.start(); sifflement = { s, gg };
    } else if (!on && sifflement) { const { s, gg } = sifflement; gg.gain.linearRampToValueAtTime(0, a.currentTime + 0.08); s.stop(a.currentTime + 0.1); sifflement = null; }
  };
  const vaporiser = (u, v) => {
    const x = u * TW, y = (1 - v) * TH, R = 26;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, couleur); gr.addColorStop(0.45, couleur + "cc"); gr.addColorStop(1, couleur + "00");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
    ctx.fillStyle = couleur; for (let i = 0; i < 10; i++) { const a = Math.random() * 7, r = R * (0.8 + Math.random() * 0.9); ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.5, 1.5); }
    if (Math.random() < 0.025) coulure(ctx, x + (Math.random() - 0.5) * 10, y + 8, couleur, 20 + Math.random() * 60);
    tex.needsUpdate = true;
  };
  const tracer = (uv) => {
    if (dernier) { const d = Math.hypot((uv.x - dernier.x) * TW, (uv.y - dernier.y) * TH), n = Math.ceil(d / 8); for (let i = 1; i <= n; i++) vaporiser(dernier.x + (uv.x - dernier.x) * i / n, dernier.y + (uv.y - dernier.y) * i / n); }
    else vaporiser(uv.x, uv.y);
    dernier = uv.clone();
  };
  it.saisir = (hit, ray) => {
    const d = hit.object.userData;
    if (d.part === "bombe") { couleur = d.bombe.c; bombes.forEach((B) => (B.e = B === d.bombe ? 1 : 0)); d.bombe.v = 3; return true; }
    if (d.part === "effacer") { ctx.putImageData(origine, 0, 0); tex.needsUpdate = true; effacer.scale.setScalar(0.9); setTimeout(() => effacer.scale.setScalar(1), 150); return true; }
    if (d.part === "mur") { peint = true; dernier = null; const uv = uvSous(ray); if (uv) tracer(uv); pschhh(true); return true; }
    return false;
  };
  it.glisser = (ray) => { if (!peint) return; const uv = uvSous(ray); if (uv) tracer(uv); };
  it.lacher = () => { peint = false; dernier = null; pschhh(false); };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    for (const B of bombes) {
      B.v += (-B.m.userData.h || 0) * 0; B.m.userData.h = (B.m.userData.h || 0) + B.v * dt; B.v -= B.m.userData.h * 80 * dt; B.v *= Math.exp(-dt * 5);
      B.m.position.y = 0.1 + Math.max(0, B.m.userData.h) * 0.3 + B.e * 0.03;
    }
  };
  return it;
}
