/* =========================================================================
   CONTENU — tout ce que goat remplacera : œuvres, titres, textes, ordre du parcours.
   Les images sont provisoires (dossier de presse de l'expo, © Hassan Hajjaj).
   ========================================================================= */

// Dimensions du couloir (mètres ; la caméra est à hauteur d'œil, 1,62 m) et le long du couloir (z vers -z)
export const COULOIR = {
  largeur: 7,          // mur à mur
  eau: 4.4,            // largeur du bassin central
  hauteur: 7,
  debut: 8,            // z de l'entrée
  porte: -110,         // z du mur du fond (placeholder à la place du rideau)
  fin: -124,           // fond de la pièce lumineuse derrière
};

// 1. Quatre œuvres (deux paires)
export const PAIRES = [
  { z: -6,  g: { img: "keziah-jones", titre: "Keziah Jones", date: "2011/1432" },
            d: { img: "rachid-taha", titre: "Rachid Taha", date: "2011/1432" } },
  { z: -16, g: { img: "mariam-amadou", titre: "Mariam & Amadou", date: "2017/1438" },
            d: { img: "souad-massi", titre: "Souad Massi", date: "2018/1440" } },
];

// 2. Après « Andy Wahloo » : le fil à linge (4 bandes à tirer) et les objets à tester
export const FIL = { z: -40, cote: -1, bandes: ["rouge", "wax", "natte", "kente"] };
export const MOTO = { z: -40, cote: 1 };          // Motobécane sur socle tournant (à tester)
export const LUNETTES = { z: -50, cote: -1 };     // présentoir de lunettes : on en met une, la vue se teinte (à tester)
export const GUEMBRI = { z: -50, cote: 1 };       // guembri + qraqeb à jouer (à tester)

// 3. Après « Un studio dans la rue »
export const SALON = { z: -73, cote: -1 };        // salon marocain pop + néon (à tester)
export const VINYLE = { z: -73, cote: 1 };        // platine + bac de disques à choisir
export const ETAGERE = { z: -86, cote: -1 };      // étagère de pots (physique)
export const BABOUCHES = { z: -86, cote: 1 };     // mur de babouches, chaussettes à pois, chapeau (à tester)

// Titres : une ligne en darija (arabe), une ligne en français, un sous-titre.
export const TITRES = [
  { z: -28, ar: "عندي والو", fr: "ANDY WAHLOO.", sous: "« Je n'ai rien du tout », en darija" },
  { z: -62, ar: "ستوديو فالزنقة", fr: "UN STUDIO DANS LA RUE.", sous: "Natte · caisses · canettes · Marrakech" },
  { z: -98, ar: "النجوم ديالي", fr: "MES ROCK STARS.", sous: "Londres · Marrakech · Paris" },
];

// Chapitres de la barre du haut (actif selon la position dans le couloir)
export const CHAPITRES = [
  { nom: "Galerie", z: 8 },
  { nom: "Andy Wahloo", z: -32 },
  { nom: "Le studio", z: -66 },
];

// Texte provisoire écrit sur le mur à côté d'une œuvre quand on s'en approche
export const TEXTE_OEUVRE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
