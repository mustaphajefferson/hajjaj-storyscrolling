/* Le son de la ruelle, tout fabriqué en code (aucun fichier) : l'ambiance de la médina la nuit (rumeur
   de la ville, voix qui parlent au loin, rires, un appel, une mobylette qui passe, une sonnette de vélo,
   un chien, les grillons, l'eau du bassin) et un son pour chaque geste : les pas quand on avance ou
   qu'on recule, le souffle de la caméra qui s'approche, les survols, les clics, la plume qui écrit
   sur le mur, les titres qui brûlent, les étiquettes qui sortent, le compteur de dates, les portes.
   Tout passe par un bus commun (compresseur + réverbération de ruelle). Le bouton son coupe tout. */
import { audio, estMuet } from "./musique.js?v=40";

let A = null, bus = null, rev = null, amb = null, ambFiltre = null;
const hasard = (a, b) => a + Math.random() * (b - a);
const choix = (t) => t[Math.floor(Math.random() * t.length)];

function init() {
  if (A) return A;
  A = audio();
  const comp = A.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(A.destination);
  bus = A.createGain(); bus.gain.value = 0.9; bus.connect(comp);
  // réverbération : une ruelle étroite (murs proches, queue courte et claire)
  rev = A.createConvolver();
  const n = Math.round(A.sampleRate * 1.6), ir = A.createBuffer(2, n, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < 400 ? i / 400 : 1); }
  rev.buffer = ir;
  const rg = A.createGain(); rg.gain.value = 0.55; rev.connect(rg).connect(bus);
  return A;
}
// sortie d'un son : panoramique + part de réverbération
function sortie(noeud, { pan = 0, wet = 0.25, dest = null } = {}) {
  const p = A.createStereoPanner(); p.pan.value = pan;
  noeud.connect(p); p.connect(dest || bus);
  if (wet) { const w = A.createGain(); w.gain.value = wet; p.connect(w).connect(rev); }
  return p;
}
let bruitBuf = null;
function bruit() {
  if (!bruitBuf) { const n = A.sampleRate * 2; bruitBuf = A.createBuffer(1, n, A.sampleRate); const d = bruitBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = A.createBufferSource(); s.buffer = bruitBuf; s.loop = true; s.loopStart = Math.random(); return s;
}
let brunBuf = null;
function brun() {
  if (!brunBuf) { const n = A.sampleRate * 4; brunBuf = A.createBuffer(1, n, A.sampleRate); const d = brunBuf.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } }
  const s = A.createBufferSource(); s.buffer = brunBuf; s.loop = true; return s;
}
const pret = () => !estMuet() && init() && A.state === "running";
// une enveloppe courte sur du bruit filtré
function rafale(duree, { freq = 1000, q = 1, type = "bandpass", gain = 0.2, pan = 0, wet = 0.2, attaque = 0.004, quand = 0, freq2 = 0 } = {}) {
  const t0 = A.currentTime + quand, s = bruit();
  const f = A.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t0 + duree);
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  s.connect(f).connect(g); sortie(g, { pan, wet }); s.start(t0); s.stop(t0 + duree + 0.05);
}
function ton(freq, duree, { type = "sine", gain = 0.1, pan = 0, wet = 0.2, attaque = 0.003, quand = 0, freq2 = 0, filtre = 0 } = {}) {
  const t0 = A.currentTime + quand, o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t0 + duree);
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  let n = o; if (filtre) { const f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtre; o.connect(f); n = f; }
  n.connect(g); sortie(g, { pan, wet }); o.start(t0); o.stop(t0 + duree + 0.05);
}

