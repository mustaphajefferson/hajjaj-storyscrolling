/* L'accueil : le rideau de fer d'une boutique du souk, fermé devant l'entrée de la ruelle. Les rangées
   d'objets (les bandes de goat) sont peintes dessus, sur la tôle ondulée, avec l'usure et la rouille.
   Un fil de lumière passe dessous (la ruelle est derrière). La molette le soulève un peu (on jette un
   œil), il retombe ; au-delà d'un seuil, ou au clic, il remonte d'un coup dans son coffre en
   claquant, et on entre. Même scène que la ruelle : aucun calque, aucune coupure. */
import * as THREE from "three";
import { audio, estMuet } from "./musique.js?v=40";
import { enduit, paves } from "./medina-textures.js?v=40";
import { tole as sonTole } from "./sons.js?v=40";

const R = (n, w, h) => ({ src: `assets/home/rangee-${n}.webp`, r: w / h });
const BANDES = [
  R("harira", 1110, 252), R("billie-eilish", 473, 92), R("caravane", 502, 69), R("keziah-jones", 472, 93),
  R("souad-massi", 469, 92), R("tbel", 516, 59), R("lee-scratch-perry", 492, 82), R("maia-barouh", 486, 82),
  R("kente", 491, 78), R("tierra-whack", 722, 82), R("yakut", 472, 93),
];

export const Z_ACCUEIL = 12.3;           // la caméra, devant la boutique
const Z_R = 8.45, SW = 7.0, SH = 9.0;     // rideau : position, largeur, hauteur (il monte hors de l'écran, dans le noir)
const LEVE = 3.7;                          // de combien il remonte à l'ouverture (assez pour passer dessous)
const NOIR0 = 2.7, NOIR1 = 4.3;            // entre ces hauteurs (m), tout se fond dans le noir

