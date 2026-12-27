/* Le son de la ruelle, tout fabriqué en code (aucun fichier) : l'ambiance de la médina la nuit (rumeur
   de la ville, voix qui parlent au loin, rires, un appel, une mobylette qui passe, une sonnette de vélo,
   un chien, les grillons, l'eau du bassin) et un son pour chaque geste : les pas quand on avance ou
   qu'on recule, le souffle de la caméra qui s'approche, les survols, les clics, la plume qui écrit
   sur le mur, les titres qui brûlent, les étiquettes qui sortent, le compteur de dates, les portes.
   Tout passe par un bus commun (filtre doux + compresseur + réverbération de ruelle). Le bouton son
   coupe tout. RÈGLE (V20, goat : « grésillement super fort ») : rien d'aigu ni de haché, pas de
   crépitement continu ; des sons courts, ronds, bas, loin derrière. */
import { LEGER } from "./qualite.js?v=63";
import { audio, estMuet } from "./musique.js?v=63";

let A = null, bus = null, rev = null, amb = null, ambFiltre = null;
const hasard = (a, b) => a + Math.random() * (b - a);
const choix = (t) => t[Math.floor(Math.random() * t.length)];

function init() {
  if (A) return A;
  A = audio();
  const comp = A.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(A.destination);
  const doux = A.createBiquadFilter(); doux.type = "lowpass"; doux.frequency.value = 5200; doux.Q.value = 0.5; doux.connect(comp);
  bus = A.createGain(); bus.gain.value = 0.7; bus.connect(doux);
  window.__sons = { bus, A };
  // réverbération : une ruelle étroite (murs proches, queue courte et claire)
  rev = A.createConvolver();
  const n = Math.round(A.sampleRate * (LEGER ? 0.8 : 1.6)), ir = A.createBuffer(2, n, A.sampleRate);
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
  if (freq2) f.frequency.exponentialRampToValueAtTime(Math.max(1, freq2), t0 + duree);
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(1e-4, gain), t0 + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  s.connect(f).connect(g); sortie(g, { pan, wet }); s.start(t0); s.stop(t0 + duree + 0.05);
}
function ton(freq, duree, { type = "sine", gain = 0.1, pan = 0, wet = 0.2, attaque = 0.003, quand = 0, freq2 = 0, filtre = 0 } = {}) {
  const t0 = A.currentTime + quand, o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(1, freq2), t0 + duree);
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(1e-4, gain), t0 + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  let n = o; if (filtre) { const f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtre; o.connect(f); n = f; }
  n.connect(g); sortie(g, { pan, wet }); o.start(t0); o.stop(t0 + duree + 0.05);
}

