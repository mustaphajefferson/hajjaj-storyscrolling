/* La musique (vrais morceaux d'Acid Arab, fournis par goat), passée dans un « poste de radio » :
   bande étroite (comme un petit haut-parleur), médiums poussés, légère saturation douce. Pas de souffle
   ni de crépitement ajouté (goat : jamais de grésillement).
   - fond() : « Kounti Cheba » tourne en boucle, bas, sous les sons du site ;
   - jouer(piste) : une cassette choisie passe en musique principale (plus fort), en fondu ;
   - arreter() : on revient au morceau de fond.
   Les fichiers sont lus en streaming (<audio>), pas décodés en entier : léger en mémoire. */
import { audio, estMuet } from "./musique.js?v=66";
import { LEGER } from "./qualite.js?v=66";

export const PISTES = {
  stil: { fichier: "assets/musique/stil.mp3", titre: "Stil", qui: "Acid Arab" },
  gul: { fichier: "assets/musique/gul-l-abi.mp3", titre: "Gul l'Abi", qui: "Acid Arab feat. A-WA" },
  leila: { fichier: "assets/musique/leila.mp3", titre: "Leila", qui: "Acid Arab feat. Sofiane Saïdi" },
  kounti: { fichier: "assets/musique/kounti-cheba.mp3", titre: "Kounti Cheba", qui: "Acid Arab, Sofiane Saïdi" },
};
const FOND = "kounti", NIV_FOND = 0.15, NIV_PRINCIPAL = 0.45;   // fond : « Kounti Cheba » (démarre tout de suite, sans intro)

let A = null, entree = null, maitre = null, joueurs = {}, courante = null, silencieux = false;

// les fichiers sont téléchargés en entier dès le chargement de la page (le fond d'abord, puis les autres) :
// la musique démarre tout de suite au premier geste, et ne bégaie plus quand le réseau ralentit
// (Safari répétait alors une demi-seconde en boucle en attendant la suite)
const blobs = {}, prets = {};
function precharger(id) {
  return blobs[id] ||= fetch(PISTES[id].fichier).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? (prets[id] = URL.createObjectURL(b)) : null)).catch(() => null);
}
precharger(FOND).then(() => Object.keys(PISTES).filter((k) => k !== FOND).reduce((p, k) => p.then(() => precharger(k)), Promise.resolve()));

function chaine() {
  if (entree) return;
  A = audio();
  // le poste : passe-haut, passe-bas, bosse dans les médiums, saturation très douce, puis un peu de corps
  const hp = A.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 320; hp.Q.value = 0.7;
  const lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3000; lp.Q.value = 0.8;
  const bosse = A.createBiquadFilter(); bosse.type = "peaking"; bosse.frequency.value = 1300; bosse.Q.value = 0.9; bosse.gain.value = 3;
  const sat = A.createWaveShaper(); const k = 1.6, n = 1024, courbe = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; courbe[i] = Math.tanh(k * x) / Math.tanh(k); }
  sat.curve = courbe; sat.oversample = LEGER ? "none" : "2x";
  const corps = A.createBiquadFilter(); corps.type = "lowshelf"; corps.frequency.value = 380; corps.gain.value = 2;
  entree = A.createGain(); entree.gain.value = 0.8;
  // au loin : la radio de quelqu'un, plus loin dans la médina. Peu de son direct, beaucoup de réverbération
  // de ruelle (murs en pierre), en mono
  const mono = A.createGain(); mono.channelCount = 1; mono.channelCountMode = "explicit"; mono.channelInterpretation = "speakers";
  const sec = A.createGain(); sec.gain.value = 0.85;
  const rev = A.createConvolver(); const L = Math.round(A.sampleRate * (LEGER ? 1.2 : 2.6)), ir = A.createBuffer(2, L, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp1 = 0; for (let i = 0; i < L; i++) { lp1 += ((Math.random() * 2 - 1) - lp1) * 0.35; d[i] = lp1 * Math.pow(1 - i / L, 2.4) * (i < A.sampleRate * 0.03 ? i / (A.sampleRate * 0.03) : 1); } }
  rev.buffer = ir;
  const mouille = A.createGain(); mouille.gain.value = 0.22;
  entree.connect(hp).connect(bosse).connect(sat).connect(lp).connect(corps).connect(mono);
  maitre = A.createGain(); maitre.connect(A.destination);
  mono.connect(sec).connect(maitre);
  const retard = A.createDelay(0.2); retard.delayTime.value = 0.07;   // pré-délai : le son rebondit sur les murs avant d'arriver
  mono.connect(retard).connect(rev).connect(mouille).connect(maitre);
}

