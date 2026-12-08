/* Le titre final, avec lequel on joue (proposition).
   « نجوم الروك ديالي » s'écrit de droite à gauche comme une braise, puis MY ROCK STARS en Bodoni.
   Les lettres se soulèvent et se réchauffent sous la souris. Partout où passe la souris, des mots en
   darija s'écrivent (de droite à gauche), brillent, puis brûlent en braises qui montent.
   Un clic : une gerbe de mots autour du clic et une vague dans le titre.
   Un seul canvas 2D, animé seulement quand la fin est visible. */
const MOTS = ["نجوم", "موسيقى", "عندي والو", "مراكش", "لندن", "العرايش", "كناوة", "روك", "صورة", "سوق", "ديالي", "زوين", "يالله", "الحب", "ستوديو", "طرب", "الدار البيضاء", "شعبي"];
const CREME = [239, 228, 210], OR = [255, 196, 92], BRAISE = [255, 92, 24];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function creerFin(section) {
  const cv = section.querySelector("#finToile"), ctx = cv.getContext("2d"), place = section.querySelector(".fin-place");
  let W = 0, H = 0, dpr = 1, lettres = [], zone = null, t0 = 0, actif = false, dernier = 0;
  const souris = { x: -999, y: -999, px: -999, py: -999, dedans: false };
  const mots = [], braises = [];
  let vague = null;     // { x, t }

  function mesurer() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    zone = place.getBoundingClientRect();
    const taille = Math.min(W * 0.08, zone.height * 0.3, 118);
    ctx.font = `400 ${taille}px "Bodoni Moda"`;
    const texte = "MY ROCK STARS", larg = ctx.measureText(texte).width;
    let x = W / 2 - larg / 2; lettres = [];
    for (const ch of texte) { const w = ctx.measureText(ch).width; lettres.push({ ch, x: x + w / 2, w, dy: 0, chaud: 0 }); x += w; }
    lettres.taille = taille; lettres.y = zone.top + zone.height * 0.9;
    lettres.ar = taille * 0.85; lettres.yAr = zone.top + zone.height * 0.32;
  }

  function semer(x, y, n = 1, rayon = 0) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = rayon * (0.6 + Math.random() * 0.6);
      mots.push({ txt: MOTS[(Math.random() * MOTS.length) | 0], x: x + Math.cos(a) * d + (Math.random() - 0.5) * 40, y: y + Math.sin(a) * d + (Math.random() - 0.5) * 30,
        taille: 26 + Math.random() * 40, rot: (Math.random() - 0.5) * 0.3, vie: 0, duree: 2.6 + Math.random() * 1.4, larg: 0 });
    }
    if (mots.length > 60) mots.splice(0, mots.length - 60);
  }

  section.addEventListener("pointermove", (e) => {
    souris.x = e.clientX; souris.y = e.clientY; souris.dedans = true;
    if (Math.hypot(souris.x - souris.px, souris.y - souris.py) > 95 && performance.now() - dernier > 70) { semer(souris.x, souris.y); souris.px = souris.x; souris.py = souris.y; dernier = performance.now(); }
  });
  section.addEventListener("pointerleave", () => (souris.dedans = false));
  cv.addEventListener("click", (e) => { semer(e.clientX, e.clientY, 7, 120); vague = { x: e.clientX, t: 0 }; for (let k = 0; k < 40; k++) braise(e.clientX, e.clientY, 3); });

  function braise(x, y, f = 1) { braises.push({ x, y, vx: (Math.random() - 0.5) * 40 * f, vy: -20 - Math.random() * 60 * f, vie: 0, duree: 0.8 + Math.random() * 1.4, r: 0.8 + Math.random() * 1.8 }); }

  let prec = 0;
  function image(now) {
    if (!actif) return;
    const dt = Math.min(0.05, (now - (prec || now)) / 1000); prec = now;
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    // lueur chaude qui suit la souris
    if (souris.dedans) { const g = ctx.createRadialGradient(souris.x, souris.y, 0, souris.x, souris.y, 340); g.addColorStop(0, "rgba(255,150,60,0.10)"); g.addColorStop(1, "rgba(255,150,60,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

    // les mots en darija : s'écrivent de droite à gauche, brillent, brûlent
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
    for (let i = mots.length - 1; i >= 0; i--) {
      const M = mots[i]; M.vie += dt; const p = M.vie / M.duree;
      if (p >= 1) { mots.splice(i, 1); continue; }
      ctx.font = `400 ${M.taille}px "Rakkas"`; if (!M.larg) M.larg = ctx.measureText(M.txt).width;
      const ecrit = Math.min(1, p / 0.3), brule = Math.max(0, (p - 0.65) / 0.35);
      ctx.save(); ctx.translate(M.x + M.larg / 2, M.y - brule * 18); ctx.rotate(M.rot);
      ctx.beginPath(); ctx.rect(-M.larg * ecrit - 4, -M.taille, M.larg * ecrit + 8, M.taille * 2); ctx.clip();
      const c = mix(OR, BRAISE, brule);
      ctx.shadowColor = rgba(OR, 0.7); ctx.shadowBlur = 8 * (1 - brule);
      ctx.fillStyle = rgba(c, (0.85 - brule * 0.85) * Math.min(1, p * 6));
      ctx.fillText(M.txt, 0, 0);
      ctx.restore();
      if (ecrit < 1 && Math.random() < 0.5) braise(M.x + M.larg / 2 - M.larg * ecrit, M.y + (Math.random() - 0.5) * M.taille * 0.4);
      if (brule > 0 && Math.random() < 0.6) braise(M.x + Math.random() * M.larg, M.y + (Math.random() - 0.5) * M.taille * 0.5);
    }
    ctx.direction = "ltr"; ctx.shadowBlur = 0;

    // titre darija : se dévoile de droite à gauche au début, avec un front de braise
    const rev = Math.min(1, t / 1.8);
    ctx.font = `400 ${lettres.ar}px "Rakkas"`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
    const lAr = ctx.measureText("نجوم الروك ديالي").width;
    ctx.save(); ctx.beginPath(); ctx.rect(W / 2 + lAr / 2 - (lAr + 20) * rev, 0, (lAr + 20) * rev + 10, H); ctx.clip();
    ctx.shadowColor = "rgba(255,170,70,0.55)"; ctx.shadowBlur = 24;
    ctx.fillStyle = rgba(OR, 0.95); ctx.fillText("نجوم الروك ديالي", W / 2, lettres.yAr);
    ctx.restore(); ctx.direction = "ltr";
    if (rev < 1) for (let k = 0; k < 3; k++) braise(W / 2 + lAr / 2 - lAr * rev, lettres.yAr + (Math.random() - 0.5) * lettres.ar * 0.6, 1.5);

    // MY ROCK STARS : chaque lettre se soulève et se réchauffe près de la souris ; vague au clic
    const app = Math.min(1, Math.max(0, (t - 0.9) / 1.2));
    ctx.font = `400 ${lettres.taille}px "Bodoni Moda"`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    if (vague) vague.t += dt;
    for (const [i, L] of lettres.entries()) {
      const d = souris.dedans ? Math.hypot(souris.x - L.x, souris.y - (lettres.y - lettres.taille * 0.35)) : 1e9;
      const pres = Math.exp(-(d * d) / (2 * 140 * 140));
      let cible = -pres * lettres.taille * 0.22;
      if (vague) { const dv = Math.abs(L.x - vague.x) - vague.t * 900; cible += -Math.exp(-(dv * dv) / 9000) * lettres.taille * 0.3 * Math.max(0, 1 - vague.t / 1.4); }
      L.dy += (cible - L.dy) * (1 - Math.exp(-dt * 12));
      L.chaud += (pres - L.chaud) * (1 - Math.exp(-dt * 6));
      const ai = Math.min(1, Math.max(0, app * 1.6 - i * 0.045));
      if (ai <= 0) continue;
      const c = mix(CREME, OR, L.chaud);
      // épaisseur (fausse 3D, comme les titres du couloir) puis face
      for (let k = 5; k >= 1; k--) { ctx.fillStyle = `rgba(${40 + k * 6},${24 + k * 3},${14},${ai})`; ctx.fillText(L.ch, L.x + k * 0.8, lettres.y + L.dy + k * 1.1 + (1 - ai) * 30); }
      ctx.shadowColor = rgba(OR, 0.6 * L.chaud); ctx.shadowBlur = 30 * L.chaud;
      ctx.fillStyle = rgba(c, ai); ctx.fillText(L.ch, L.x, lettres.y + L.dy + (1 - ai) * 30);
      ctx.shadowBlur = 0;
      if (L.chaud > 0.5 && Math.random() < 0.15) braise(L.x + (Math.random() - 0.5) * L.w, lettres.y + L.dy - Math.random() * lettres.taille * 0.7);
    }
    if (vague && vague.t > 1.6) vague = null;

    // braises
    ctx.globalCompositeOperation = "lighter";
    for (let i = braises.length - 1; i >= 0; i--) {
      const B = braises[i]; B.vie += dt; const p = B.vie / B.duree;
      if (p >= 1) { braises.splice(i, 1); continue; }
      B.vy -= 30 * dt; B.vx += (Math.random() - 0.5) * 60 * dt; B.x += B.vx * dt; B.y += B.vy * dt;
      ctx.fillStyle = rgba(mix(OR, BRAISE, p), (1 - p) * (0.6 + Math.random() * 0.4));
      ctx.beginPath(); ctx.arc(B.x, B.y, B.r * (1 - p * 0.5), 0, 7); ctx.fill();
    }
    if (braises.length > 500) braises.splice(0, braises.length - 500);
    ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(image);
  }

  function demarrer() {
    if (actif) return; actif = true; t0 = performance.now(); prec = 0; mots.length = 0; braises.length = 0;
    document.fonts.load('400 100px "Rakkas"', "نجوم").finally(() => { mesurer(); requestAnimationFrame(image); });
  }
  function arreter() { actif = false; }
  new MutationObserver(() => (section.classList.contains("visible") ? demarrer() : arreter())).observe(section, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => actif && mesurer());
  return { demarrer, arreter };
}
