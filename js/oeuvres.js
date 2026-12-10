/* « Toutes les œuvres » : les tirages pincés sur un fil à linge. La molette (ou le doigt) fait glisser
   le fil de gauche à droite ; les tirages se balancent selon la vitesse. Clic = le tirage en grand,
   avec son texte. Pour ceux qui veulent juste voir les photos. Tout en transform (une seule boucle). */
import { OEUVRES } from "./data.js?v=55";

const piste = document.querySelector(".o-piste");
const items = OEUVRES.map((o, i) => {
  const el = document.createElement("button"); el.type = "button"; el.className = "o-tirage";
  el.innerHTML = `<span class="o-pince"></span><span class="o-papier"><img src="assets/oeuvres/${o.img}.jpg" alt="${o.titre}, ${o.date}" loading="lazy" decoding="async"></span><span class="o-legende"><b>${o.titre}</b>${o.date}</span>`;
  el.addEventListener("click", () => ouvrir(o));
  piste.appendChild(el);
  return { el, o, a: 0, v: 0, ph: i * 1.7 };
});

// défilement : vertical → horizontal, amorti
let cible = 0, x = 0, vit = 0, max = 0;
const borner = () => { max = Math.max(0, piste.scrollWidth - innerWidth + 80); cible = Math.min(Math.max(cible, 0), max); };
addEventListener("resize", borner); addEventListener("load", borner); borner();
addEventListener("wheel", (e) => { e.preventDefault(); cible += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 16 : 1); borner(); }, { passive: false });
let tx = null;
addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
addEventListener("touchmove", (e) => { if (tx === null) return; const nx = e.touches[0].clientX; cible += (tx - nx) * 1.4; tx = nx; borner(); }, { passive: true });
addEventListener("touchend", () => (tx = null));
addEventListener("keydown", (e) => { if (e.key === "ArrowRight") cible += 400; if (e.key === "ArrowLeft") cible -= 400; if (e.key === "Escape") fermer(); borner(); });

let prec = performance.now();
function boucle(t) {
  const dt = Math.min(0.05, (t - prec) / 1000); prec = t;
  const xp = x; x += (cible - x) * (1 - Math.exp(-dt * 5));
  vit += ((x - xp) / Math.max(dt, 1e-3) - vit) * (1 - Math.exp(-dt * 8));
  piste.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
  // chaque tirage est un petit pendule poussé par la vitesse du fil (plus une brise au repos)
  for (const I of items) {
    const force = -vit * 0.0016 + Math.sin(t / 1000 * 0.7 + I.ph) * 0.15;
    I.v += (force - I.a * 9) * dt; I.v *= Math.exp(-dt * 2.2); I.a += I.v * dt * 9;
    I.el.style.setProperty("--a", `${(I.a * 6).toFixed(2)}deg`);
  }
  document.querySelector(".o-aide").style.opacity = x > 40 ? 0 : 1;
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// le tirage en grand
const zoom = document.querySelector(".o-zoom"), img = zoom.querySelector("img"), cap = zoom.querySelector("figcaption");
function ouvrir(o) {
  img.src = `assets/oeuvres/${o.img}.jpg`; img.alt = `${o.titre}, ${o.date}`;
  cap.innerHTML = `<small>${o.date}</small><b>${o.titre}</b>${(o.texte || []).map((p) => `<p>${p}</p>`).join("")}<span class="o-fermer">Fermer · Échap</span>`;
  zoom.classList.add("ouvert"); zoom.setAttribute("aria-hidden", "false");
}
function fermer() { zoom.classList.remove("ouvert"); zoom.setAttribute("aria-hidden", "true"); }
zoom.addEventListener("click", fermer);

// retour vers la ruelle : fondu au noir, et on y entre directement (#ruelle, sans l'accueil)
document.querySelector(".o-retour").addEventListener("click", (e) => { e.preventDefault(); const h = e.currentTarget.href; document.body.classList.add("sortie"); setTimeout(() => (location.href = h), 520); });
