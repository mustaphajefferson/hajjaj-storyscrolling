/* L'accueil : le rideau de fer d'une boutique du souk, fermé devant l'entrée de la ruelle. Les rangées
   d'objets (les bandes de goat) sont peintes dessus, sur la tôle ondulée, avec l'usure et la rouille.
   Un fil de lumière passe dessous (la ruelle est derrière). La molette le soulève un peu (on jette un
   œil), il retombe ; au-delà d'un seuil, ou au clic, il remonte d'un coup dans son coffre en
   claquant, et on entre. Même scène que la ruelle : aucun calque, aucune coupure. */
import * as THREE from "three";
import { audio, estMuet } from "./musique.js?v=39";
import { enduit, paves } from "./medina-textures.js?v=39";

const R = (n, w, h) => ({ src: `assets/home/rangee-${n}.webp`, r: w / h });
const BANDES = [
  R("harira", 1110, 252), R("billie-eilish", 473, 92), R("caravane", 502, 69), R("keziah-jones", 472, 93),
  R("souad-massi", 469, 92), R("tbel", 516, 59), R("lee-scratch-perry", 492, 82), R("maia-barouh", 486, 82),
  R("kente", 491, 78), R("tierra-whack", 722, 82), R("yakut", 472, 93),
];

export const Z_ACCUEIL = 12.3;           // la caméra, devant la boutique
const Z_R = 8.45, SW = 7.0, SH = 3.45, NL = 13;   // rideau : position, largeur, hauteur, nombre de lames peintes

function texRideau() {
  const W = 2048, H = Math.round(W * SH / SW);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const images = BANDES.map(() => null);
  let alea = 7; const r = () => ((alea = (alea * 16807) % 2147483647) / 2147483647);
  function dessiner() {
    alea = 7;
    ctx.fillStyle = "#6d6a66"; ctx.fillRect(0, 0, W, H);
    // les rangées peintes, une par bande horizontale, décalées les unes des autres
    const hR = H / NL;
    for (let i = 0; i < NL; i++) {
      const k = (i * 7) % BANDES.length, im = images[k];
      if (!im) continue;
      const tw = hR * BANDES[k].r * 0.98, dx = -r() * tw;
      for (let x = dx; x < W; x += tw) ctx.drawImage(im, x, i * hR + hR * 0.04, tw, hR * 0.92);
    }
    // c'est de la peinture sur du métal : un peu passée
    ctx.fillStyle = "rgba(40,36,30,.16)"; ctx.fillRect(0, 0, W, H);
    // les lames de la tôle : un creux sombre et un reflet à chaque pli
    const lame = H / 40;
    for (let y = 0; y < H; y += lame) {
      const g = ctx.createLinearGradient(0, y, 0, y + lame);
      g.addColorStop(0, "rgba(255,250,235,.16)"); g.addColorStop(0.35, "rgba(0,0,0,0)"); g.addColorStop(0.8, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,.42)");
      ctx.fillStyle = g; ctx.fillRect(0, y, W, lame);
    }
    // usure : coulures de rouille, éclats, saleté en bas
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H * 0.9, l = 30 + r() * 160;
      const g = ctx.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, "rgba(120,56,20,.5)"); g.addColorStop(1, "rgba(120,56,20,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, 3 + r() * 7, l);
    }
    for (let i = 0; i < 380; i++) { ctx.fillStyle = r() < 0.5 ? `rgba(160,150,140,${r() * 0.5})` : `rgba(60,30,15,${r() * 0.4})`; ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 1 + r() * 9, 1 + r() * 4, r() * 3, 0, 7); ctx.fill(); }
    const g = ctx.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, "rgba(30,22,14,0)"); g.addColorStop(1, "rgba(30,22,14,.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // la barre basse et sa serrure
    ctx.fillStyle = "#3a3632"; ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = "#8a7a5a"; ctx.fillRect(W / 2 - 40, H - 70, 80, 60); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(W / 2, H - 42, 10, 0, 7); ctx.fill();
    tex.needsUpdate = true;
  }
  dessiner();
  BANDES.forEach((b, k) => { const im = new Image(); im.onload = () => { images[k] = im; dessiner(); }; im.src = b.src; });
  return tex;
}
// relief des lames (tôle ondulée)
function normalesLames() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const ctx = c.getContext("2d");
  for (let y = 0; y < 256; y++) { const p = Math.sin((y / 256) * Math.PI * 2 * 4); const ny = p * 0.55; ctx.fillStyle = `rgb(128,${Math.round((ny * 0.5 + 0.5) * 255)},${Math.round(Math.sqrt(1 - ny * ny) * 255)})`; ctx.fillRect(0, y, 4, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 10); return t;
}

