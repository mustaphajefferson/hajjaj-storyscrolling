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
  porte: -184,         // z du mur du fond (la grande porte)
  fin: -198,           // fond de la pièce lumineuse derrière
};

// Le parcours en 5 parties : I My Rock Stars · II Andy Wahloo · III Le studio dans la rue ·
// IV Larache → Londres · V Kesh Angels. cote -1 = mur de gauche, 1 = mur de droite, 0 = dans l'eau.

// I. Six œuvres (trois paires), plus serrées
export const PAIRES = [
  { z: -19, g: { img: "keziah-jones", titre: "Keziah Jones", date: "2011/1432" },
            d: { img: "rachid-taha", titre: "Rachid Taha", date: "2011/1432" } },
  { z: -25, g: { img: "mariam-amadou", titre: "Mariam & Amadou", date: "2017/1438" },
            d: { img: "souad-massi", titre: "Souad Massi", date: "2018/1440" } },
  { z: -31, g: { img: "lee-scratch-perry", titre: "Lee Scratch Perry", date: "2019/1441" },
            d: { img: "tierra-whack", titre: "Tierra Whack", date: "2019/1441" } },
];
export const STAR = { z: -40, cote: -1, img: "mehdi-nassouli", titre: "Mehdi Nassouli", date: "2017/1438" };   // une star dans un cadre de canettes
export const VINYLE = { z: -40, cote: 1 };        // platine + pochettes
export const CASSETTES = { z: -47, cote: -1 };    // la pile de cassettes → page « Ma musique »

// II. Andy Wahloo
export const ETAGERE = { z: -66, cote: -1 };      // étagère de canettes (physique)
export const CAISSES = { z: -66, cote: 1 };       // orgue de bouteilles dans les caisses
export const SACS = { z: -73, cote: -1 };         // sacs de riz à logos détournés
export const SALON = { z: -73, cote: 1 };         // salon pop + néon
export const COUTURE = { z: -80, cote: -1 };      // machine à coudre
export const GRAFFITI = { z: -81, cote: 1 };      // mur de graffiti + bombes

// III. Le studio dans la rue
export const FIL = { z: -100, cote: -1, bandes: ["rouge", "wax", "natte", "kente"] };
export const STUDIO = { z: -100, cote: 1 };       // tabouret, réflecteur, appareil à flash
export const PORTANT = { z: -108, cote: -1 };     // portant de vêtements
export const CADRE_VIDE = { z: -108, cote: 1 };   // « À ton tour de poser »

// IV. Larache → Londres
export const CARTES = { z: -128, cote: -1 };      // cartes postales et timbres
export const VALISE = { z: -128, cote: 1 };       // valise ouverte
export const BARQUE = { z: -134, cote: 0 };       // barque bleue dans l'eau
export const SONO = { z: -137, cote: 1 };         // sound system

// V. Kesh Angels
export const KESH = { z: -156, img: ["kesh-1", "kesh-2"] };   // deux photos de la série (à fournir)
export const DJELLABAS = { z: -164, cote: -1 };   // djellabas et voiles à logos sur un fil

// toutes les stations collées aux murs (pour ne pas y mettre de porte, de gouttière, etc.)
export const OCCUPE = [STAR, VINYLE, CASSETTES, ETAGERE, CAISSES, SACS, SALON, COUTURE, GRAFFITI, FIL, STUDIO, PORTANT, CADRE_VIDE,
  CARTES, VALISE, SONO, { z: KESH.z, cote: -1 }, { z: KESH.z, cote: 1 }, DJELLABAS];

// Titres en couleurs inversées (essai : la face avant inverse ce qu'il y a derrière)
export const TITRES_INVERSES = false;

// Texte écrit sur le mur à côté des œuvres et des objets (s'écrit quand on s'approche)
export const TEXTE_MUR = true;

// Titres : une ligne en darija (arabe), une ligne en français, un sous-titre.
export const TITRES = [
  // titre d'ouverture : apparaît dès les premiers pas (intro), avant les premières photos
  { z: -12, intro: true, ar: "نجوم الروك ديالي", fr: "MY ROCK STARS", sous: "Hassan Hajjaj · Musée de la musique · 22.09.2026 → 25.04.2027" },
  { z: -56, ar: "عندي والو", fr: "ANDY WAHLOO.", sous: "« Je n'ai rien du tout », en darija" },
  { z: -90, ar: "ستوديو فالزنقة", fr: "UN STUDIO DANS LA RUE.", sous: "Natte · caisses · canettes · Marrakech" },
  { z: -118, ar: "من العرايش لـ لندن", fr: "LARACHE → LONDRES.", sous: "Le port, la valise, le sound system" },
  { z: -146, ar: "ملائكة مراكش", fr: "KESH ANGELS.", sous: "Les motardes de Marrakech" },
];

// Les parties (barre de progression : au survol, on voit les parties et on peut y sauter)
export const PARTIES = [
  { nom: "My Rock Stars", z: -12 },
  { nom: "Andy Wahloo", z: -56 },
  { nom: "Le studio dans la rue", z: -90 },
  { nom: "Larache → Londres", z: -118 },
  { nom: "Kesh Angels", z: -146 },
  { nom: "Réserver", z: -184 },
];

// Texte provisoire écrit sur le mur à côté d'une œuvre quand on s'en approche
export const TEXTE_OEUVRE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
