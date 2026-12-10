/* Chargement : un ciel entièrement étoilé, qui dérive doucement vers nous.
   Au centre, une constellation dessine peu à peu l'arche de la porte de la médina : c'est la jauge.
   Quand tout est chargé, l'arche s'allume, les étoiles ralentissent, et le ciel se fond dans l'accueil (le lac). */
export function creerIntro(conteneur) {
  const cv = document.createElement("canvas"); cv.className = "intro-ciel";
  conteneur.prepend(cv);
  const ctx = cv.getContext("2d");
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1;
  function taille() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  taille(); addEventListener("resize", taille);

  // étoiles en 3D (x, y dans [-1,1], z profondeur) : projection simple, elles arrivent lentement
  const N = W < 760 ? 900 : 1800;
  const COUL = ["255,244,226", "255,244,226", "255,244,226", "255,214,160", "200,214,255", "255,190,140"];
  const etoiles = [];
  for (let i = 0; i < N; i++) etoiles.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), t: Math.random() * 6.28, v: 0.6 + Math.random() * 2.4, c: COUL[(Math.random() * COUL.length) | 0], r: Math.random() });
  // quelques nébuleuses très douces (chaudes, couleurs de la médina la nuit)
  const nebs = [[0.28, 0.32, "120,60,140"], [0.74, 0.62, "40,70,150"], [0.52, 0.8, "150,80,40"]];
  // étoiles filantes
  const filantes = [];

  // la constellation : l'arche outrepassée de la porte (comme dans la 3D), en points
  const arche = [];
  (function () {
    const n = 30;
    // pied gauche → montée → arc outrepassé (un peu plus qu'un demi-cercle) → descente → pied droit
    arche.push([-0.46, 0.66], [-0.46, 0.42]);
    const a0 = Math.PI - 0.42, a1 = 2 * Math.PI + 0.42;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); arche.push([Math.cos(a) * 0.56, -0.1 + Math.sin(a) * 0.62]); }
    arche.push([0.46, 0.42], [0.46, 0.66]);
    // le pied gauche de l'arc et le haut du montant ne doivent pas faire de crochet : on garde les points dans l'ordre
  })();
  const brillants = new Set([0, 2, 9, 17, 25, 32, arche.length - 1]);

  let cible = 0, aff = 0, fini = false, tFin = 0, vitesse = 1, mx = 0, my = 0, smx = 0, smy = 0;
  const t0 = performance.now(); let tPrec = t0, raf = 0, actif = true;
  addEventListener("pointermove", (e) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; });

  function dessiner(now) {
    if (!actif) return;
    raf = requestAnimationFrame(dessiner);
    const dt = Math.min(0.05, (now - tPrec) / 1000); tPrec = now;
    const t = (now - t0) / 1000;
    // la jauge avance doucement, jamais plus vite que 0,35/s (pour qu'on voie l'arche se dessiner)
    aff += Math.min(Math.max(0, cible - aff), dt * 0.35);
    smx += (mx - smx) * 0.04; smy += (my - smy) * 0.04;
    if (fini) vitesse += (0.15 - vitesse) * dt * 1.2;

    ctx.fillStyle = "#05060d"; ctx.fillRect(0, 0, W, H);
    const cx = W / 2 - smx * 40, cy = H / 2 - smy * 30, F = Math.max(W, H) * 0.55;
    for (const [nx, ny, c] of nebs) {
      const g = ctx.createRadialGradient(W * nx - smx * 15, H * ny - smy * 10, 0, W * nx, H * ny, Math.max(W, H) * 0.45);
      g.addColorStop(0, `rgba(${c},${0.09 + 0.03 * Math.sin(t * 0.3 + nx * 9)})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    // étoiles
    const dz = reduit ? 0 : dt * 0.018 * vitesse;
    for (const s of etoiles) {
      s.z -= dz; if (s.z < 0.02) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; }
      const px = cx + (s.x / s.z) * F * 0.35, py = cy + (s.y / s.z) * F * 0.35;
      if (px < -4 || px > W + 4 || py < -4 || py > H + 4) continue;
      const proche = 1 - s.z;
      const sc = 0.55 + 0.45 * Math.sin(t * s.v + s.t);
      const a = Math.min(1, (0.15 + proche * 0.9) * (0.45 + 0.55 * sc)) * Math.min(1, t * 0.8 + s.r * 0.2);
      const r = 0.35 + proche * proche * 1.6 + (s.r > 0.985 ? 0.8 : 0);
      ctx.fillStyle = `rgba(${s.c},${a})`;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fill();
      if (s.r > 0.985 && proche > 0.4) {      // les plus belles ont une petite croix
        ctx.strokeStyle = `rgba(${s.c},${a * 0.35})`; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(px - r * 5, py); ctx.lineTo(px + r * 5, py); ctx.moveTo(px, py - r * 5); ctx.lineTo(px, py + r * 5); ctx.stroke();
      }
    }

    // étoiles filantes, de temps en temps
    if (!reduit && Math.random() < dt * 0.35) filantes.push({ x: Math.random() * W, y: Math.random() * H * 0.5, vx: -(260 + Math.random() * 300), vy: 120 + Math.random() * 140, v: 1 });
    for (let i = filantes.length - 1; i >= 0; i--) {
      const f = filantes[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.v -= dt * 0.9;
      if (f.v <= 0) { filantes.splice(i, 1); continue; }
      const g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 0.22, f.y - f.vy * 0.22);
      g.addColorStop(0, `rgba(255,240,215,${f.v * 0.8})`); g.addColorStop(1, "rgba(255,240,215,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 0.22, f.y - f.vy * 0.22); ctx.stroke();
    }

    // la constellation de l'arche
    const S = Math.min(W, H) * 0.2, ax = W / 2 + smx * 18, ay = H * 0.44 + smy * 12;
    const P = arche.map(([x, y]) => [ax + x * S, ay + y * S]);
    const nb = aff * (P.length - 1);
    const eclat = fini ? Math.min(1, (now - tFin) / 900) : 0;
    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(255,214,160,${0.42 + eclat * 0.5})`; ctx.lineWidth = 1 + eclat * 0.6;
    ctx.shadowColor = "rgba(255,190,120,.8)"; ctx.shadowBlur = 6 + eclat * 18;
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i <= Math.floor(nb); i++) ctx.lineTo(P[i][0], P[i][1]);
    const k = Math.floor(nb), fr = nb - k;
    if (k >= 0 && k < P.length - 1) ctx.lineTo(P[k][0] + (P[k + 1][0] - P[k][0]) * fr, P[k][1] + (P[k + 1][1] - P[k][1]) * fr);
    ctx.stroke();
    ctx.shadowBlur = 0;
    P.forEach(([x, y], i) => {
      const allume = i <= nb + 0.5;
      const b = brillants.has(i);
      const sc = 0.6 + 0.4 * Math.sin(t * 2.2 + i * 1.7);
      const a = allume ? 0.85 * sc + eclat * 0.15 : 0.12 + 0.08 * sc;
      const r = (b ? 2.2 : 1.2) * (allume ? 1 : 0.7) + eclat * (b ? 1.2 : 0.4);
      if (allume && b) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
        g.addColorStop(0, `rgba(255,220,170,${0.35 * sc + eclat * 0.3})`); g.addColorStop(1, "rgba(255,220,170,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 7, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = `rgba(255,240,215,${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    });
    // une fois l'arche fermée : la lumière derrière la porte, qui grandit
    if (eclat > 0) {
      const g = ctx.createRadialGradient(ax, ay + S * 0.2, 0, ax, ay + S * 0.2, S * (0.6 + eclat * 0.9));
      g.addColorStop(0, `rgba(255,200,130,${0.22 * eclat})`); g.addColorStop(1, "rgba(255,200,130,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  raf = requestAnimationFrame(dessiner);

  return {
    progression(p) { if (Number.isFinite(p)) cible = Math.max(cible, Math.min(1, p)); },
    // attend : au moins 4,5 s de ciel, l'arche dessinée en entier, puis 1,3 s d'éclat
    async terminer() {
      cible = 1;
      const min = reduit ? 0 : 4500;
      await new Promise((r) => { const v = () => (performance.now() - t0 >= min && aff >= 0.999 ? r() : setTimeout(v, 60)); v(); });
      fini = true; tFin = performance.now();
      await new Promise((r) => setTimeout(r, reduit ? 0 : 1300));
    },
    arreter() { setTimeout(() => { actif = false; cancelAnimationFrame(raf); cv.remove(); }, 3200); },
  };
}