// le bruit du rideau qui remonte : un roulement métallique qui accélère puis claque en haut
function bruitRideau(duree) {
  if (estMuet()) return;
  const a = audio(), t0 = a.currentTime;
  const n = Math.round(a.sampleRate * duree), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, f = 14 + u * 26;                       // cliquetis des lames de plus en plus rapide
    ph += f / a.sampleRate; const clic = Math.pow(1 - (ph % 1), 18);
    d[i] = (Math.random() * 2 - 1) * (0.25 + clic * 0.9) * (u < 0.05 ? u / 0.05 : 1) * (u > 0.9 ? (1 - u) / 0.1 : 1);
  }
  const s = a.createBufferSource(); s.buffer = b;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.7;
  const g = a.createGain(); g.gain.value = 0.16;
  s.connect(f).connect(g).connect(a.destination); s.start(t0);
  // le claquement final, en haut
  const o = a.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(140, t0 + duree); o.frequency.exponentialRampToValueAtTime(55, t0 + duree + 0.25);
  const go = a.createGain(); go.gain.setValueAtTime(0.0001, t0 + duree); go.gain.exponentialRampToValueAtTime(0.35, t0 + duree + 0.01); go.gain.exponentialRampToValueAtTime(0.0001, t0 + duree + 0.4);
  o.connect(go).connect(a.destination); o.start(t0 + duree); o.stop(t0 + duree + 0.45);
}

