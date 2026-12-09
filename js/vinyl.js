/* La platine accrochée au mur. On attrape le bras et on le pose sur le disque : la musique part.
   On attrape le disque : on le retient, on le fait tourner en avant ou en arrière (scratch) ;
   quand on lâche, le moteur le relance. Le son est lu par un petit AudioWorklet qui accepte une
   vitesse variable et négative. La boucle musicale est provisoire et fabriquée en code (gamme hijaz,
   derbouka, basse) en attendant un vrai morceau. */
import * as THREE from "three";
import { VINYLE } from "./data.js?v=41";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js?v=41";
import { ajouterLampe } from "./lights.js?v=41";
import { audio as contexteAudio, boucle, STYLES } from "./musique.js?v=41";

const CY = 2.15, Y_REBORD = 1.02, R_DISQUE = 0.48, Z_DISQUE = 0.135;
const PIVOT = new THREE.Vector2(0.56, 0.44), L_BRAS = 0.6;
const A_REPOS = -1.45, A_MIN = -2.3;
const OMEGA0 = (33.33 / 60) * Math.PI * 2;     // 33 tours : rad/s

/* ---------- le son ---------- */
const CODE_WORKLET = `
class Platine extends AudioWorkletProcessor {
  constructor(){ super(); this.buf = null; this.pos = 0; this.v = 0; this.cible = 0; this.k = 0.004;
    this.port.onmessage = (e) => { const d = e.data; if (d.buf) { this.buf = d.buf; this.pos = 0; } if ('vitesse' in d) { this.cible = d.vitesse; this.k = d.k || 0.004; } }; }
  process(_i, out){
    const L = out[0][0], R = out[0][1] || L, b = this.buf; if (!b) return true;
    const n = b.length;
    for (let i = 0; i < L.length; i++){
      this.v += (this.cible - this.v) * this.k;
      this.pos += this.v; if (this.pos >= n) this.pos -= n; if (this.pos < 0) this.pos += n;
      const p = this.pos | 0, f = this.pos - p, a = b[p], c = b[(p + 1) % n];
      let s = (a + (c - a) * f) * Math.min(1, Math.abs(this.v) * 1.5);
      if (Math.random() < 0.0004 * Math.abs(this.v)) s += (Math.random() - 0.5) * 0.25;   // craquements
      L[i] = s; R[i] = s;
    }
    return true;
  }
}
registerProcessor('platine', Platine);`;

let audio = null;
async function initAudio() {
  if (audio) return audio;
  const ctx = contexteAudio();
  audio = { ctx, pret: false, noeud: null, gain: ctx.createGain(), sons: {} };
  audio.gain.gain.value = 0; audio.gain.connect(ctx.destination);
  try {
    const url = URL.createObjectURL(new Blob([CODE_WORKLET], { type: "application/javascript" }));
    await ctx.audioWorklet.addModule(url);
    const noeud = new AudioWorkletNode(ctx, "platine", { outputChannelCount: [2] });
    noeud.connect(audio.gain);
    audio.noeud = noeud; audio.pret = true;
  } catch (e) { console.warn("platine : pas d'AudioWorklet", e); }
  return audio;
}
function mettreDisque(style) {
  if (!audio || !audio.pret) return;
  const buf = audio.sons[style] ||= boucle(audio.ctx.sampleRate, style);
  audio.noeud.port.postMessage({ buf });
}