/* ================= gestes ================= */
let dernierSurvol = 0;
export function survol(sorte = "bouton") {
  if (!pret()) return; const t = A.currentTime; if (t - dernierSurvol < 0.06) return; dernierSurvol = t;
  if (sorte === "objet") { ton(520, 0.12, { gain: 0.06, filtre: 1800, wet: 0.3 }); ton(780, 0.09, { gain: 0.03, quand: 0.012 }); }     // « tok » de bois
  else if (sorte === "titre") rafale(0.25, { freq: 3500, q: 0.6, gain: 0.025, wet: 0.4, attaque: 0.06 });                            // un souffle de braise
  else ton(1600, 0.05, { type: "triangle", gain: 0.035, wet: 0.1 });                                                                // petit tic
}
export function clic() { if (!pret()) return; ton(220, 0.08, { gain: 0.1, filtre: 900, wet: 0.15 }); rafale(0.03, { freq: 3000, gain: 0.08, wet: 0.1 }); }
// la caméra s'approche d'une œuvre (souffle qui monte) ou recule (qui descend)
export function approche() { if (!pret()) return; rafale(1.7, { freq: 280, freq2: 1900, q: 1.4, gain: 0.07, attaque: 0.7, wet: 0.35 }); ton(110, 1.4, { gain: 0.04, attaque: 0.6, freq2: 165, wet: 0.3 }); }
export function recul() { if (!pret()) return; rafale(1.4, { freq: 1700, freq2: 260, q: 1.4, gain: 0.06, attaque: 0.35, wet: 0.35 }); }
// pas sur les pavés : un talon, une semelle qui frotte ; en reculant, plus léger et traînant
let pied = 1;
export function pas(arriere = false, vite = 0) {
  if (!pret()) return; pied = -pied;
  const g = arriere ? 0.05 : 0.08, pan = pied * 0.12;
  rafale(0.05, { freq: hasard(900, 1300), q: 1.2, gain: g * (1 + vite * 0.3), pan, wet: 0.35 });
  ton(hasard(80, 100), 0.07, { gain: g * 0.9, filtre: 300, pan, wet: 0.3 });
  rafale(arriere ? 0.22 : 0.12, { freq: 2600, type: "highpass", gain: g * 0.25, pan, quand: 0.03, attaque: 0.02, wet: 0.2 });
}
// étiquettes et points qui apparaissent
export function pop() { if (!pret()) return; ton(880, 0.09, { gain: 0.03, freq2: 1320, wet: 0.25 }); }
// le compteur de dates qui roule : 4 chiffres, 4 crans
export function compteur() { if (!pret()) return; for (let j = 0; j < 4; j++) { rafale(0.025, { freq: 4200, q: 4, gain: 0.05, quand: j * 0.12 + 0.05, wet: 0.1 }); ton(1900, 0.03, { gain: 0.02, quand: j * 0.12 + 0.05 }); } }
// les grandes portes du fond qui s'ouvrent : un grincement de gonds et une bouffée de chaleur
export function portes() {
  if (!pret()) return; const t0 = A.currentTime;
  const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(70, t0);
  for (let k = 0; k < 30; k++) o.frequency.setValueAtTime(hasard(55, 110) + k * 1.5, t0 + k * 0.08);
  const f = A.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 6;
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);
  o.connect(f).connect(g); sortie(g, { wet: 0.5 }); o.start(t0); o.stop(t0 + 2.7);
  ton(65, 4, { gain: 0.06, attaque: 1.5, freq2: 98, wet: 0.5 }); rafale(4, { freq: 500, freq2: 2500, q: 0.5, gain: 0.04, attaque: 2, wet: 0.6 });
}
// lever la tête vers le ciel : un scintillement
export function scintille() { if (!pret()) return; [2093, 2637, 3136, 3951].forEach((f, i) => ton(f, 1.6, { gain: 0.018, quand: i * 0.09, wet: 0.7, attaque: 0.02 })); }
// la tôle du rideau qui vibre sous la main
let dernierTole = 0;
export function tole(fort = 0.5) {
  if (!pret()) return; const t = A.currentTime; if (t - dernierTole < 0.25) return; dernierTole = t;
  for (let k = 0; k < 5; k++) rafale(0.04, { freq: hasard(1800, 3200), q: 3, gain: 0.03 * fort, quand: k * hasard(0.03, 0.06), wet: 0.3 });
}

