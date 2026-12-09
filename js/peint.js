/* Outils communs aux installations peintes : textures en canvas, grain, plans découpés,
   squelette de station (groupe collé au mur, lampe, texte écrit au mur), petits sons fabriqués en code. */
import * as THREE from "three";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js?v=41";
import { ajouterLampe } from "./lights.js?v=41";
import { audio } from "./musique.js?v=41";

let graine = 97;
export const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
export const entre = (a, b) => a + alea() * (b - a);

// texture peinte : dessin(ctx, W, H) ; grain léger par défaut (rendu « photo », pas lisse)
export function toile(W, H, dessin, { grainA = 0.06, repete = false } = {}) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  dessin(ctx, W, H);
  if (grainA) grain(ctx, W, H, grainA);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData = { canvas: c, ctx };
  return t;
}
export function grain(ctx, W, H, a = 0.06) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (Math.random() - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
// usure : taches et rayures plus claires/plus sombres
export function usure(ctx, W, H, n = 60, a = 0.12) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = alea() < 0.5 ? `rgba(255,250,235,${a * alea()})` : `rgba(20,10,0,${a * alea()})`;
    ctx.beginPath(); ctx.ellipse(alea() * W, alea() * H, 2 + alea() * W * 0.04, 1 + alea() * H * 0.02, alea() * 3, 0, 7); ctx.fill();
  }
}

// plan texturé (découpé par l'alpha), origine en bas au centre si bas = true
export function plan(w, h, map, { bas = false, double = false, rough = 0.8, alphaTest = 0.5, basic = false, segX = 1, segY = 1 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, segX, segY); if (bas) geo.translate(0, h / 2, 0);
  const opts = { map, transparent: alphaTest === 0, alphaTest, side: double ? THREE.DoubleSide : THREE.FrontSide };
  const mat = basic ? new THREE.MeshBasicMaterial(opts) : new THREE.MeshStandardMaterial({ ...opts, roughness: rough });
  return new THREE.Mesh(geo, mat);
}

// squelette d'une station collée au mur
export function station(scene, S, { type, titre, sous, hauteurVue = 3, interactif = true, cible = [0, 1.4, 0.4], lampe = null, force = 0.6, angle = 0.46, plonge = 0 }) {
  const g = groupeMur(scene, S.cote, S.z);
  const it = { type, ...S, groupe: g, survol: 0, k: 0, hauteurVue, plonge, interactif, titre, sous, cibles: [] };
  it.ajoute = (m, part) => { m.userData = { station: it, part }; it.cibles.push(m); return m; };
  it.cible = new THREE.Object3D(); it.cible.position.set(...cible); g.add(it.cible);
  const [lp, lc] = lampe || [[0, 3.6, 2.2], [cible[0], cible[1] - 0.3, 0.2]];
  it.lampe = ajouterLampe(g, new THREE.Vector3(...lp), new THREE.Vector3(...lc), force, angle);
  it.saisir = () => false; it.glisser = () => {}; it.lacher = () => {};
  it.texte = (txt, largeur, centreY = 1.9) => { it.textes = texteMur(g, txt, largeur, centreY); };
  it.noter = (L) => { it.notes = L.map(([x, y, z, t]) => ({ p: new THREE.Vector3(x, y, z), u: x < 0 ? 0.3 : 0.7, t })); };
  it.base = (dt) => { ecrireTextes(it, dt); it.lampe.bonus = it.survol; };
  return { g, it };
}

/* ---------- sons ---------- */
// petit graphe : source → gain avec enveloppe → sortie
export function note(freq, { type = "sine", duree = 0.6, gain = 0.2, attaque = 0.005, detune = 0, filtre = 0, quand = 0 } = {}) {
  const ctx = audio(), t0 = ctx.currentTime + quand;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  let n = o; if (filtre) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtre; o.connect(f); n = f; }
  n.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + duree + 0.05);
  return { o, g };
}
export function souffle(duree = 0.3, { gain = 0.2, freq = 2000, q = 1, type = "bandpass", quand = 0 } = {}) {
  const ctx = audio(), t0 = ctx.currentTime + quand, n = Math.round(ctx.sampleRate * duree);
  const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  s.connect(f).connect(g).connect(ctx.destination); s.start(t0);
  return { s, f, g };
}