function texRideau() {
  // la tôle de goat (photo de rideau galvanisé), répétée en hauteur ; une rangée d'objets peinte sur
  // chaque lame, calée entre ses plis : les traits sombres tombent entre les rangées, jamais dedans
  const W = 2048, H = Math.round(W * SH / SW);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const images = BANDES.map(() => null); let tole = null;
  const TP = 477, NP = 5, pas = TP / NP;     // l'image de tôle fait 5 lames
  let alea = 7; const r = () => ((alea = (alea * 16807) % 2147483647) / 2147483647);
  function dessiner() {
    alea = 7;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#a9a7a3"; ctx.fillRect(0, 0, W, H);
    // lames comptées depuis le bas (le bas du rideau tombe juste sur un pli)
    const n = Math.ceil(H / pas);
    for (let i = 0; i < n; i++) {
      const k = (i * 7) % BANDES.length, im = images[k];
      const y = H - (i + 1) * pas;
      if (!im || y + pas < H * (1 - NOIR1 / SH)) continue;
      const hR = pas * 0.8, tw = hR * BANDES[k].r * 0.98, dx = -r() * tw;
      for (let x = dx; x < W; x += tw) ctx.drawImage(im, x, y + pas * 0.12, tw, hR);
    }
    // peint sur la tôle : on multiplie par la photo de la tôle (grain, plis, traits sombres)
    if (tole) { ctx.globalCompositeOperation = "multiply"; for (let y = H - TP; y > -TP; y -= TP) ctx.drawImage(tole, 0, y, W, TP); ctx.globalCompositeOperation = "source-over"; }
    // une peinture un peu passée, des coulures de rouille, de la saleté en bas
    ctx.fillStyle = "rgba(40,36,30,.12)"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) {
      const x = r() * W, y = H * (1 - NOIR1 / SH) + r() * H * (NOIR1 / SH) * 0.9, l = 30 + r() * 160;
      const g = ctx.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, "rgba(120,56,20,.45)"); g.addColorStop(1, "rgba(120,56,20,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, 3 + r() * 6, l);
    }
    let g = ctx.createLinearGradient(0, H * 0.9, 0, H); g.addColorStop(0, "rgba(30,22,14,0)"); g.addColorStop(1, "rgba(30,22,14,.5)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // vers le haut, tout se fond dans le noir
    const yN = (h) => H * (1 - h / SH);
    g = ctx.createLinearGradient(0, yN(NOIR0), 0, yN(NOIR1)); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = g; ctx.fillRect(0, yN(NOIR1), W, yN(NOIR0) - yN(NOIR1)); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, yN(NOIR1));
    // la barre basse et sa serrure
    ctx.fillStyle = "#3a3632"; ctx.fillRect(0, H - 22, W, 22);
    ctx.fillStyle = "#8a7a5a"; ctx.fillRect(W / 2 - 34, H - 62, 68, 52); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(W / 2, H - 38, 9, 0, 7); ctx.fill();
    tex.needsUpdate = true;
  }
  dessiner();
  const tl = new Image(); tl.onload = () => { tole = tl; dessiner(); }; tl.src = "assets/home/tole.webp";
  BANDES.forEach((b, k) => { const im = new Image(); im.onload = () => { images[k] = im; dessiner(); }; im.src = b.src; });
  return tex;
}
// relief des lames (tôle ondulée)
function normalesLames() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const ctx = c.getContext("2d");
  for (let y = 0; y < 256; y++) { const p = Math.sin((y / 256) * Math.PI * 2 * 4); const ny = p * 0.55; ctx.fillStyle = `rgb(128,${Math.round((ny * 0.5 + 0.5) * 255)},${Math.round(Math.sqrt(1 - ny * ny) * 255)})`; ctx.fillRect(0, y, 4, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, SH / (SW * 477 / 5 / 2048) / 4); return t;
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
    map: texRideau(), normalMap: normalesLames(), normalScale: new THREE.Vector2(0.4, 0.4), metalness: 0.35, roughness: 0.6, clippingPlanes: [coupe],
  }));
  tole.position.set(0, SH / 2, Z_R); g.add(tole);
  // la façade de la boutique autour : mur chaulé au-dessus et sur les côtés, coffre, rails
  const e = enduit(1);
  const mur = new THREE.MeshStandardMaterial({ map: e.map, normalMap: e.normalMap, color: 0x9a8a78, roughness: 0.95 });
  for (const s of [-1, 1]) { const cote = new THREE.Mesh(new THREE.PlaneGeometry(4, SH), mur); cote.position.set(s * (SW / 2 + 2), SH / 2, Z_R + 0.05); g.add(cote); }
  // au-dessus, tout se fond dans le noir (façade comprise) : on ne voit pas où le rideau s'arrête
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(SW + 8, SH), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: (() => {
    const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d");
    const gr = x.createLinearGradient(0, 256 * (1 - NOIR1 / SH), 0, 256 * (1 - NOIR0 / SH)); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })() }));
  voile.position.set(0, SH / 2, Z_R + 0.2); voile.renderOrder = 5; g.add(voile);
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a4744, metalness: 0.6, roughness: 0.5 });
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, SH, 0.14), metal); rail.position.set(s * (SW / 2 + 0.02), SH / 2, Z_R + 0.03); g.add(rail); }
  // le sol devant la boutique : celui de la ruelle (bassin + pavés, prolongés dans medina.js et water.js) ;
  // ici, seulement les pavés au-delà des murs de la ruelle, avec le même réglage
  const p = paves(); p.map.wrapS = p.map.wrapT = p.normalMap.wrapS = p.normalMap.wrapT = THREE.RepeatWrapping; p.map.repeat.set(4 / 1.6, 11 / 1.6); p.normalMap.repeat.copy(p.map.repeat);
  const matSol = new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normalMap, roughness: 0.8, color: 0xb0a898 });
  for (const s of [-1, 1]) { const sol = new THREE.Mesh(new THREE.PlaneGeometry(4, 11), matSol); sol.rotation.x = -Math.PI / 2; sol.position.set(s * (SW / 2 + 2), 0, Z_R + 5.4); g.add(sol); }
  // un fil de lumière chaude passe sous le rideau, et s'étale sur les pavés
  const fil = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.1, 0.014), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.58, 0.3), toneMapped: false, transparent: true }));
  fil.position.set(0, 0.015, Z_R + 0.02); g.add(fil);
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(SW, 1.6), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,190,110,.55)"); gr.addColorStop(1, "rgba(255,190,110,0)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 64); const t = new THREE.CanvasTexture(c); return t; })(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  flaque.rotation.x = -Math.PI / 2; flaque.position.set(0, 0.01, Z_R + 0.8); g.add(flaque);
  // une applique au-dessus de la boutique, qui éclaire le rideau (halo chaud, pénombre autour)
  const spot = new THREE.SpotLight(0xffcf98, 0, 0, 0.75, 0.85, 1.5);
  spot.position.set(0, 4.7, Z_R + 1.2); spot.target.position.set(0, 1.9, Z_R); g.add(spot, spot.target);
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.4), toneMapped: false }));
  ampoule.position.copy(spot.position); g.add(ampoule);

  let leve = 0, cibleLeve = 0, ouvert = -1, allume = 0, survol = 0, gresil = 0;
  const maintenant = () => performance.now() / 1000;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // la molette soulève un peu le rideau ; assez haut, il part tout seul
  addEventListener("wheel", (ev) => {
    if (ouvert >= 0) return;
    cibleLeve = Math.min(0.4, cibleLeve + Math.max(0, ev.deltaY) * 0.0006);
    sonTole(0.9);
    if (cibleLeve > 0.3) onOuvrir?.();
  }, { passive: true });

  function maj(dt, t, camZ) {
    allume = Math.min(1, allume + dt * 0.7);
    gresil = Math.random() < 0.006 ? 0.25 : Math.max(0, gresil - dt);
    const vacille = gresil > 0 && Math.random() < 0.5 ? 0.35 : 1;
    const ok = ouvert >= 0 ? THREE.MathUtils.smoothstep(maintenant() - ouvert, 0, 2.8) : 0;
    spot.intensity = 16 * allume * vacille * (1 - ok * 0.6); ampoule.material.color.setRGB(3 * vacille, 2.3 * vacille, 1.4 * vacille);
    let y;
    if (ouvert >= 0) {
      const k = THREE.MathUtils.clamp((maintenant() - ouvert) / 2.4, 0, 1);
      y = THREE.MathUtils.lerp(leve * 3.45, LEVE, ease(k));
      tole.position.x = k < 1 ? Math.sin(maintenant() * 60) * 0.006 * (1 - k) : 0;
    } else {
      cibleLeve = Math.max(0, cibleLeve - dt * 0.18);                 // retombe tout seul
      leve += (cibleLeve - leve) * (1 - Math.exp(-dt * 6));
      y = leve * 3.45;
      tole.position.x = survol > 0 ? Math.sin(maintenant() * 40) * 0.004 * survol : 0;
      survol = Math.max(0, survol - dt * 2);
    }
    tole.position.y = SH / 2 + y;
    // plus il est levé, plus la lumière de la ruelle passe dessous
    const passe = Math.min(1, y);
    voile.material.opacity = 1 - ok;
    const h = Math.min(y, 0.45);                                        // la fente lumineuse s'élargit un peu, puis s'efface
    fil.position.y = 0.015 + h * 0.5; fil.scale.y = 1 + h * 12; fil.material.opacity = Math.max(0, 1 - passe) * 0.5;
    fil.visible = fil.material.opacity > 0.01;
    const ok2 = ouvert >= 0 ? THREE.MathUtils.smoothstep(maintenant() - ouvert, 0.3, 2.2) : 0;
    flaque.material.opacity = passe * 0.15 * (1 - ok2); flaque.visible = flaque.material.opacity > 0.005; flaque.scale.y = 1 + passe * 0.6;
  }
  return {
    maj, tole,
    secouer() { if (ouvert < 0) { if (survol < 0.5) sonTole(0.4); survol = 1; } },
    ouvrir() { if (ouvert >= 0) return; ouvert = maintenant(); bruitRideau(2.3); },
  };
}
