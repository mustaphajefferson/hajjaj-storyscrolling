/* Textures générées en code (aucun fichier à charger) : murs à panneaux, parquet, halo de lampe. */
import * as THREE from "three";
import { LEGER, liberer } from "./qualite.js?v=63";

function toile(w, h, dessin) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  dessin(c.getContext("2d"), w, h);
  return c;
}

// Bruit léger pour donner de la matière
function grain(ctx, w, h, force, n = 9000) {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * force})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

// Mur : panneaux verticaux bleu nuit avec rainures, légère variation
export function textureMur(renderer) {
  const c = toile(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#34405f"; ctx.fillRect(0, 0, w, h);
    const panneaux = 4, pw = w / panneaux;
    for (let i = 0; i < panneaux; i++) {
      const g = ctx.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
      const t = 0.03 * (i % 2);
      g.addColorStop(0, `rgba(255,255,255,${0.035 + t})`); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,0.08)");
      ctx.fillStyle = g; ctx.fillRect(i * pw, 0, pw, h);
      // rainure
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(i * pw, 0, 4, h);
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(i * pw + 4, 0, 2, h);
    }
    // le haut du mur se perd dans l'ombre, le bas aussi un peu
    const v = ctx.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "rgba(2,2,6,1)"); v.addColorStop(0.3, "rgba(2,2,6,0.85)"); v.addColorStop(0.5, "rgba(2,2,6,0.15)"); v.addColorStop(0.7, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,2,6,0.3)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    grain(ctx, w, h, 0.05, 14000);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// Parquet : lames dans le sens du couloir
