/* L'accueil : un mur fait des rangées d'objets que Hajjaj empile dans ses cadres (boîtes, canettes…).
   Chaque rangée défile en sens inverse de ses voisines, à sa propre vitesse ; la molette les emballe.
   Entrée : les rangées arrivent des côtés. « Commencer l'expérience » : elles filent chacune de leur côté
   et le mur s'ouvre sur la ruelle qui est derrière. Tout en transform (une seule boucle), aucune image lourde.
   RANGEES : les bandes fournies par goat (une image par rangée, qui se répète à l'infini). */
const RANGEES = [
  "assets/home/rangee-harira.webp",
];
const RATIO = 1110 / 252;     // largeur / hauteur d'une tuile (à mettre à jour avec les vraies bandes)

export function monterAccueil({ onMusique } = {}) {
  const el = document.createElement("section");
  el.className = "accueil"; el.setAttribute("aria-label", "Accueil");
  el.innerHTML = `<div class="accueil-mur" aria-hidden="true"></div>
    <div class="accueil-centre">
      <button class="accueil-go" type="button" disabled><span class="accueil-go-txt">Chargement <b>0</b> %</span></button>
      <button class="accueil-musique" type="button"><svg viewBox="0 0 28 18" width="22" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="1" width="26" height="16" rx="2"/><circle cx="9" cy="8" r="2.6"/><circle cx="19" cy="8" r="2.6"/><path d="M7 17l2-4h10l2 4"/></svg>Choisir la musique</button>
    </div>`;
  document.body.appendChild(el);
  const mur = el.querySelector(".accueil-mur"), go = el.querySelector(".accueil-go"), goTxt = el.querySelector(".accueil-go-txt");
  el.querySelector(".accueil-musique").addEventListener("click", (e) => onMusique?.(e.clientX, e.clientY));

  let rangees = [];
  function construire() {
    mur.innerHTML = "";
    const H = Math.round(Math.min(Math.max(innerHeight / 5.2, 110), 230));
    const n = Math.ceil(innerHeight / H) + 1, tuile = H * RATIO;
    const copies = Math.ceil(innerWidth / tuile) + 2;
    const anciennes = rangees;
    rangees = [];
    for (let i = 0; i < n; i++) {
      const r = document.createElement("div"); r.className = "accueil-rangee"; r.style.height = H + "px";
      const b = document.createElement("div"); b.className = "accueil-bande";
      b.style.width = tuile * copies + "px"; b.style.backgroundImage = `url(${RANGEES[i % RANGEES.length]})`; b.style.backgroundSize = `${tuile}px ${H}px`;
      r.appendChild(b); mur.appendChild(r);
      const sens = i % 2 ? 1 : -1;
      rangees.push({ b, r, sens, tuile, vitesse: 18 + ((i * 37) % 5) * 9, x: anciennes[i]?.x ?? -Math.random() * tuile, sortie: 0 });
    }
  }
  construire();
  addEventListener("resize", () => { if (actif) construire(); });

  // entrée : chaque rangée arrive de son côté, en décalé
  rangees.forEach((R, i) => { R.r.animate([{ transform: `translateX(${-R.sens * 110}vw)` }, { transform: "none" }], { duration: 1400, delay: 120 + i * 90, easing: "cubic-bezier(.2,.75,.15,1)", fill: "backwards" }); });

  // la molette emballe le mur
  let boost = 0;
  el.addEventListener("wheel", (e) => { boost = Math.min(boost + Math.abs(e.deltaY) * 0.02, 14); }, { passive: true });

  let actif = true, depart = 0, raf = 0, tPrec = performance.now();
  function boucle(t) {
    const dt = Math.min(0.05, (t - tPrec) / 1000); tPrec = t;
    boost *= Math.exp(-dt * 2.2);
    for (const R of rangees) {
      const v = R.vitesse * (1 + boost) + (depart ? R.sortie * R.sortie * 2200 : 0);
      R.x += R.sens * v * dt;
      if (depart) R.sortie = Math.min(1, R.sortie + dt * (0.45 + R.vitesse / 90));
      // boucle infinie sur la largeur d'une tuile, sauf au départ (la rangée file hors de l'écran)
      const x = depart ? R.x : ((R.x % R.tuile) + R.tuile) % R.tuile - R.tuile;
      R.b.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    }
    if (actif) raf = requestAnimationFrame(boucle);
  }
  raf = requestAnimationFrame(boucle);

  let resoudre;
  const parti = new Promise((r) => (resoudre = r));
  go.addEventListener("click", () => {
    if (depart) return;
    resoudre();
    // on repart de la position affichée (plus de modulo) et chaque rangée file de son côté
    for (const R of rangees) R.x = ((R.x % R.tuile) + R.tuile) % R.tuile - R.tuile;
    depart = 1; el.classList.add("ouvre");
    setTimeout(() => { actif = false; cancelAnimationFrame(raf); el.remove(); }, 3400);
  });

  return {
    progression(p) { goTxt.innerHTML = `Chargement <b>${Math.round(p * 100)}</b> %`; },
    pret() { go.disabled = false; goTxt.textContent = "Commencer l'expérience"; el.classList.add("pret"); },
    parti,      // promesse : on a cliqué sur « Commencer »
  };
}
