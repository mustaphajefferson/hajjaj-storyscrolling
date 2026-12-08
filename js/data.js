/* =========================================================================
   CONTENU — tout ce que goat remplacera : œuvres, titres de chapitres, textes.
   Les images sont provisoires (dossier de presse de l'expo, © Hassan Hajjaj).
   ========================================================================= */

// Dimensions du couloir (en mètres : la caméra est à hauteur d'œil, 1,65 m)
export const COULOIR = {
  largeur: 7,          // mur à mur
  eau: 4.4,            // largeur du bassin central
  hauteur: 6.2,
  debut: 8,            // z de l'entrée (la caméra part de là et avance vers -z)
  fin: -104,           // z du fond (derrière le rideau)
  rideau: -90,         // z du rideau
};

// Les œuvres, par paires (gauche / droite). z = position le long du couloir.
export const PAIRES = [
  { z: -6,  g: { img: "keziah-jones", titre: "Keziah Jones", date: "2011/1432" },
            d: { img: "rachid-taha", titre: "Rachid Taha", date: "2011/1432" } },
  { z: -16, g: { img: "mariam-amadou", titre: "Mariam & Amadou", date: "2017/1438" },
            d: { img: "souad-massi", titre: "Souad Massi", date: "2018/1440" } },
  // titre 1
  { z: -36, g: { img: "caravane", titre: "Caravane", date: "2011/1432" },
            d: { img: "lee-scratch-perry", titre: "Lee Scratch Perry", date: "2019/1441" } },
  { z: -46, g: { img: "tierra-whack", titre: "Tierra Whack", date: "2019/1441" },
            d: { img: "maia-barouh", titre: "Maïa Barouh", date: "2023/1445" } },
  // titre 2
  { z: -66, g: { img: "mehdi-nassouli", titre: "Mehdi Nassouli", date: "titre à confirmer" },
            d: { img: "gnawa-assis", titre: "Gnawa", date: "titre à confirmer" } },
  { z: -76, g: { img: "billie-eilish", titre: "Billie Eilish", date: "2019/1440" },
            d: { img: "kente", titre: "Portrait", date: "titre à confirmer" } },
];

// Titres de chapitres : lettres en volume, au milieu du couloir, qu'on traverse.
export const TITRES = [
  { z: -26, lignes: ["ANDY WAHLOO."], sous: "« Je n'ai rien du tout », en darija" },
  { z: -56, lignes: ["UN STUDIO", "DANS LA RUE."], sous: "Natte · caisses · canettes · Marrakech" },
  { z: -83, lignes: ["MES ROCK STARS."], sous: "Londres · Marrakech · Paris" },
];

// Chapitres de la barre du haut (actif selon la position dans le couloir)
export const CHAPITRES = [
  { nom: "Galerie", z: 8 },
  { nom: "Le studio", z: -50 },
];

// Texte provisoire de la fiche quand on s'approche d'une œuvre
export const TEXTE_FICHE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
