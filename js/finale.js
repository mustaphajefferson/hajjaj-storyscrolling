/* La fin : derrière la porte, le mur de rangées d'objets du tout premier accueil (les bandes de goat :
   boîtes de thé, canettes, conserves…). Chaque rangée défile en sens inverse de ses voisines, à sa
   vitesse ; la molette et la souris les emballent. Au centre, le panneau « Réserver ».
   Ne tourne que quand la fin est visible (une seule boucle, rien que des transform). */
import { clic, survol, mouvement } from "./sons.js?v=53";
let dernierMvt = 0;

const R = (n, w, h) => ({ src: `assets/home/rangee-${n}.webp`, w, h });
const RANGEES = [
  R("harira", 1110, 252), R("billie-eilish", 473, 92), R("caravane", 502, 69), R("keziah-jones", 472, 93),
  R("souad-massi", 469, 92), R("tbel", 516, 59), R("lee-scratch-perry", 492, 82), R("maia-barouh", 486, 82),
  R("kente", 491, 78), R("tierra-whack", 722, 82), R("yakut", 472, 93),
];

export function monterFin() {
  const fin = document.getElementById("fin");
  const mur = document.createElement("div"); mur.className = "fin-mur"; mur.setAttribute("aria-hidden", "true");
  const nuit = document.createElement("div"); nuit.className = "fin-nuit"; nuit.setAttribute("aria-hidden", "true");
  // la lumière de la porte (la même que .eclat) : la fin apparaît DANS cette lumière, qui baisse
  // doucement comme des yeux qui s'habituent, et laisse voir le mur de rangées
  const lumiere = document.createElement("div"); lumiere.className = "fin-lumiere"; lumiere.setAttribute("aria-hidden", "true");
  fin.prepend(mur, nuit);
  // le panneau : tout le texte de la fin, regroupé
  const panneau = document.createElement("div"); panneau.className = "fin-panneau";
  for (const c of [...fin.children]) if (c !== mur && c !== nuit) panneau.appendChild(c);
  fin.appendChild(panneau); fin.prepend(lumiere);
  const cta = panneau.querySelector(".fin-cta");
  cta.addEventListener("pointerenter", () => survol());
  cta.addEventListener("click", () => clic());

  let rangees = [];
  function construire() {
    mur.innerHTML = "";
    const H = Math.round(Math.max(innerHeight / 14, 46));
    const n = Math.ceil(innerHeight / H) + 1;
    const anciennes = rangees; rangees = [];
    for (let i = 0; i < n; i++) {
      const src = RANGEES[(i * 7) % RANGEES.length];
      const tuile = H * src.w / src.h, copies = Math.ceil(innerWidth / tuile) + 2;
      const r = document.createElement("div"); r.className = "fin-rangee"; r.style.height = H + "px";
      const b = document.createElement("div"); b.className = "fin-bande";
      b.style.width = tuile * copies + "px"; b.style.backgroundImage = `url(${src.src})`; b.style.backgroundSize = `${tuile}px ${H}px`;
      r.appendChild(b); mur.appendChild(r);
      rangees.push({ b, r, sens: i % 2 ? 1 : -1, tuile, vitesse: 16 + ((i * 37) % 7) * 7, x: anciennes[i]?.x ?? -Math.random() * tuile });
    }
  }
  construire();
  addEventListener("resize", () => construire());

  let boost = 0, actif = false, raf = 0, tp = 0, sx = 0;
  fin.addEventListener("wheel", (e) => { boost = Math.min(boost + Math.abs(e.deltaY) * 0.02, 14); const t = performance.now(); if (t - dernierMvt > 500) { dernierMvt = t; mouvement(0.7, 0.6); } }, { passive: true });
  fin.addEventListener("pointermove", (e) => { sx = e.clientX / innerWidth - 0.5; boost = Math.min(boost + Math.abs(e.movementX || 0) * 0.01, 8); });
  function boucle(t) {
    const dt = Math.min(0.05, (t - (tp || t)) / 1000); tp = t;
    boost *= Math.exp(-dt * 1.6);
    for (const Rg of rangees) {
      // la souris penche le sens du défilement, comme si on poussait le mur
      Rg.x += Rg.sens * Rg.vitesse * (1 + boost) * (1 + sx * Rg.sens * 0.8) * dt;
      Rg.x = ((Rg.x % Rg.tuile) + Rg.tuile) % Rg.tuile - Rg.tuile;
      Rg.b.style.transform = `translate3d(${Rg.x.toFixed(1)}px,0,0)`;
    }
    if (actif) raf = requestAnimationFrame(boucle);
  }
  // les rangées arrivent par les côtés quand la fin apparaît
  new MutationObserver(() => {
    const v = fin.classList.contains("visible");
    if (v && !actif) {
      actif = true; tp = 0; raf = requestAnimationFrame(boucle);
      // les étagères apparaissent par-dessus la lumière, rangée après rangée depuis le centre
      const n = rangees.length, mil = (n - 1) / 2;
      rangees.forEach((Rg, i) => { Rg.r.getAnimations().forEach((a) => a.cancel());
        Rg.r.animate([{ opacity: 0, transform: "scale(1.06)" }, { opacity: 1, transform: "none" }], { duration: 1400, delay: 150 + Math.abs(i - mil) * 110, easing: "cubic-bezier(.3,.6,.2,1)", fill: "backwards" }); });
      nuit.getAnimations().forEach((a) => a.cancel());
      nuit.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, delay: 1100, easing: "ease-in-out", fill: "backwards" });
      boost = 3;                                             // les rangées démarrent vite, puis ralentissent
    } else if (!v && actif) { actif = false; cancelAnimationFrame(raf); }
  }).observe(fin, { attributes: true, attributeFilter: ["class"] });
}