/* ================= gestes ================= */
let dernierSurvol = 0;
export function survol(sorte = "bouton") {
  if (!pret()) return; const t = A.currentTime; if (t - dernierSurvol < 0.06) return; dernierSurvol = t;
  if (sorte === "objet") { ton(392, 0.18, { gain: 0.035, filtre: 1200, wet: 0.3, attaque: 0.006 }); ton(588, 0.14, { gain: 0.015, quand: 0.015, attaque: 0.006 }); }   // « tok » de bois, rond
  else if (sorte === "titre") ton(196, 0.6, { gain: 0.02, attaque: 0.12, wet: 0.5, freq2: 233 });                                                            // une note grave qui s'ouvre
  else ton(660, 0.09, { gain: 0.018, wet: 0.15, attaque: 0.005 });                                                                                         // petit « tip » doux
}
// tout clic : un petit mouvement d'air (ça bouge), puis un « tok »
export function clic() { if (!pret()) return; mouvement(0.35, 0.6); ton(220, 0.12, { gain: 0.045, filtre: 700, wet: 0.2, attaque: 0.004, quand: 0.03 }); ton(330, 0.1, { gain: 0.015, quand: 0.05 }); }
// un mouvement : de l'air qui passe (bruit grave qui s'ouvre puis se referme)
export function mouvement(duree = 0.6, force = 1, monte = true) {
  if (!pret()) return;
  rafale(duree, { freq: monte ? 250 : 1100, freq2: monte ? 1100 : 250, q: 0.7, type: "lowpass", gain: 0.03 * force, attaque: duree * 0.45, wet: 0.3 });
}
// un objet qui tombe dans le bassin (canette, tissu) : un plouf doux, plus ou moins fort
export function tombeEau(force = 1) {
  if (!pret()) return; const f = hasard(260, 420);
  rafale(0.35, { freq: 1600, freq2: 300, q: 0.7, type: "lowpass", gain: 0.05 * force, attaque: 0.006, wet: 0.45 });
  ton(f, 0.22, { gain: 0.04 * force, freq2: f * 0.45, wet: 0.5, attaque: 0.005 });
}
// l'eau : une goutte sous la souris (petit « bloup »), et le plouf du clic est dans main.js
let derniereGoutte = 0;
export function goutteSouris() {
  if (!pret()) return; const t = A.currentTime; if (t - derniereGoutte < 0.12) return; derniereGoutte = t;
  const f = hasard(700, 1100); ton(f, 0.09, { gain: 0.018, freq2: f * 0.45, wet: 0.45, attaque: 0.004 });
}
// les étoiles : de petites notes claires, très loin, qui tintent au hasard
const PENTA = [1047, 1175, 1319, 1568, 1760, 2093, 2349];
export function etoile(force = 1) { if (!pret()) return; ton(choix(PENTA), hasard(1.2, 2.4), { gain: 0.006 * force, wet: 0.9, attaque: 0.03, pan: hasard(-0.8, 0.8) }); }
// un trait de constellation qui se trace : une note qui glisse vers le haut
export function trait(i = 0) { if (!pret()) return; const f = PENTA[i % PENTA.length] / 2; ton(f, 0.9, { gain: 0.012, freq2: f * 1.5, wet: 0.8, attaque: 0.15 }); }
// un titre apparaît : une nappe qui se lève (quinte grave + scintillement doux)
export function apparition() {
  if (!pret()) return;
  // un souffle qui monte (comme un son à l'envers), une quinte grave qui s'ouvre, et une pluie de clochettes
  rafale(1.6, { freq: 300, freq2: 2400, q: 0.9, type: "lowpass", gain: 0.06, attaque: 1.4, wet: 0.7 });
  ton(110, 3.6, { gain: 0.07, attaque: 1.2, wet: 0.7 }); ton(165, 3.4, { gain: 0.04, attaque: 1.4, wet: 0.7 }); ton(220, 3, { gain: 0.02, attaque: 1.6, wet: 0.8 });
  for (let k = 0; k < 9; k++) ton(choix(PENTA) * 2, 1.6, { gain: 0.012, quand: 1.2 + k * 0.16, wet: 0.9, attaque: 0.02, pan: hasard(-0.7, 0.7) });
}
// un titre se désintègre : un souffle qui retombe, un grave qui s'effondre, des grains qui s'éparpillent
export function desintegration() {
  if (!pret()) return;
  rafale(2.6, { freq: 2600, freq2: 180, q: 0.7, type: "lowpass", gain: 0.07, attaque: 0.25, wet: 0.6 });
  ton(150, 2.2, { gain: 0.05, attaque: 0.1, freq2: 55, wet: 0.6 });
  for (let k = 0; k < 26; k++) { const f = hasard(600, 1800) * (1 - k / 36); ton(f, 0.14, { gain: 0.014, quand: 0.05 + k * 0.07 + hasard(0, 0.05), wet: 0.6, attaque: 0.01, freq2: f * 0.6, pan: hasard(-0.8, 0.8) }); }
}
// le néon qui clignote : un « tic » électrique et un bourdonnement grave, bref (pas de grésillement aigu)
export function neon(force = 1) {
  if (!pret()) return;
  ton(100, 0.12, { gain: 0.03 * force, attaque: 0.004, filtre: 600, wet: 0.2 }); ton(200, 0.1, { gain: 0.015 * force, attaque: 0.004, filtre: 600, wet: 0.2 });
  rafale(0.03, { freq: 1400, type: "lowpass", gain: 0.035 * force, attaque: 0.002, wet: 0.2 });
}
// un tissu qu'on attrape, qu'on tire
export function tissu(force = 1) { if (!pret()) return; rafale(0.3, { freq: 1200, type: "lowpass", q: 0.5, gain: 0.03 * force, attaque: 0.06, wet: 0.2 }); }
// une canette (métal léger)
export function canette(force = 1) { if (!pret()) return; [1850, 2620, 3700].forEach((f, i) => ton(f * hasard(0.97, 1.03), 0.25 - i * 0.05, { gain: 0.01 * force / (i + 1), wet: 0.3, attaque: 0.003 })); }
// le flash du studio : un « tchac » doux et le condensateur qui se recharge
export function flash() { if (!pret()) return; rafale(0.08, { freq: 1500, type: "lowpass", gain: 0.06, wet: 0.3, attaque: 0.003 }); ton(900, 1.2, { gain: 0.006, freq2: 2200, wet: 0.3, attaque: 0.2, quand: 0.15 }); }
// la caméra s'approche d'une œuvre (souffle qui monte) ou recule (qui descend)
export function approche() { if (!pret()) return; rafale(1.7, { freq: 220, freq2: 900, q: 0.8, type: "lowpass", gain: 0.035, attaque: 0.8, wet: 0.35 }); ton(110, 1.5, { gain: 0.03, attaque: 0.7, freq2: 147, wet: 0.4 }); }
export function recul() { if (!pret()) return; rafale(1.4, { freq: 900, freq2: 200, q: 0.8, type: "lowpass", gain: 0.03, attaque: 0.4, wet: 0.35 }); }
// pas sur les pavés : un talon, une semelle qui frotte ; en reculant, plus léger et traînant
let pied = 1;
export function pas(arriere = false, vite = 0) {
  if (!pret()) return; pied = -pied;
  const g = arriere ? 0.022 : 0.032, pan = pied * 0.1;
  rafale(0.07, { freq: hasard(420, 560), q: 0.9, type: "lowpass", gain: g * (1 + vite * 0.2), pan, wet: 0.35, attaque: 0.006 });
  ton(hasard(70, 85), 0.09, { gain: g * 0.8, filtre: 220, pan, wet: 0.3, attaque: 0.006 });
  if (arriere) rafale(0.2, { freq: 700, type: "lowpass", gain: g * 0.35, pan, quand: 0.04, attaque: 0.05, wet: 0.2 });
}
// étiquettes et points qui apparaissent
export function pop() { if (!pret()) return; ton(523, 0.14, { gain: 0.015, freq2: 659, wet: 0.3, attaque: 0.01 }); }
// le compteur de dates qui roule : 4 chiffres, 4 crans
export function compteur() { if (!pret()) return; for (let j = 0; j < 4; j++) ton(784 - j * 40, 0.06, { gain: 0.012, quand: j * 0.12 + 0.05, wet: 0.15, attaque: 0.004, filtre: 1500 }); }
// les grandes portes du fond qui s'ouvrent : un grincement de gonds et une bouffée de chaleur
export function portes() {
  if (!pret()) return;
  // un bois lourd qui pivote (grave, filtré), puis une bouffée chaude
  rafale(2.4, { freq: 160, freq2: 90, q: 3, gain: 0.05, attaque: 0.5, wet: 0.5 });
  ton(55, 4, { gain: 0.05, attaque: 1.6, freq2: 82, wet: 0.6 }); ton(110, 4, { gain: 0.02, attaque: 2, freq2: 165, wet: 0.6 });
}
// lever la tête vers le ciel : un scintillement
export function scintille() { if (!pret()) return; [523, 659, 784, 1047].forEach((f, i) => ton(f, 2, { gain: 0.01, quand: i * 0.12, wet: 0.8, attaque: 0.05 })); }
// la tôle du rideau qui vibre sous la main
let dernierTole = 0;
export function tole(fort = 0.5) {
  if (!pret()) return; const t = A.currentTime; if (t - dernierTole < 0.25) return; dernierTole = t;
  // une tôle qui vibre : grave et sourde, pas de cliquetis aigu
  rafale(0.5, { freq: 240, q: 6, gain: 0.04 * fort, attaque: 0.01, wet: 0.4 }); ton(118, 0.45, { gain: 0.02 * fort, wet: 0.4, attaque: 0.01 });
}