export function textureParquet(renderer) {
  const c = toile(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#5a3a22"; ctx.fillRect(0, 0, w, h);
    const lames = 4, lw = w / lames;
    for (let i = 0; i < lames; i++) {
      let y = -Math.random() * 400;
      while (y < h) {
        const lh = 260 + Math.random() * 300;
        const l = 0.75 + Math.random() * 0.4;
        ctx.fillStyle = `rgb(${Math.round(92 * l)},${Math.round(66 * l)},${Math.round(46 * l)})`;
        ctx.fillRect(i * lw, y, lw, lh);
        // veines
        for (let k = 0; k < 14; k++) {
          ctx.strokeStyle = `rgba(40,22,10,${0.06 + Math.random() * 0.1})`; ctx.lineWidth = 1 + Math.random() * 2;
          ctx.beginPath(); const x0 = i * lw + Math.random() * lw;
          ctx.moveTo(x0, y); ctx.bezierCurveTo(x0 + 6, y + lh * 0.3, x0 - 6, y + lh * 0.6, x0 + 3, y + lh); ctx.stroke();
        }
        ctx.fillStyle = "rgba(20,10,4,0.8)"; ctx.fillRect(i * lw, y, lw, 3);
        y += lh;
      }
      ctx.fillStyle = "rgba(20,10,4,0.85)"; ctx.fillRect(i * lw, 0, 3, h);
    }
    grain(ctx, w, h, 0.06, 8000);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// Halo doux (particules, lampes)
export function textureHalo() {
  const c = toile(128, 128, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  });
  return new THREE.CanvasTexture(c);
}

// Texte sur une texture (étiquettes, sous-titres). Renvoie { texture, ratio }.
export function textureTexte(lignes, { police = "Manrope", taille = 64, poids = 400, couleur = "#d9d4ca", interligne = 1.3, espacement = 0, largeurMax = 2048 } = {}) {
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  const font = `${poids} ${taille}px "${police}"`;
  ctx.font = font;
  const w = Math.min(largeurMax, Math.ceil(Math.max(...lignes.map((l) => ctx.measureText(l).width + espacement * l.length))) + taille);
  const h = Math.ceil(lignes.length * taille * interligne + taille * 0.6);
  c.width = w; c.height = h;
  ctx.font = font; ctx.fillStyle = couleur; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) ctx.letterSpacing = espacement + "px";
  lignes.forEach((l, i) => ctx.fillText(l, w / 2, taille * 0.3 + taille * interligne * (i + 0.5)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { texture: t, ratio: w / h };
}

// Bloc de texte mis en page (pour les textes écrits sur le mur). items : [{ texte, police, taille, poids, couleur, interligne, apres, majuscules, lettrine }]
// largeur en px ; renvoie { texture, ratio }.
export function textureBloc(items, largeur = 900) {
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  // pas de lettrine sur un chiffre ou une ponctuation (« 1973 » avec un 1 géant, c'était laid)
  items = items.map((it) => (it.lettrine && !/^[A-Za-zÀ-ÖØ-öø-ÿ]/.test(it.texte) ? { ...it, lettrine: false } : it));
  const lignesDe = (it) => {
    ctx.font = `${it.poids || 400} ${it.taille}px "${it.police || "Manrope"}"`;
    const mots = (it.majuscules ? it.texte.toUpperCase() : it.texte).split(" ");
    const out = []; let l = "", retrait = it.lettrine ? it.taille * 2.6 : 0, n = 0;
    for (const m of mots) {
      const essai = l ? l + " " + m : m;
      const max = largeur - (n < 2 ? retrait : 0);
      if (ctx.measureText(essai).width > max && l) { out.push(l); l = m; n++; } else l = essai;
    }
    out.push(l); return out;
  };
  let h = 0; const plan = [];
  for (const it of items) { const ls = lignesDe(it); const lh = it.taille * (it.interligne || 1.35); plan.push({ it, ls, lh }); h += ls.length * lh + (it.apres || 0); }
  // dessiné en double résolution : le texte reste net quand on s'approche du mur
  const E = LEGER ? 1 : 2;           // tablette : simple résolution (mémoire)
  c.width = largeur * E; c.height = Math.ceil(h + 10) * E; ctx.scale(E, E);
  // une ombre douce autour des lettres : le texte se lit aussi bien sur un mur éclairé que dans la pénombre
  ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 16;
  let y = 0;
  const lignes = [];      // pour l'animation d'écriture : chaque ligne (y0, y1, largeur)
  for (const { it, ls, lh } of plan) {
    ctx.font = `${it.poids || 400} ${it.taille}px "${it.police || "Manrope"}"`; ctx.fillStyle = it.couleur || "#d9d4ca"; ctx.textBaseline = "top";
    ls.forEach((l, i) => {
      let x = 0;
      if (it.lettrine && i === 0) {
        const L = l[0]; l = l.slice(1);
        ctx.save(); ctx.font = `400 ${it.taille * 2.6}px "Alfa Slab One"`; ctx.fillText(L, 0, y - it.taille * 0.35); ctx.restore();
      }
      if (it.lettrine && i < 2) x = it.taille * 2.6;
      ctx.fillText(l, x, y + (lh - it.taille) / 2);
      lignes.push([y, y + lh, Math.max(40, x + ctx.measureText(l).width)]);
      y += lh;
    });
    y += it.apres || 0;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // ordre d'écriture : pour chaque rangée de pixels, quand sa ligne commence (R) et combien elle dure (G),
  // proportionnellement à la longueur de la ligne ; B = fin de la ligne (en fraction de largeur)
  const total = lignes.reduce((s, l) => s + l[2], 0);
  const H = c.height / E, data = new Uint8Array(H * 4).fill(255);
  let acc = 0;
  for (const [y0, y1, w] of lignes) {
    for (let r = Math.floor(y0); r < Math.min(H, Math.ceil(y1)); r++) {
      const ligne = H - 1 - r;                     // la texture est retournée (v vers le haut)
      data[ligne * 4] = Math.round((acc / total) * 255); data[ligne * 4 + 1] = Math.max(1, Math.round((w / total) * 255)); data[ligne * 4 + 2] = Math.round((w / largeur) * 255);
    }
    acc += w;
  }
  const ordre = new THREE.DataTexture(data, 1, H); ordre.magFilter = THREE.NearestFilter; ordre.needsUpdate = true;
  const ratio = c.width / c.height; liberer(t);
  return { texture: t, ratio, ordre };
}
