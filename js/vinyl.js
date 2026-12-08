/* La platine accrochée au mur. On attrape le bras et on le pose sur le disque : la musique part.
   On attrape le disque : on le retient, on le fait tourner en avant ou en arrière (scratch) ;
   quand on lâche, le moteur le relance. Le son est lu par un petit AudioWorklet qui accepte une
   vitesse variable et négative. La boucle musicale est provisoire et fabriquée en code (gamme hijaz,
   derbouka, basse) en attendant un vrai morceau. */
import * as THREE from "three";
import { VINYLE } from "./data.js";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js";
import { ajouterLampe } from "./lights.js";
import { audio as contexteAudio, boucle, STYLES } from "./musique.js";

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

/* ---------- le disque ---------- */
function textureDisque(style) {
  const St = STYLES[style];
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const ctx = c.getContext("2d");
  ctx.translate(S / 2, S / 2);
  ctx.fillStyle = "#0b0b0d"; ctx.beginPath(); ctx.arc(0, 0, S / 2, 0, 7); ctx.fill();
  for (let r = S * 0.17; r < S * 0.49; r += 1.6) {
    const plage = Math.sin(r * 0.05) > 0.96;          // espaces entre les plages
    ctx.strokeStyle = plage ? "rgba(40,40,44,1)" : `rgba(${22 + Math.random() * 14},${22 + Math.random() * 14},${26 + Math.random() * 14},1)`;
    ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  }
  // étiquette rouge
  const RL = S * 0.165;
  ctx.fillStyle = St.fond; ctx.beginPath(); ctx.arc(0, 0, RL, 0, 7); ctx.fill();
  ctx.strokeStyle = St.encre; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, RL - 10, 0, 7); ctx.stroke();
  ctx.fillStyle = St.encre; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = '400 60px "Rakkas"'; ctx.fillText(St.ar, 0, -48);
  ctx.font = '700 24px "Manrope"'; ctx.fillText(St.titre, 0, 40);
  ctx.font = '400 17px "Manrope"'; ctx.fillText("HAJJAJ SOUND SYSTEM · 33⅓", 0, 70);
  ctx.fillStyle = St.accent || St.encre; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * (RL - 26), Math.sin(a) * (RL - 26), 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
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

// reflet fixe (ne tourne pas avec le disque) : deux secteurs clairs
function textureReflet() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const ctx = c.getContext("2d");
  const g = ctx.createConicGradient(0.6, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.06, "rgba(255,240,220,0.22)"); g.addColorStop(0.12, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(0.56, "rgba(255,240,220,0.18)"); g.addColorStop(0.62, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, 7); ctx.arc(S / 2, S / 2, S * 0.17, 0, 7, true); ctx.fill();
  return new THREE.CanvasTexture(c);
}

export function creerVinyle(scene) {
  const V = VINYLE;
  const g = groupeMur(scene, V.cote, V.z);
  const it = { type: "vinyle", ...V, groupe: g, survol: 0, k: 0, hauteurVue: 2.65, interactif: true, titre: "Platine" };
  const base = new THREE.Group(); base.position.set(0, CY, 0); g.add(base);

  const noyer = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.45, metalness: 0.05 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9c6c0, roughness: 0.3, metalness: 0.9 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.5, metalness: 0.4 });
  const socle = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.22, 0.08), noyer); socle.position.set(0.08, 0.02, 0.04); base.add(socle);
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 64), alu); plateau.rotation.x = Math.PI / 2; plateau.position.z = 0.1; base.add(plateau);
  const styles = Object.keys(STYLES);
  const texDisques = Object.fromEntries(styles.map((st) => [st, textureDisque(st)]));
  let styleCourant = "gnawa";
  const disque = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 96), new THREE.MeshStandardMaterial({ map: texDisques[styleCourant], roughness: 0.32, metalness: 0.2 }));
  disque.position.z = Z_DISQUE; base.add(disque);
  const reflet = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 64), new THREE.MeshBasicMaterial({ map: textureReflet(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  reflet.position.z = Z_DISQUE + 0.002; base.add(reflet);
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
  const volant = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 64), new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.2, side: THREE.DoubleSide }));
  volant.visible = false; g.add(volant);
  let vol = null;      // { style, t, depart }

  it.cible = new THREE.Object3D(); it.cible.position.set(0, 1.75, 0); g.add(it.cible);
  it.cibles = [prise, disque, socle, ...pochettes];
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, CY + 2.4, 1.6), new THREE.Vector3(0, 1.7, 0), 0.75);
  texteMur(g, { date: "Face A", titre: "Sound system", technique: ["Choisissez un disque,", "posez le bras, scratchez", "Boucles provisoires, en attendant Acid Arab"], paragraphes: ["Texte provisoire. À Londres, Hajjaj grandit entre les sound systems, le reggae, le hip-hop naissant. Chez lui, une séance photo commence toujours par un morceau."] }, LARGR + 0.1, 1.75)
    .forEach((m) => (it.textes ||= []).push(m));

  // état
  const rayon = (a) => Math.hypot(PIVOT.x + Math.cos(a) * (L_BRAS + 0.06), PIVOT.y + Math.sin(a) * (L_BRAS + 0.06));
  let angleBras = A_REPOS, cibleBras = A_REPOS, posee = false, prisBras = false;
  let rot = 0, omega = -OMEGA0, prisDisque = false, angleMain = 0, omegaMain = 0, tPrec = 0, angleDisqueSaisi = 0;
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z_DISQUE), p = new THREE.Vector3();
  const local = (ray) => { base.updateMatrixWorld(); inv.copy(base.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); return rl.intersectPlane(plan, p); };

  it.saisir = (hit, ray) => {
    initAudio().then((a) => { if (a.ctx.state === "suspended") a.ctx.resume(); if (!a.charge) { a.charge = true; mettreDisque(styleCourant); } });
    const part = hit.object.userData.part;
    if (part === "pochette") { if (!vol) choisir(hit.object); return true; }
    if (vol) return true;
    if (part === "bras") { prisBras = true; posee = false; return true; }
    if (part === "disque" && local(ray)) {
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
      posee = rayon(cibleBras) < R_DISQUE - 0.01;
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
    volant.material.map = texDisques[st]; volant.material.needsUpdate = true;
    posee = false; cibleBras = A_REPOS;
    pochettes.forEach((m) => (m.userData.choisie = m === poch));
  }
  function atterrir() {
    styleCourant = vol.style; vol = null; volant.visible = false;
    disque.material.map = texDisques[styleCourant]; disque.material.needsUpdate = true;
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
      vol.t = Math.min(1, vol.t + dt / 1.5);
      const a = THREE.MathUtils.smoothstep(vol.t, 0, 0.25), b = THREE.MathUtils.smoothstep(vol.t, 0.2, 1);
      volant.visible = true;
      // sortie de la pochette (vers le haut), puis vol en arc jusqu'au plateau en grandissant
      const sortie = depart.clone(); sortie.y += a * 0.32;
      volant.position.copy(sortie).lerp(arrivee, b); volant.position.z += Math.sin(b * Math.PI) * 0.6;
      const e = THREE.MathUtils.lerp(0.3, 1, b); volant.scale.set(e, e, 1);
      volant.rotation.z = -t * 6;
      if (vol.t >= 1) atterrir();
    }
    it.lampe.bonus = it.survol;
    const pres = Math.abs(camZ - V.z) < 30;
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
      omega += (-OMEGA0 - omega) * (1 - Math.exp(-dt * 3.5));      // le moteur relance
      rot += omega * dt;
    }
    disque.rotation.z = rot;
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