/* ---- la plume et les titres : plus de son continu (c'était le grésillement) ----
   La plume : un petit frottement doux au début de chaque texte. Un titre : une note grave qui
   s'ouvre quand il commence à apparaître, une autre quand il se met à brûler. */
let plumeT = 0, plumeJoue = 0, feuN = 0, feuPrec = 0, etatCourant = "";
export function plume() { plumeT = 0.3; }
export function feu(niveau) { feuN = Math.max(feuN, niveau); }
function majContinus(dt) {
  // la plume : de petits traits doux (bruit filtré, attaques lentes), quelques-uns par seconde
  if (plumeT > 0 && (plumeJoue -= dt) <= 0) { plumeJoue = hasard(0.11, 0.26); rafale(hasard(0.06, 0.16), { freq: hasard(1500, 2300), q: 1.1, gain: 0.009, attaque: 0.025, wet: 0.25, pan: hasard(-0.15, 0.15) }); }
  plumeT = Math.max(0, plumeT - dt);
  const n = Math.min(1, feuN); feuN = 0;
  feuPrec = n;
  // les étoiles tintent quand on les regarde (le ciel), et doucement à l'accueil, sous le ciel ouvert
  const tauxE = etatCourant === "SKY" ? 1.6 : etatCourant === "HOME" ? 0.35 : 0;
  if (tauxE && Math.random() < tauxE * dt) etoile(etatCourant === "SKY" ? 1 : 0.7);
}