export function creerRideau(scene, renderer, { onOuvrir } = {}) {
  renderer.localClippingEnabled = true;
  const g = new THREE.Group(); scene.add(g);
  const coupe = new THREE.Plane(new THREE.Vector3(0, -1, 0), SH);      // le rideau disparaît dans son coffre
  const tole = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({
    map: texRideau(), normalMap: normalesLames(), normalScale: new THREE.Vector2(0.9, 0.9), metalness: 0.35, roughness: 0.6, clippingPlanes: [coupe],
  }));
  tole.position.set(0, SH / 2, Z_R); g.add(tole);
  // la façade de la boutique autour : mur chaulé au-dessus et sur les côtés, coffre, rails
  const e = enduit(1);
  const mur = new THREE.MeshStandardMaterial({ map: e.map, normalMap: e.normalMap, color: 0x9a8a78, roughness: 0.95 });
  const dessus = new THREE.Mesh(new THREE.PlaneGeometry(SW + 6, 6), mur); dessus.position.set(0, SH + 3.4, Z_R + 0.05); g.add(dessus);
  for (const s of [-1, 1]) { const cote = new THREE.Mesh(new THREE.PlaneGeometry(3, SH + 0.5), mur); cote.position.set(s * (SW / 2 + 1.5), (SH + 0.5) / 2, Z_R + 0.05); g.add(cote); }
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a4744, metalness: 0.6, roughness: 0.5 });
  const coffre = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.3, 0.42, 0.34), metal); coffre.position.set(0, SH + 0.21, Z_R + 0.12); g.add(coffre);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, SH, 0.14), metal); rail.position.set(s * (SW / 2 + 0.02), SH / 2, Z_R + 0.03); g.add(rail); }
  // le sol devant la boutique
  const p = paves(); p.map.wrapS = p.map.wrapT = p.normalMap.wrapS = p.normalMap.wrapT = THREE.RepeatWrapping; p.map.repeat.set(4, 4); p.normalMap.repeat.set(4, 4);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(SW + 6, 9), new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normalMap, roughness: 0.85 }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, -0.005, Z_R + 4.4); g.add(sol);
  // un fil de lumière chaude passe sous le rideau, et s'étale sur les pavés
  const fil = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.1, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.8), toneMapped: false, transparent: true }));
  fil.position.set(0, 0.015, Z_R + 0.02); g.add(fil);
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(SW, 1.6), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,190,110,.55)"); gr.addColorStop(1, "rgba(255,190,110,0)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 64); const t = new THREE.CanvasTexture(c); return t; })(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  flaque.rotation.x = -Math.PI / 2; flaque.position.set(0, 0.01, Z_R + 0.8); g.add(flaque);
  // une applique au-dessus de la boutique, qui éclaire le rideau (halo chaud, pénombre autour)
  const spot = new THREE.SpotLight(0xffcf98, 0, 0, 0.75, 0.85, 1.5);
  spot.position.set(0, SH + 1.4, Z_R + 1.6); spot.target.position.set(0, SH * 0.42, Z_R); g.add(spot, spot.target);
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.4), toneMapped: false }));
  ampoule.position.copy(spot.position); g.add(ampoule);
  const potence = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.6), metal); potence.position.set(0, SH + 1.48, Z_R + 0.85); g.add(potence);

  let leve = 0, cibleLeve = 0, ouvert = -1, allume = 0, survol = 0, gresil = 0;
  const maintenant = () => performance.now() / 1000;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // la molette soulève un peu le rideau ; assez haut, il part tout seul
  addEventListener("wheel", (ev) => {
    if (ouvert >= 0) return;
    cibleLeve = Math.min(0.4, cibleLeve + Math.max(0, ev.deltaY) * 0.0006);
    if (cibleLeve > 0.3) onOuvrir?.();
  }, { passive: true });

  function maj(dt, t, camZ) {
    allume = Math.min(1, allume + dt * 0.7);
    gresil = Math.random() < 0.006 ? 0.25 : Math.max(0, gresil - dt);
    const vacille = gresil > 0 && Math.random() < 0.5 ? 0.35 : 1;
    const ok = ouvert >= 0 ? THREE.MathUtils.smoothstep(maintenant() - ouvert, 0, 2.8) : 0;
    spot.intensity = 26 * allume * vacille * (1 - ok * 0.6); ampoule.material.color.setRGB(3 * vacille, 2.3 * vacille, 1.4 * vacille);
    let y;
    if (ouvert >= 0) {
      const k = THREE.MathUtils.clamp((maintenant() - ouvert) / 2.4, 0, 1);
      y = THREE.MathUtils.lerp(leve * SH, SH, ease(k));
      tole.position.x = k < 1 ? Math.sin(maintenant() * 60) * 0.006 * (1 - k) : 0;
    } else {
      cibleLeve = Math.max(0, cibleLeve - dt * 0.18);                 // retombe tout seul
      leve += (cibleLeve - leve) * (1 - Math.exp(-dt * 6));
      y = leve * SH;
      tole.position.x = survol > 0 ? Math.sin(maintenant() * 40) * 0.004 * survol : 0;
      survol = Math.max(0, survol - dt * 2);
    }
    tole.position.y = SH / 2 + y;
    // plus il est levé, plus la lumière de la ruelle passe dessous
    const passe = Math.min(1, y / SH * 3);
    const h = Math.min(y, 0.45);                                        // la fente lumineuse s'élargit un peu, puis s'efface
    fil.position.y = 0.015 + h * 0.5; fil.scale.y = 1 + h * 12; fil.material.opacity = Math.max(0, 1 - passe) * 0.8;
    fil.visible = fil.material.opacity > 0.01;
    const ok2 = ouvert >= 0 ? THREE.MathUtils.smoothstep(maintenant() - ouvert, 0.3, 2.2) : 0;
    flaque.material.opacity = (0.7 + passe * 0.3) * (1 - ok2); flaque.scale.y = 1 + passe * 0.6;
  }
  return {
    maj, tole,
    secouer() { if (ouvert < 0) survol = 1; },
    ouvrir() { if (ouvert >= 0) return; ouvert = maintenant(); bruitRideau(2.3); },
  };
}
