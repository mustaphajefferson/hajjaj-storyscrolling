/* Petite usine à sons, tout en code (aucun fichier audio) : boucles provisoires pour les disques,
   cordes pincées (guembri), qraqeb, klaxon. À remplacer par de vrais morceaux (Acid Arab…) plus tard. */

let ctxAudio = null;
export function audio() {
  if (!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
  if (ctxAudio.state === "suspended") ctxAudio.resume();
  return ctxAudio;
}

// joue un Float32Array une fois (sons courts)
export function jouer(buf, gain = 1, pan = 0) {
  const ctx = audio();
  const b = ctx.createBuffer(1, buf.length, ctx.sampleRate); b.copyToChannel(buf, 0);
  const s = ctx.createBufferSource(); s.buffer = b;
  const g = ctx.createGain(); g.gain.value = gain;
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) { p.pan.value = pan; s.connect(g).connect(p).connect(ctx.destination); } else s.connect(g).connect(ctx.destination);
  s.start();
}

let graine = 7;
const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// corde pincée (Karplus-Strong) ; grave = plus sourd, comme le guembri
export function corde(sr, note, duree = 1.6, sourd = 0.5) {
  const n = Math.round(sr * duree), b = new Float32Array(n), P = Math.round(sr / hz(note));
  const l = new Float32Array(P); for (let i = 0; i < P; i++) l[i] = alea();
  // pincement « au pouce » : on adoucit l'attaque
  for (let r = 0; r < 3; r++) for (let i = 1; i < P; i++) l[i] = (l[i] + l[i - 1]) * 0.5;
  const amort = 0.5 - 0.004 * sourd;
  for (let k = 0; k < n; k++) { const i = k % P, j = (k + 1) % P; b[k] = l[i]; l[i] = (l[i] + l[j]) * amort; }
  // le « buzz » de la peau du guembri
  for (let k = 0; k < n; k++) b[k] = Math.tanh(b[k] * 2.2) * 0.6;
  return b;
}

// qraqeb : castagnettes de métal, un clac double très aigu
export function qraqeb(sr) {
  const n = Math.round(sr * 0.22), b = new Float32Array(n);
  let p1 = 0, p2 = 0;
  for (const t0 of [0, 0.028]) {
    const i0 = Math.round(t0 * sr);
    for (let i = 0; i0 + i < n; i++) {
      const t = i / sr, x = alea();
      const hp = x - p1; p1 = x; const bp = hp - p2 * 0.6; p2 = hp;
      b[i0 + i] += (bp * 0.6 + Math.sin(2 * Math.PI * 3150 * t) * 0.25 + Math.sin(2 * Math.PI * 4720 * t) * 0.18) * Math.exp(-t * 55) * (t0 ? 0.7 : 1);
    }
  }
  return b;
}

// klaxon de mobylette : deux tons nasillards
export function klaxon(sr) {
  const n = Math.round(sr * 0.55), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = t < 0.22 ? 420 : 360, env = Math.min(1, t * 80) * (t < 0.2 || t > 0.25 ? 1 : 0.2) * Math.min(1, (0.55 - t) * 20);
    const s = ((t * f) % 1) < 0.35 ? 1 : -1;
    b[i] = (s * 0.5 + Math.sin(2 * Math.PI * f * 2 * t) * 0.3) * env * 0.5;
  }
  return b;
}

/* ---------- boucles de disques ---------- */
export const STYLES = {
  gnawa: { bpm: 104, titre: "GNAWA", ar: "كناوة", fond: "#1d3fbb", encre: "#ffd400" },
  dub: { bpm: 74, titre: "DUB", ar: "دَب", fond: "#1e8c45", encre: "#ffd400", accent: "#c0262d" },
  hiphop: { bpm: 90, titre: "HIP-HOP", ar: "هيب هوب", fond: "#151515", encre: "#e6007e" },
  chaabi: { bpm: 118, titre: "CHAABI", ar: "شعبي", fond: "#c81d25", encre: "#f4f2ee" },
  acid: { bpm: 124, titre: "ACID", ar: "أسيد", fond: "#ff7a00", encre: "#151515" },
};