/* ================= l'ambiance de rue ================= */
// des voix au loin : une source voisée (dents de scie) + souffle, à travers deux formants qui changent
// à chaque syllabe ; des phrases, des silences, des rires. On ne comprend pas ce qui se dit.
const VOYELLES = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [570, 840], [440, 1020], [660, 1700]];
function voix(dest, { f0, pan, gain }) {
  const o = A.createOscillator(); o.type = "triangle"; o.frequency.value = f0;
  const vib = A.createOscillator(); vib.frequency.value = 5.5; const vg = A.createGain(); vg.gain.value = f0 * 0.012; vib.connect(vg).connect(o.frequency);
  const souff = bruit(); const sg = A.createGain(); sg.gain.value = 0.08;
  const F1 = A.createBiquadFilter(); F1.type = "bandpass"; F1.Q.value = 3; const F2 = A.createBiquadFilter(); F2.type = "bandpass"; F2.Q.value = 4;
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
  const o = A.createOscillator(); o.type = "triangle"; const o2 = A.createOscillator(); o2.type = "triangle";
  const f0 = hasard(95, 125); o.frequency.setValueAtTime(f0 * 1.06, t0); o.frequency.linearRampToValueAtTime(f0 * 0.94, t0 + D); o2.frequency.value = f0 / 2;
  const tremo = A.createOscillator(); tremo.frequency.value = 24; const tg = A.createGain(); tg.gain.value = 0.3;
  const f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.025, t0 + D * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
  const m = A.createGain(); tremo.connect(tg).connect(m.gain); o.connect(m); o2.connect(m); m.connect(f).connect(g);
  const p = A.createStereoPanner(); p.pan.setValueAtTime(-0.9 * sens, t0); p.pan.linearRampToValueAtTime(0.9 * sens, t0 + D);
  g.connect(p).connect(amb); const w = A.createGain(); w.gain.value = 0.4; p.connect(w).connect(rev);
  for (const x of [o, o2, tremo]) { x.start(t0); x.stop(t0 + D + 0.1); }
}
function sonnette() { const pan = hasard(-0.7, 0.7); for (const q of [0, 0.16]) { ton(2650, 0.9, { gain: 0.008, pan, quand: q, wet: 0.6 }); ton(3420, 0.6, { gain: 0.004, pan, quand: q, wet: 0.6 }); } }
function chien() { const pan = hasard(-0.9, 0.9); for (const q of [0, hasard(0.25, 0.4)]) { ton(hasard(380, 460), 0.16, { type: "triangle", gain: 0.01, filtre: 800, pan, quand: q, wet: 0.7, freq2: 300 }); } }
function appel() {
  // quelqu'un qui appelle au loin (une voyelle longue qui monte puis retombe)
  const t0 = A.currentTime, f0 = hasard(170, 260), D = hasard(1.2, 2);
  const o = A.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0 * 1.25, t0 + D * 0.3); o.frequency.linearRampToValueAtTime(f0 * 0.9, t0 + D);
  const F = A.createBiquadFilter(); F.type = "bandpass"; F.frequency.value = 750; F.Q.value = 5; const F2 = A.createBiquadFilter(); F2.type = "bandpass"; F2.frequency.value = 1150; F2.Q.value = 6;
  const g = A.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.15); g.gain.setValueAtTime(0.03, t0 + D * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
  o.connect(F).connect(g); o.connect(F2).connect(g);
  const p = A.createStereoPanner(); p.pan.value = hasard(-0.8, 0.8); g.connect(p).connect(amb); const w = A.createGain(); w.gain.value = 0.8; p.connect(w).connect(rev);
  o.start(t0); o.stop(t0 + D + 0.1);
}
function verres() { const pan = hasard(-0.6, 0.6); for (let k = 0; k < 3; k++) ton(hasard(2400, 3000), 0.25, { gain: 0.004, pan, quand: k * hasard(0.08, 0.2), wet: 0.4 }); }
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
  const v = bruit(), vf = A.createBiquadFilter(); vf.type = "lowpass"; vf.frequency.value = 400; vf.Q.value = 0.4;
  const vg = A.createGain(); vg.gain.value = 0.012; const vl = A.createOscillator(); vl.frequency.value = 0.07; const vlg = A.createGain(); vlg.gain.value = 0.009; vl.connect(vlg).connect(vg.gain);
  v.connect(vf).connect(vg).connect(amb); v.start(); vl.start();
  // l'eau du bassin qui clapote doucement
  const e = brun(), ef = A.createBiquadFilter(); ef.type = "bandpass"; ef.frequency.value = 380; ef.Q.value = 2;
  const eg = A.createGain(); eg.gain.value = 0.05; const el = A.createOscillator(); el.frequency.value = 0.4; const elg = A.createGain(); elg.gain.value = 0.03; el.connect(elg).connect(eg.gain);
  e.connect(ef).connect(eg).connect(amb); e.start(); el.start();
  // les voix
  const lointaines = A.createBiquadFilter(); lointaines.type = "lowpass"; lointaines.frequency.value = 1300;
  const lg = A.createGain(); lg.gain.value = 0.35; lointaines.connect(lg).connect(amb);
  const lw = A.createGain(); lw.gain.value = 0.5; lointaines.connect(lw).connect(rev);
  voixs = [[110, -0.7, 0.05], [135, 0.5, 0.045], [205, -0.3, 0.04], [225, 0.8, 0.035], [120, 0.15, 0.03], [190, -0.9, 0.035]]
    .map(([f0, pan, gain]) => voix(lointaines, { f0, pan, gain }));
  prochains = EVENEMENTS.map(([, moy]) => A.currentTime + hasard(4, moy));
}
// le rideau s'ouvre : la rue arrive d'un coup
export function ouvrirAmbiance() { ouvert = 1; if (ambFiltre) ambFiltre.frequency.setTargetAtTime(12000, A.currentTime, 0.6); }

let zPrec = null, distPas = 0, dernierPas = 0;
export function maj(dt, { z, marche, etat }) {
  if (!A || estMuet() || A.state !== "running") { zPrec = z; return; }
  etatCourant = etat; majContinus(dt);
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