/* ---------- pochettes ---------- */
// pochette : grands aplats, motif, titre en arabe et en latin (esprit affiche de souk)
function texturePochette(style, i) {
  const St = STYLES[style], S = 512, c = document.createElement("canvas"); c.width = c.height = S; const ctx = c.getContext("2d");
  ctx.fillStyle = St.fond; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = St.accent || St.encre; ctx.globalAlpha = 0.9;
  if (i % 3 === 0) for (let y = 0; y < S; y += 64) for (let x = (y / 64 % 2) * 32; x < S; x += 64) { ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); }
  else if (i % 3 === 1) for (let x = -S; x < S; x += 56) { ctx.beginPath(); ctx.moveTo(x, S); ctx.lineTo(x + S, 0); ctx.lineTo(x + S + 22, 0); ctx.lineTo(x + 22, S); ctx.fill(); }
  else for (let y = 0; y < S; y += 80) for (let x = 0; x < S; x += 80) { ctx.beginPath(); ctx.moveTo(x + 40, y + 4); ctx.lineTo(x + 76, y + 40); ctx.lineTo(x + 40, y + 76); ctx.lineTo(x + 4, y + 40); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = St.fond; ctx.fillRect(40, 150, S - 80, 230);
  ctx.fillStyle = St.encre; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = '400 120px "Rakkas"'; ctx.fillText(St.ar, S / 2, 235);
  ctx.font = '800 44px "Manrope"'; ctx.fillText(St.titre, S / 2, 338);
  ctx.font = '600 20px "Manrope"'; ctx.fillText("HAJJAJ SOUND SYSTEM", S / 2, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// les disques de goat : des phénakistiscopes. Affichés en tournant par crans de 1/N de tour (N = nombre
// d'images), ils font l'effet stroboscopique : les figures s'animent sur place (plus vite si on scratche,
// à l'envers si on recule). La platine est VIDE à l'arrivée : un disque n'y entre qu'une fois choisi.
const DISQUES = {
  gnawa: { src: "assets/objets/phenakistiscope.webp", n: 13 },
  dub: { src: "assets/objets/disque-4.webp", n: 8 },
  hiphop: { src: "assets/objets/disque-3.webp", n: 16 },
  chaabi: { src: "assets/objets/disque-2.webp", n: 16 },
  acid: { src: "assets/objets/disque-5.webp", n: 16 },
};
const cran = (st) => (Math.PI * 2) / (DISQUES[st] || DISQUES.gnawa).n;

export function creerVinyle(scene, loader) {
  const V = VINYLE;
  const g = groupeMur(scene, V.cote, V.z);
  const it = { type: "vinyle", ...V, groupe: g, survol: 0, k: 0, hauteurVue: 2.65, interactif: true, titre: "Sound system", sous: "Choisissez un disque" };
  const base = new THREE.Group(); base.position.set(0, CY, 0); g.add(base);

  const noyer = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.45, metalness: 0.05 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9c6c0, roughness: 0.3, metalness: 0.9 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.5, metalness: 0.4 });
  const socle = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.22, 0.08), noyer); socle.position.set(0.08, 0.02, 0.04); base.add(socle);
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 64), alu); plateau.rotation.x = Math.PI / 2; plateau.position.z = 0.1; base.add(plateau);
  const styles = Object.keys(STYLES);
  const tex = {};
  const texDisque = (st) => {
    if (!tex[st]) { const t = loader.load((DISQUES[st] || DISQUES.gnawa).src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex[st] = t; }
    return tex[st];
  };
  let styleCourant = null, CRAN = cran("gnawa");
  const disque = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 96), new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, transparent: true }));
  disque.position.z = Z_DISQUE; disque.visible = false; base.add(disque);
  const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 12), alu); axe.rotation.x = Math.PI / 2; axe.position.z = Z_DISQUE + 0.02; base.add(axe);
  // boutons et voyant
  for (const [x, y] of [[-0.55, -0.5], [-0.42, -0.5]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24), alu); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.09); base.add(b); }
  const voyant = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false })); voyant.position.set(-0.3, -0.5, 0.081); base.add(voyant);
  // pitch
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.02), noir); pitch.position.set(0.66, -0.3, 0.09); base.add(pitch);

  // le bras (pivote autour de z)
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 32), alu); pied.rotation.x = Math.PI / 2; pied.position.set(PIVOT.x, PIVOT.y, 0.11); base.add(pied);
  const bras = new THREE.Group(); bras.position.set(PIVOT.x, PIVOT.y, 0.17); base.add(bras);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, L_BRAS, 12), alu); tube.rotation.z = -Math.PI / 2; tube.position.x = L_BRAS / 2; bras.add(tube);
  const contre = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 20), noir); contre.rotation.z = Math.PI / 2; contre.position.x = -0.07; bras.add(contre);
  const tete = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.02), noir); tete.position.set(L_BRAS + 0.02, 0, -0.01); bras.add(tete);
  const doigt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.006, 0.006), alu); doigt.position.set(L_BRAS + 0.06, 0.02, 0); bras.add(doigt);
  bras.rotation.z = A_REPOS;
  // zone de prise du bras plus large que le tube (invisible)
  const prise = new THREE.Mesh(new THREE.BoxGeometry(L_BRAS + 0.15, 0.1, 0.06), new THREE.MeshBasicMaterial({ visible: false }));
  prise.position.x = L_BRAS / 2 + 0.03; bras.add(prise);

  prise.userData = { station: it, part: "bras" };
  disque.userData = { station: it, part: "disque" };
  socle.userData = { station: it, part: "socle" };
  // rebord avec les pochettes : on choisit son disque
  const LP = 0.31, GAP = 0.07, LARGR = styles.length * LP + (styles.length - 1) * GAP;
  const rebord = new THREE.Mesh(new THREE.BoxGeometry(LARGR + 0.16, 0.025, 0.1), noyer); rebord.position.set(0, Y_REBORD - 0.0125, 0.05); g.add(rebord);
  const levre = new THREE.Mesh(new THREE.BoxGeometry(LARGR + 0.16, 0.04, 0.012), noyer); levre.position.set(0, Y_REBORD + 0.01, 0.1); g.add(levre);
  const pochettes = styles.map((st, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(LP, LP, 0.008), [noir, noir, noir, noir, new THREE.MeshStandardMaterial({ map: texturePochette(st, i), roughness: 0.6 }), noir]);
    const x = -LARGR / 2 + LP / 2 + i * (LP + GAP);
    m.position.set(x, Y_REBORD + LP / 2, 0.055); m.rotation.x = -0.1;
    m.userData = { station: it, part: "pochette", style: st, x, y0: m.position.y };
    g.add(m); return m;
  });
  // le disque qui vole : légèrement émissif, pour qu'il ne passe jamais au noir en quittant la lumière
  const volant = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 64), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.22, transparent: true }));
  // l'ancien disque : il se soulève et s'efface au lieu de disparaître d'un coup
  const partant = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 64), new THREE.MeshStandardMaterial({ roughness: 0.75, transparent: true, depthWrite: false }));
  partant.visible = false; base.add(partant); let partT = 1;
  let precharge = false;
  volant.visible = false; g.add(volant);
  let vol = null;      // { style, t, depart }

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 1.75, 0); g.add(it.cible);
  it.cibles = [prise, disque, socle, ...pochettes];
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, CY + 2.4, 1.6), new THREE.Vector3(0, 1.7, 0), 0.75);
  texteMur(g, { date: "Face A", titre: "Sound system", technique: ["Choisissez un disque,", "posez le bras, scratchez", "Boucles provisoires, en attendant Acid Arab"], paragraphes: ["Hip-hop, funk, soul, reggae : la bande-son de son adolescence à Londres.", "Chez lui, une séance photo commence toujours par un disque : « C'est presque comme si je dansais avec l'appareil photo et avec le modèle. »"] }, LARGR + 0.1, 1.75)
    .forEach((m) => (it.textes ||= []).push(m));

  // état
  const rayon = (a) => Math.hypot(PIVOT.x + Math.cos(a) * (L_BRAS + 0.06), PIVOT.y + Math.sin(a) * (L_BRAS + 0.06));
  let angleBras = A_REPOS, cibleBras = A_REPOS, posee = false, prisBras = false;
  let demarrage = 99, rot = 0, omega = 0, prisDisque = false, angleMain = 0, omegaMain = 0, tPrec = 0, angleDisqueSaisi = 0;
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z_DISQUE), p = new THREE.Vector3();
  const local = (ray) => { base.updateMatrixWorld(); inv.copy(base.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); return rl.intersectPlane(plan, p); };

  it.saisir = (hit, ray) => {
    initAudio().then((a) => { if (a.ctx.state === "suspended") a.ctx.resume(); if (!a.charge && styleCourant) { a.charge = true; mettreDisque(styleCourant); } });
    const part = hit.object.userData.part;
    if (part === "pochette") { if (!vol) choisir(hit.object); return true; }
    if (vol) return true;
    if (part === "bras") { prisBras = true; posee = false; return true; }
    if (part === "disque" && disque.visible && local(ray)) {
      prisDisque = true; angleMain = Math.atan2(p.y, p.x); angleDisqueSaisi = rot - angleMain; omegaMain = 0; tPrec = performance.now(); return true;
    }
    return false;
  };
  it.glisser = (ray) => {
    if (!local(ray)) return;
    if (prisBras) { cibleBras = THREE.MathUtils.clamp(Math.atan2(p.y - PIVOT.y, p.x - PIVOT.x), A_MIN, A_REPOS); }
    if (prisDisque) {
      const now = performance.now(), dtm = Math.max(0.008, (now - tPrec) / 1000); tPrec = now;
      let a = Math.atan2(p.y, p.x), da = a - angleMain;
      if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      angleMain = a; omegaMain = omegaMain * 0.5 + (da / dtm) * 0.5;
    }
  };
  it.lacher = () => {
    if (prisBras) {
      prisBras = false;
      posee = disque.visible && rayon(cibleBras) < R_DISQUE - 0.01;
      if (!posee) cibleBras = A_REPOS;
      else while (rayon(cibleBras) < 0.2) cibleBras += 0.01;     // pas sur l'étiquette : on recule sur le premier sillon libre
    }
    prisDisque = false;
  };

  // un disque choisi sort de sa pochette, s'envole et se pose sur la platine ; le bras se pose tout seul
  const depart = new THREE.Vector3(), arrivee = new THREE.Vector3(0, CY, Z_DISQUE + 0.01);
  function choisir(poch) {
    const st = poch.userData.style;
    vol = { style: st, t: 0 };
    depart.set(poch.userData.x, poch.userData.y0 + 0.05, 0.08);
    volant.material.map = volant.material.emissiveMap = texDisque(st); volant.material.needsUpdate = true;
    vol.cran = cran(st);
    if (disque.visible) {             // l'ancien disque se soulève et s'efface pendant que le nouveau arrive
      partant.material.map = disque.material.map; partant.material.needsUpdate = true;
      partant.rotation.z = disque.rotation.z; partant.position.copy(disque.position); partant.visible = true; partT = 0;
    }
    disque.visible = false;
    posee = false; cibleBras = A_REPOS;
    pochettes.forEach((m) => (m.userData.choisie = m === poch));
  }
  function atterrir() {
    styleCourant = vol.style; vol = null; volant.visible = false;
    disque.material.map = texDisque(styleCourant); disque.material.needsUpdate = true; disque.visible = true;
    CRAN = cran(styleCourant);
    rot = 0; omega = 0; demarrage = 0;       // posé à l'arrêt, puis le moteur le lance doucement
    if (audio) audio.charge = true;
    mettreDisque(styleCourant);
    cibleBras = A_REPOS; while (rayon(cibleBras) > R_DISQUE - 0.05) cibleBras -= 0.01;
    posee = true;
  }

  it.maj = (dt, t, camZ) => {
    ecrireTextes(it, dt);
    for (const m of pochettes) {
      const viseY = m.userData.y0 + (m.userData.choisie ? 0.04 : 0);
      m.position.y += (viseY - m.position.y) * (1 - Math.exp(-dt * 8));
    }
    if (vol) {
      // un seul mouvement continu (pas de cassure) : il sort de la pochette, monte en arc vers nous en se
      // redressant, puis se couche doucement sur le plateau
      vol.t = Math.min(1, vol.t + dt / 1.9);
      const u = vol.t, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // easeInOutCubic
      const sortie = THREE.MathUtils.smoothstep(u, 0, 0.3);
      volant.visible = true;
      volant.position.lerpVectors(depart, arrivee, e);
      volant.position.y += sortie * 0.3 * (1 - e) + Math.sin(e * Math.PI) * 0.12;
      volant.position.z += Math.sin(e * Math.PI) * 0.45;
      volant.rotation.x = Math.sin(e * Math.PI) * 0.35;      // il se présente, puis se remet à plat
      const k = THREE.MathUtils.lerp(0.32, 1, e); volant.scale.set(k, k, 1);
      volant.material.opacity = THREE.MathUtils.smoothstep(u, 0, 0.08);
      volant.material.emissiveIntensity = 0.22 * (1 - THREE.MathUtils.smoothstep(u, 0.8, 1));
      volant.rotation.z = 0;                 // immobile pendant le vol : il ne tourne qu'une fois posé
      if (vol.t >= 1) atterrir();
    }
    if (partT < 1) {
      partT = Math.min(1, partT + dt / 0.7);
      partant.position.z = Z_DISQUE + partT * 0.12; partant.material.opacity = 1 - partT;
      partant.rotation.z += dt * 0.6; partant.visible = partT < 1;
    }
    it.lampe.bonus = it.survol;
    const pres = Math.abs(camZ - V.z) < 30;
    if (pres && !precharge) { precharge = true; Object.keys(DISQUES).forEach(texDisque); }   // pas de disque noir le temps qu'il charge
    if (!pres && !audio) return;
    // bras
    angleBras += (cibleBras - angleBras) * (1 - Math.exp(-dt * (prisBras ? 25 : 5)));
    bras.rotation.z = angleBras;
    bras.position.z = 0.17 - (posee && Math.abs(angleBras - cibleBras) < 0.02 ? 0.025 : 0);
    // disque
    if (prisDisque) {
      // le disque suit la main ; si la main ne bouge plus, il s'arrête
      if (performance.now() - tPrec > 60) omegaMain *= Math.exp(-dt * 20);
      rot = angleMain + angleDisqueSaisi; omega = omegaMain;
    } else {
      demarrage += dt;
      const vise = disque.visible ? -OMEGA0 : 0;
      // juste posé : il démarre lentement et accélère petit à petit (≈ 4 s) ; sinon le moteur relance vite
      const kM = demarrage < 4.5 ? 0.25 + demarrage * 0.18 : 3.5;
      omega += (vise - omega) * (1 - Math.exp(-dt * kM));
      rot += omega * dt;
    }
    disque.rotation.z = Math.round(rot / CRAN) * CRAN;      // stroboscope (crans propres au disque posé)
    // le son
    if (audio && audio.pret) {
      const vit = -omega / OMEGA0;
      audio.noeud.port.postMessage({ vitesse: vit, k: prisDisque ? 0.02 : 0.004 });
      const loin = THREE.MathUtils.clamp(1 - (Math.abs(camZ - V.z) - 5) / 18, 0, 1);
      const vise = posee && Math.abs(angleBras - cibleBras) < 0.05 ? 0.9 * loin : 0;
      audio.gain.gain.setTargetAtTime(vise, audio.ctx.currentTime, 0.05);
    }
  };
  it.joue = () => posee;
  it.debug = () => ({ angleBras, cibleBras, r: rayon(cibleBras), rot, omega, styleCourant, vol: !!vol });
  return it;
}