/* ---- sons continus pilotés à chaque image : la plume qui écrit, les titres qui brûlent ---- */
let plumeG = null, feuG = null, plumeT = 0, feuN = 0, feuCrepite = 0;
function continus() {
  if (plumeG) return;
  // plume / craie sur le mur : bruit aigu haché au rythme des lettres
  const s = bruit(), f = A.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 4200; f.Q.value = 1.2;
  const lfo = A.createOscillator(); lfo.frequency.value = 9; const lg = A.createGain(); lg.gain.value = 0.5;
  plumeG = A.createGain(); plumeG.gain.value = 0; const hache = A.createGain(); hache.gain.value = 0.5;
  lfo.connect(lg).connect(hache.gain); s.connect(f).connect(hache).connect(plumeG); sortie(plumeG, { wet: 0.2 }); s.start(); lfo.start();
  // braises : un souffle sourd (les crépitements sont ajoutés un par un)
  const s2 = brun(), f2 = A.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = 500;
  feuG = A.createGain(); feuG.gain.value = 0; s2.connect(f2).connect(feuG); sortie(feuG, { wet: 0.3 }); s2.start();
}
export function plume() { plumeT = 0.12; }
export function feu(niveau) { feuN = Math.max(feuN, niveau); }
function majContinus(dt) {
  continus();
  plumeT = Math.max(0, plumeT - dt);
  plumeG.gain.setTargetAtTime(plumeT > 0 ? 0.05 : 0, A.currentTime, 0.05);
  const n = Math.min(1, feuN); feuN = 0;
  feuG.gain.setTargetAtTime(n * 0.12, A.currentTime, 0.2);
  feuCrepite -= dt * (4 + n * 30);
  if (n > 0.02 && feuCrepite <= 0) { feuCrepite = Math.random(); rafale(0.012, { freq: hasard(2000, 6000), q: 2, gain: 0.03 + n * 0.07, pan: hasard(-0.4, 0.4), wet: 0.2 }); }
}