function joueur(id) {
  if (joueurs[id]) return joueurs[id];
  const el = new Audio();
  // le fichier déjà téléchargé s'il est prêt, sinon en streaming (puis on bascule dessus sans couper)
  precharger(id).then((u) => { if (u && el.src !== u && el.paused) { el.src = u; if (courante === id && !silencieux) el.play().catch(() => {}); } });
  el.src = prets[id] || PISTES[id].fichier; el.loop = true; el.preload = "auto"; el.crossOrigin = "anonymous";
  const src = A.createMediaElementSource(el), g = A.createGain(); g.gain.value = 0;
  src.connect(g).connect(entree);
  return (joueurs[id] = { el, g });
}

function vers(id, niveau) {
  chaine();
  for (const [k, J] of Object.entries(joueurs)) if (k !== id) { J.g.gain.setTargetAtTime(0, A.currentTime, 0.6); setTimeout(() => { if (courante !== k) J.el.pause(); }, 3500); }
  const J = joueur(id); courante = id;
  J.el.play().catch(() => {});
  J.g.gain.cancelScheduledValues(A.currentTime); J.g.gain.setTargetAtTime(niveau, A.currentTime, 0.8);
}

export function fond() {
  if (silencieux) return;
  // Safari (iPad) refuse parfois le premier play() : on réessaie au geste suivant
  if (courante) { const J = joueurs[courante]; if (J && J.el.paused) J.el.play().catch(() => {}); return; }
  vers(FOND, NIV_FOND);
}
export function jouer(id) { if (!silencieux) vers(id, NIV_PRINCIPAL); }
// silence(true) : la musique se tait en fondu court et le reste (même si un geste rappelle fond()) ;
// silence(false) : elle reprend là où elle en était (pour la page de l'entretien)
export function silence(oui) {
  silencieux = !!oui;
  if (!A || !maitre) return;
  const J = courante && joueurs[courante];
  maitre.gain.cancelScheduledValues(A.currentTime);
  if (oui) { maitre.gain.setTargetAtTime(0, A.currentTime, 0.12); setTimeout(() => { if (silencieux && J) J.el.pause(); }, 600); }
  else { if (J) J.el.play().catch(() => {}); maitre.gain.setTargetAtTime(1, A.currentTime, 0.3); }
}
// on quitte le site (autre onglet, autre appli, écran verrouillé) puis on revient : Safari (iPad) laissait le
// morceau tourner sur un contexte audio « interrompu », et au retour il bégayait. Maintenant on met en pause
// et on suspend le contexte en partant ; au retour, on relance le contexte d'abord, puis le morceau.
function partir() { if (!A) return; const J = courante && joueurs[courante]; if (J) J.el.pause(); A.suspend?.().catch(() => {}); }
function revenir() {
  if (!A || silencieux || estMuet()) return;
  const J = courante && joueurs[courante];
  A.resume().catch(() => {}).then(() => { if (J && !document.hidden && !silencieux) J.el.play().catch(() => {}); });
}
document.addEventListener("visibilitychange", () => (document.hidden ? partir() : revenir()));
addEventListener("pagehide", partir);
addEventListener("pageshow", revenir);
// si Safari a refusé la reprise sans geste, le premier toucher la relance
addEventListener("pointerdown", () => { if (A && A.state !== "running" && !document.hidden) revenir(); }, true);
export function arreter() { vers(FOND, NIV_FOND); }
export const enCours = () => courante;