export function boucle(sr, style) {
  const S = STYLES[style], temps = 60 / S.bpm, mesures = 4, n = Math.round(sr * temps * 4 * mesures);
  const b = new Float32Array(n);
  graine = 11 + style.length * 31;
  const add = (t0, f) => { const i0 = Math.round(t0 * sr); for (let i = 0; i0 + i < n; i++) { const v = f(i / sr, i); if (v === null) break; b[i0 + i] += v; } };
  const kick = (t0, g = 0.9) => add(t0, (t) => t > 0.45 ? null : Math.sin(2 * Math.PI * (45 * t + 90 * (1 - Math.exp(-t * 28)) / 28)) * Math.exp(-t * 7) * g);
  const caisse = (t0, g = 0.35) => add(t0, (t) => t > 0.25 ? null : alea() * Math.exp(-t * 20) * g + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30) * g * 0.6);
  const charley = (t0, g = 0.1) => { let p = 0; add(t0, (t) => { if (t > 0.07) return null; const x = alea(), h = x - p; p = x; return h * Math.exp(-t * 60) * g; }); };
  const derb = (t0, k) => add(t0, (t) => t > 0.3 ? null : k === "d" ? Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 14) * 0.4 : (Math.sin(2 * Math.PI * (k === "k" ? 620 : 480) * t) * 0.4 + alea() * 0.5) * Math.exp(-t * 45) * 0.3);
  const basse = (t0, note, dur, g = 0.5, rond = 0.06) => { const f = hz(note); let y = 0; add(t0, (t) => { if (t > dur) return null; const s = ((t * f) % 1) * 2 - 1; y += (s - y) * rond; return y * g * Math.min(1, t * 200) * Math.min(1, (dur - t) * 30); }); };
  const pince = (t0, note, g = 0.5, sourd = 0.5, duree = 1.2) => { const c = corde(sr, note, duree, sourd); add(t0, (t, i) => i >= c.length ? null : c[i] * g); };
  const qq = (t0, g = 0.4) => { const c = qraqeb(sr); add(t0, (t, i) => i >= c.length ? null : c[i] * g); };

  for (let m = 0; m < mesures; m++) {
    const T = m * 4 * temps, at = (p) => T + p * temps;
    if (style === "gnawa") {
      // qraqeb en ternaire (le balancement gnawa), basse de guembri en ostinato
      for (let p = 0; p < 4; p++) { qq(at(p), 0.45); qq(at(p + 2 / 3), 0.3); qq(at(p + 1 / 3 + 0.02), 0.12); }
      const riff = [[0, 38], [0.67, 38], [1, 45], [1.67, 43], [2, 41], [2.67, 38], [3, 36], [3.67, 38]];
      for (const [p, note] of riff) pince(at(p), note, 0.9, 1, 0.9);
      if (m % 2) for (const p of [0, 1.5, 2.5]) kick(at(p), 0.5);
    } else if (style === "dub") {
      for (const p of [0, 2]) kick(at(p), 1); caisse(at(3), 0.3);
      for (let h = 0; h < 8; h++) charley(at(h / 2 + 0.03), 0.06);
      // skank : accord bref sur les contretemps, avec écho
      for (const p of [0.5, 1.5, 2.5, 3.5]) for (const [d, g] of [[0, 0.22], [0.75, 0.1], [1.5, 0.05]]) for (const note of [62, 65, 69]) { const f = hz(note); add(at(p + d), (t) => t > 0.12 ? null : (((t * f) % 1) < 0.5 ? 1 : -1) * Math.exp(-t * 30) * g * 0.35); }
      const ligne = [[0, 38, 1.4], [1.5, 41, 0.5], [2, 43, 0.9], [3, 45, 0.5], [3.5, 41, 0.5]];
      for (const [p, note, d] of ligne) basse(at(p), note, d * temps, 0.75, 0.03);
    } else if (style === "hiphop") {
      for (const p of [0, 0.75, 2.25, 2.5]) kick(at(p), 0.95); for (const p of [1, 3]) caisse(at(p), 0.5);
      for (let h = 0; h < 8; h++) charley(at(h / 2 + (h % 2 ? 0.06 : 0)), h % 2 ? 0.07 : 0.11);
      // échantillon « oud » découpé, en boucle
      for (const [p, note] of [[0, 62], [0.5, 63], [1, 66], [2, 67], [2.5, 66], [3, 63]]) pince(at(p), note, 0.35, 0.2, 0.6);
      basse(at(0), 38, temps * 1.5, 0.6); basse(at(2.25), 39, temps, 0.6);
    } else if (style === "chaabi") {
      const motif = [[0, "d"], [0.5, "t"], [1, "t"], [1.5, "d"], [2, "d"], [2.5, "t"], [3, "t"], [3.25, "k"], [3.5, "t"], [3.75, "k"]];
      for (const [p, k] of motif) derb(at(p), k);
      for (let h = 0; h < 4; h++) kick(at(h), 0.45);
      // mélodie de « violon » (scie douce), gamme hijaz
      const mel = [62, 63, 66, 67, 69, 67, 66, 63];
      mel.forEach((note, i) => { const f = hz(note + (m % 2 ? 0 : 12)), t0 = at(i / 2); let y = 0; add(t0, (t) => { if (t > temps * 0.48) return null; const vib = 1 + Math.sin(t * 34) * 0.006; const s = ((t * f * vib) % 1) * 2 - 1; y += (s - y) * 0.12; return y * 0.16 * Math.min(1, t * 40); }); });
      basse(at(0), 38, temps, 0.5); basse(at(2), 43, temps, 0.5);
    } else {
      // acid : grosse caisse à chaque temps + basse qui couine (filtre résonant)
      for (let h = 0; h < 4; h++) { kick(at(h), 1); charley(at(h + 0.5), 0.14); }
      caisse(at(1), 0.2); caisse(at(3), 0.2);
      const seq = [38, 38, 50, 38, 41, 38, 51, 43, 38, 50, 38, 45, 38, 41, 50, 39];
      seq.forEach((note, i) => {
        const f = hz(note), t0 = at(i / 4); let lp = 0, bp = 0; const cut = 0.05 + 0.25 * (0.5 + 0.5 * Math.sin((m * 16 + i) * 0.4));
        add(t0, (t) => { if (t > temps / 4 * 0.9) return null; const s = ((t * f) % 1) * 2 - 1; const c = cut * Math.exp(-t * 18) + 0.03; lp += c * bp; const hp = s - lp - bp * 0.25; bp += c * hp; return Math.tanh(lp * 2.5) * 0.35; });
      });
      if (m % 2) for (const [p, note] of [[0, 74], [0.75, 75], [1.5, 78], [3, 74]]) pince(at(p), note, 0.25, 0, 0.5);
    }
  }
  let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(b[i]));
  for (let i = 0; i < n; i++) b[i] = Math.tanh((b[i] / max) * 1.4) * 0.8;
  return b;
}

// caquètement de poule : « pok-pok-podêêk »
export function caquet(sr) {
  const n = Math.round(sr * 0.75), b = new Float32Array(n);
  const notes = [[0, 0.07, 620, 700], [0.12, 0.07, 640, 720], [0.26, 0.38, 780, 1250]];
  for (const [t0, d, f0, f1] of notes) {
    let ph = 0; const i0 = Math.round(t0 * sr);
    for (let i = 0; i < d * sr && i0 + i < n; i++) {
      const t = i / sr, u = t / d, f = f0 + (f1 - f0) * Math.sin(u * Math.PI * 0.8);
      ph += f / sr;
      const env = Math.min(1, t * 120) * Math.pow(1 - u, 0.6);
      const s = (ph % 1 < 0.3 ? 1 : -0.4) * 0.5 + Math.sin(ph * 2 * Math.PI * 2) * 0.3 + alea() * 0.25;
      b[i0 + i] += s * env * 0.45;
    }
  }
  return b;
}