/* ================= l'ambiance de rue ================= */
// des voix au loin : une source voisée (dents de scie) + souffle, à travers deux formants qui changent
// à chaque syllabe ; des phrases, des silences, des rires. On ne comprend pas ce qui se dit.
const VOYELLES = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [570, 840], [440, 1020], [660, 1700]];
function voix(dest, { f0, pan, gain }) {
  const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.value = f0;
  const vib = A.createOscillator(); vib.frequency.value = 5.5; const vg = A.createGain(); vg.gain.value = f0 * 0.012; vib.connect(vg).connect(o.frequency);
  const souff = bruit(); const sg = A.createGain(); sg.gain.value = 0.25;
  const F1 = A.createBiquadFilter(); F1.type = "bandpass"; F1.Q.value = 7; const F2 = A.createBiquadFilter(); F2.type = "bandpass"; F2.Q.value = 9;
  const env = A.createGain(); env.gain.value = 0;
  const m = A.createGain(); m.gain.value = 1; o.connect(m); souff.connect(sg).connect(m);
  m.connect(F1).connect(env); m.connect(F2).connect(env);
  const g = A.createGain(); g.gain.value = gain; env.connect(g);
  const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest);
  o.start(); vib.start(); souff.start();
  let libre = A.currentTime + hasard(0.5, 6);
  return {
    // prépare les syllabes jusqu'à « horizon »
    planifier(horizon) {
      while (libre < horizon) {
        const rire = Math.random() < 0.07, nb = rire ? Math.round(hasard(4, 8)) : Math.round(hasard(2, 11));
        let t = libre; const base = f0 * hasard(0.9, 1.15);
        for (let k = 0; k < nb; k++) {
          const d = rire ? hasard(0.11, 0.16) : hasard(0.12, 0.3), [a, b] = rire ? [700, 1200] : choix(VOYELLES);
          const hf = rire ? base * hasard(1.3, 1.6) : base * (1 + 0.15 * Math.sin(k * 1.7)) * (k === nb - 1 ? 0.85 : 1);
          o.frequency.setTargetAtTime(hf, t, 0.03);
          F1.frequency.setTargetAtTime(a, t, 0.025); F2.frequency.setTargetAtTime(b, t, 0.025);
          const v = rire ? 0.9 : hasard(0.5, 1);
          env.gain.setTargetAtTime(v, t, 0.02); env.gain.setTargetAtTime(rire ? 0 : v * 0.25, t + d * 0.7, 0.03);
          t += d;
        }
        env.gain.setTargetAtTime(0, t, 0.05);
        libre = t + (Math.random() < 0.3 ? hasard(0.25, 0.7) : hasard(1.2, 5));
      }
    },
  };
}
// les événements de la rue, de temps en temps
function mobylette() {
  const t0 = A.currentTime, D = hasard(5, 7), sens = Math.random() < 0.5 ? -1 : 1;
  const o = A.createOscillator(); o.type = "sawtooth"; const o2 = A.createOscillator(); o2.type = "square";
  const f0 = hasard(95, 125); o.frequency.setValueAtTime(f0 * 1.06, t0); o.frequency.linearRampToValueAtTime(f0 * 0.94, t0 + D); o2.frequency.value = f0 / 2;
  const tremo = A.createOscillator(); tremo.frequency.value = 24; const tg = A.createGain(); tg.gain.value = 0.3;
  const f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.035, t0 + D * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
  const m = A.createGain(); tremo.connect(tg).connect(m.gain); o.connect(m); o2.connect(m); m.connect(f).connect(g);
  const p = A.createStereoPanner(); p.pan.setValueAtTime(-0.9 * sens, t0); p.pan.linearRampToValueAtTime(0.9 * sens, t0 + D);
  g.connect(p).connect(amb); const w = A.createGain(); w.gain.value = 0.4; p.connect(w).connect(rev);
  for (const x of [o, o2, tremo]) { x.start(t0); x.stop(t0 + D + 0.1); }
}
function sonnette() { const pan = hasard(-0.7, 0.7); for (const q of [0, 0.16]) { ton(2650, 0.9, { gain: 0.02, pan, quand: q, wet: 0.5 }); ton(3420, 0.6, { gain: 0.012, pan, quand: q, wet: 0.5 }); } }
function chien() { const pan = hasard(-0.9, 0.9); for (const q of [0, hasard(0.25, 0.4)]) { ton(hasard(380, 460), 0.16, { type: "sawtooth", gain: 0.012, filtre: 1100, pan, quand: q, wet: 0.7, freq2: 300 }); } }
function appel() {
  // quelqu'un qui appelle au loin (une voyelle longue qui monte puis retombe)
  const t0 = A.currentTime, f0 = hasard(170, 260), D = hasard(1.2, 2);
  const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0 * 1.25, t0 + D * 0.3); o.frequency.linearRampToValueAtTime(f0 * 0.9, t0 + D);
  const F = A.createBiquadFilter(); F.type = "bandpass"; F.frequency.value = 750; F.Q.value = 5; const F2 = A.createBiquadFilter(); F2.type = "bandpass"; F2.frequency.value = 1150; F2.Q.value = 6;
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.15); g.gain.setValueAtTime(0.05, t0 + D * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
  o.connect(F).connect(g); o.connect(F2).connect(g);
  const p = A.createStereoPanner(); p.pan.value = hasard(-0.8, 0.8); g.connect(p).connect(amb); const w = A.createGain(); w.gain.value = 0.8; p.connect(w).connect(rev);
  o.start(t0); o.stop(t0 + D + 0.1);
}
function verres() { const pan = hasard(-0.6, 0.6); for (let k = 0; k < 3; k++) ton(hasard(3000, 4200), 0.25, { gain: 0.008, pan, quand: k * hasard(0.08, 0.2), wet: 0.4 }); }
const EVENEMENTS = [[mobylette, 38], [sonnette, 45], [chien, 70], [appel, 30], [verres, 25]];

