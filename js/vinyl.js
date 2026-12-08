/* La platine accrochée au mur. On attrape le bras et on le pose sur le disque : la musique part.
   On attrape le disque : on le retient, on le fait tourner en avant ou en arrière (scratch) ;
   quand on lâche, le moteur le relance. Le son est lu par un petit AudioWorklet qui accepte une
   vitesse variable et négative. La boucle musicale est provisoire et fabriquée en code (gamme hijaz,
   derbouka, basse) en attendant un vrai morceau. */
import * as THREE from "three";
import { VINYLE } from "./data.js";
import { groupeMur, texteMur } from "./paintings.js";
import { ajouterLampe } from "./lights.js";

const CY = 2.0, R_DISQUE = 0.48, Z_DISQUE = 0.135;
const PIVOT = new THREE.Vector2(0.56, 0.44), L_BRAS = 0.6;
const A_REPOS = -1.45, A_MIN = -2.3;
const OMEGA0 = (33.33 / 60) * Math.PI * 2;     // 33 tours : rad/s

/* ---------- le son ---------- */
const CODE_WORKLET = `
class Platine extends AudioWorkletProcessor {
  constructor(){ super(); this.buf = null; this.pos = 0; this.v = 0; this.cible = 0; this.k = 0.004;
    this.port.onmessage = (e) => { const d = e.data; if (d.buf) this.buf = d.buf; if ('vitesse' in d) { this.cible = d.vitesse; this.k = d.k || 0.004; } }; }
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

// boucle de 4 mesures à 100 BPM, gamme hijaz sur ré
function fabriquerBoucle(sr) {
  const bpm = 100, temps = 60 / bpm, mesures = 4, n = Math.round(sr * temps * 4 * mesures);
  const b = new Float32Array(n);
  const add = (t0, f) => { const i0 = Math.round(t0 * sr); for (let i = 0; i0 + i < n; i++) { const v = f(i / sr); if (v === null) break; b[i0 + i] += v; } };
  let graine = 1; const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const D = 50;
  for (let m = 0; m < mesures; m++) {
    const T = m * 4 * temps;
    // grosse caisse : 1, « et » du 2, 3
    for (const p of [0, 1.5, 2]) add(T + p * temps, (t) => t > 0.45 ? null : Math.sin(2 * Math.PI * (45 * t + 90 * (1 - Math.exp(-t * 28)) / 28)) * Math.exp(-t * 7) * 0.9);
    // clap sur 2 et 4
    for (const p of [1, 3]) add(T + p * temps, (t) => t > 0.25 ? null : alea() * Math.exp(-t * 22) * 0.35 + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30) * 0.2);
    // derbouka : doum . tek tek doum . tek .
    const derb = [[0, "d"], [0.75, "t"], [1, "t"], [1.5, "d"], [2.5, "t"], [3, "t"], [3.25, "k"], [3.5, "t"]];
    for (const [p, k] of derb) add(T + p * temps, (t) => {
      if (t > 0.3) return null;
      if (k === "d") return Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 14) * 0.35;
      return (Math.sin(2 * Math.PI * (k === "k" ? 620 : 480) * t) * 0.4 + alea() * 0.5) * Math.exp(-t * 45) * 0.32;
    });
    // charleston en croches
    for (let h = 0; h < 8; h++) { let prev = 0; add(T + h * temps / 2 + (h % 2 ? 0.02 : 0), (t) => { if (t > 0.08) return null; const x = alea(); const hp = x - prev; prev = x; return hp * Math.exp(-t * 60) * (h % 2 ? 0.08 : 0.12); }); }
    // basse
    const basse = [[0, 0, 1.5], [1.5, 0, 0.5], [2, 1, 1], [3, 4, 0.5], [3.5, 1, 0.5]];
    for (const [p, deg, dur] of basse) { const f = hz(D - 12 + deg); let y = 0; add(T + p * temps, (t) => { if (t > dur * temps) return null; const s = ((t * f) % 1) * 2 - 1; y += (s - y) * 0.06; return y * 0.5 * Math.min(1, t * 200) * Math.min(1, (dur * temps - t) * 30); }); }
  }
  // mélodie au « oud » (Karplus-Strong), sur les mesures 2 et 4
  const melodie = [[4, 7], [4.5, 8], [5, 7], [5.5, 5], [6, 4], [6.75, 5], [7, 4], [7.5, 1], [12, 4], [12.5, 5], [13, 7], [13.5, 8], [14, 10], [14.5, 8], [15, 7], [15.5, 4]];
  for (const [p, deg] of melodie) {
    const f = hz(D + 12 + deg), P = Math.round(sr / f);
    const ligne = new Float32Array(P); for (let i = 0; i < P; i++) ligne[i] = alea() * 0.5;
    let k = 0; add(p * temps, (t) => { if (t > 1.2) return null; const i = k % P, j = (k + 1) % P; const v = ligne[i]; ligne[i] = (ligne[i] + ligne[j]) * 0.4985; k++; return v * 0.55; });
  }
  // normalisation + saturation douce
  let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(b[i]));
  for (let i = 0; i < n; i++) b[i] = Math.tanh((b[i] / max) * 1.4) * 0.8;
  return b;
}

let audio = null;
async function initAudio() {
  if (audio) return audio;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  audio = { ctx, pret: false, noeud: null, gain: ctx.createGain() };
  audio.gain.gain.value = 0; audio.gain.connect(ctx.destination);
  try {
    const url = URL.createObjectURL(new Blob([CODE_WORKLET], { type: "application/javascript" }));
    await ctx.audioWorklet.addModule(url);
    const noeud = new AudioWorkletNode(ctx, "platine", { outputChannelCount: [2] });
    noeud.port.postMessage({ buf: fabriquerBoucle(ctx.sampleRate) });
    noeud.connect(audio.gain);
    audio.noeud = noeud; audio.pret = true;
  } catch (e) { console.warn("platine : pas d'AudioWorklet", e); }
  return audio;
}

/* ---------- le disque ---------- */
function textureDisque() {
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
  ctx.fillStyle = "#c81d25"; ctx.beginPath(); ctx.arc(0, 0, RL, 0, 7); ctx.fill();
  ctx.strokeStyle = "#f4f2ee"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, RL - 10, 0, 7); ctx.stroke();
  ctx.fillStyle = "#f4f2ee"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = '400 54px "Rakkas"'; ctx.fillText("النجوم ديالي", 0, -48);
  ctx.font = '700 22px "Manrope"'; ctx.fillText("HASSAN HAJJAJ", 0, 40);
  ctx.font = '400 18px "Manrope"'; ctx.fillText("MY ROCK STARS · 33⅓", 0, 70);
  ctx.fillStyle = "#ffd400"; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * (RL - 26), Math.sin(a) * (RL - 26), 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
  const it = { type: "vinyle", ...V, groupe: g, survol: 0, k: 0, hauteurVue: 2.5, interactif: true, titre: "Platine" };
  const base = new THREE.Group(); base.position.set(0, CY, 0); g.add(base);

  const noyer = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.45, metalness: 0.05 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9c6c0, roughness: 0.3, metalness: 0.9 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.5, metalness: 0.4 });
  const socle = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.22, 0.08), noyer); socle.position.set(0.08, 0.02, 0.04); base.add(socle);
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 64), alu); plateau.rotation.x = Math.PI / 2; plateau.position.z = 0.1; base.add(plateau);
  const disque = new THREE.Mesh(new THREE.CircleGeometry(R_DISQUE, 96), new THREE.MeshStandardMaterial({ map: textureDisque(), roughness: 0.32, metalness: 0.2 }));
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
  it.cible = base; it.cibles = [prise, disque, socle];
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, CY + 2.4, 1.6), new THREE.Vector3(0, CY - 0.1, 0), 0.7);
  texteMur(g, { date: "Face A", titre: "Sound system", technique: ["Posez le bras sur le disque", "Attrapez le disque pour scratcher", "Boucle provisoire, en attendant Acid Arab"], paragraphes: ["Texte provisoire. À Londres, Hajjaj grandit entre les sound systems, le reggae, le hip-hop naissant. Chez lui, une séance photo commence toujours par un morceau."] }, 1.45, CY)
    .forEach((m) => (it.textes ||= []).push(m));

  // état
  const rayon = (a) => Math.hypot(PIVOT.x + Math.cos(a) * (L_BRAS + 0.06), PIVOT.y + Math.sin(a) * (L_BRAS + 0.06));
  let angleBras = A_REPOS, cibleBras = A_REPOS, posee = false, prisBras = false;
  let rot = 0, omega = -OMEGA0, prisDisque = false, angleMain = 0, omegaMain = 0, tPrec = 0, angleDisqueSaisi = 0;
  const inv = new THREE.Matrix4(), rl = new THREE.Ray(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z_DISQUE), p = new THREE.Vector3();
  const local = (ray) => { base.updateMatrixWorld(); inv.copy(base.matrixWorld).invert(); rl.copy(ray).applyMatrix4(inv); return rl.intersectPlane(plan, p); };

  it.saisir = (hit, ray) => {
    initAudio().then((a) => a.ctx.state === "suspended" && a.ctx.resume());
    const part = hit.object.userData.part;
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

  it.maj = (dt, t, camZ) => {
    if (it.textes) for (const m of it.textes) m.material.opacity = THREE.MathUtils.smoothstep(it.k, 0.35, 1) * 0.95;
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
  it.debug = () => ({ angleBras, cibleBras, r: rayon(cibleBras), rot, omega });
  return it;
}
