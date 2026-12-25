/* Tablettes (iPad…) : Safari y coupe la page si elle prend trop de mémoire. On y dessine donc les
   textures peintes en code (textes au mur, titres, murs de la médina, tissus) en plus petit.
   Ordinateur : rien ne change. ?leger dans l'adresse force ce mode (tests). */
export const LEGER = matchMedia("(pointer: coarse)").matches
  || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))
  || /[?&]leger\b/.test(location.search);

// copie réduite d'un canvas déjà peint (l'original peut alors être libéré)
export function reduire(c, f = 0.5) {
  const r = document.createElement("canvas");
  r.width = Math.max(1, Math.round(c.width * f)); r.height = Math.max(1, Math.round(c.height * f));
  const x = r.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, r.width, r.height);
  c.width = c.height = 1;            // libère tout de suite la mémoire de l'original
  return r;
}

// tablette : une fois la texture envoyée à la carte graphique, on vide son canvas (il ne sert plus).
// Seulement pour les textures qui ne sont jamais redessinées ensuite.
export function liberer(t) {
  if (!LEGER) return t;
  t.onUpdate = () => { const im = t.image; if (im && im.getContext) im.width = im.height = 1; t.onUpdate = null; };
  return t;
}