let voixs = [], prochains = [], ambianceLancee = false, ouvert = 0;
export function demarrerAmbiance({ derriereRideau = false } = {}) {
  if (ambianceLancee || estMuet()) return; init(); ambianceLancee = true;
  // tout passe par un filtre : derrière le rideau fermé, la rue est étouffée
  ambFiltre = A.createBiquadFilter(); ambFiltre.type = "lowpass"; ambFiltre.frequency.value = derriereRideau ? 650 : 12000;
  ouvert = derriereRideau ? 0 : 1;
  amb = A.createGain(); amb.gain.value = 0; amb.connect(ambFiltre).connect(bus);
  amb.gain.setTargetAtTime(1, A.currentTime, 1.5);
  // rumeur de la ville
  const r = brun(), rf = A.createBiquadFilter(); rf.type = "lowpass"; rf.frequency.value = 160; const rg = A.createGain(); rg.gain.value = 0.18; r.connect(rf).connect(rg).connect(amb); r.start();
  // vent léger dans la ruelle
  const v = bruit(), vf = A.createBiquadFilter(); vf.type = "bandpass"; vf.frequency.value = 700; vf.Q.value = 0.4;
  const vg = A.createGain(); vg.gain.value = 0.012; const vl = A.createOscillator(); vl.frequency.value = 0.07; const vlg = A.createGain(); vlg.gain.value = 0.009; vl.connect(vlg).connect(vg.gain);
  v.connect(vf).connect(vg).connect(amb); v.start(); vl.start();
  // l'eau du bassin qui clapote doucement
  const e = brun(), ef = A.createBiquadFilter(); ef.type = "bandpass"; ef.frequency.value = 380; ef.Q.value = 2;
  const eg = A.createGain(); eg.gain.value = 0.05; const el = A.createOscillator(); el.frequency.value = 0.4; const elg = A.createGain(); elg.gain.value = 0.03; el.connect(elg).connect(eg.gain);
  e.connect(ef).connect(eg).connect(amb); e.start(); el.start();
  // grillons
  const g = A.createOscillator(); g.frequency.value = 4400; const gm = A.createGain(); gm.gain.value = 0;
  const gl = A.createOscillator(); gl.type = "square"; gl.frequency.value = 28; const gl2 = A.createOscillator(); gl2.type = "square"; gl2.frequency.value = 0.9;
  const gx = A.createGain(); gx.gain.value = 0.0035; const gy = A.createGain(); gy.gain.value = 0.5;
  gl.connect(gx); gl2.connect(gy).connect(gx.gain); g.connect(gm); gx.connect(gm.gain);
  sortie(gm, { pan: 0.5, wet: 0.6, dest: amb }); g.start(); gl.start(); gl2.start();
  // les voix
  const lointaines = A.createBiquadFilter(); lointaines.type = "lowpass"; lointaines.frequency.value = 2400;
  const lg = A.createGain(); lg.gain.value = 0.5; lointaines.connect(lg).connect(amb);
  const lw = A.createGain(); lw.gain.value = 0.9; lointaines.connect(lw).connect(rev);
  voixs = [[110, -0.7, 0.05], [135, 0.5, 0.045], [205, -0.3, 0.04], [225, 0.8, 0.035], [120, 0.15, 0.03], [190, -0.9, 0.035]]
    .map(([f0, pan, gain]) => voix(lointaines, { f0, pan, gain }));
  prochains = EVENEMENTS.map(([, moy]) => A.currentTime + hasard(4, moy));
}
// le rideau s'ouvre : la rue arrive d'un coup
export function ouvrirAmbiance() { ouvert = 1; if (ambFiltre) ambFiltre.frequency.setTargetAtTime(12000, A.currentTime, 0.6); }

let zPrec = null, distPas = 0, dernierPas = 0;
export function maj(dt, { z, marche, etat }) {
  if (!A || estMuet() || A.state !== "running") { zPrec = z; return; }
  majContinus(dt);
  if (ambianceLancee) {
    const now = A.currentTime;
    for (const v of voixs) v.planifier(now + 1.2);
    EVENEMENTS.forEach(([f, moy], i) => { if (now > prochains[i]) { if (ouvert) f(); prochains[i] = now + hasard(moy * 0.5, moy * 1.5); } });
    // on baisse la rue quand on regarde une œuvre ou qu'on choisit la musique
    const cible = etat === "MUSIC" ? 0.15 : etat === "FINAL_SCENE" ? 0.35 : etat === "VIEWING_PAINTING" ? 0.6 : 1;
    amb.gain.setTargetAtTime(cible, now, 0.8);
  }
  // les pas : un toutes les ~0,75 m parcourus
  if (zPrec !== null && marche) {
    const dz = z - zPrec; distPas += Math.abs(dz);
    const v = Math.abs(dz) / Math.max(dt, 1e-3);
    if (distPas > 0.75 && v > 0.15 && performance.now() - dernierPas > 220) { distPas = 0; dernierPas = performance.now(); pas(dz > 0, Math.min(1, v / 4)); }
  }
  zPrec = z;
}
