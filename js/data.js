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
  porte: -180,         // z du mur du fond (la grande porte)
  fin: -194,           // fond de la pièce lumineuse derrière
};

// Le parcours, dans l'ordre de sa vie : I My Rock Stars (les photos seules) · II Larache → Londres ·
// III Londres (sound systems, la rue) · IV Andy Wahloo (Marrakech, la récup) · V Le studio dans la rue ·
// VI Kesh Angels. cote -1 = mur de gauche, 1 = mur de droite.

// I. Six œuvres (trois paires), à intervalles égaux, face à face
export const PAIRES = [
  { z: -19, g: { img: "keziah-jones", titre: "Keziah Jones", date: "2011/1432" },
            d: { img: "rachid-taha", titre: "Rachid Taha", date: "2011/1432" } },
  { z: -25, g: { img: "mariam-amadou", titre: "Mariam & Amadou", date: "2017/1438" },
            d: { img: "souad-massi", titre: "Souad Massi", date: "2018/1440" } },
  { z: -31, g: { img: "lee-scratch-perry", titre: "Lee Scratch Perry", date: "2019/1441" },
            d: { img: "tierra-whack", titre: "Tierra Whack", date: "2019/1441" } },
];

// II. Larache → Londres : le départ
export const CARTES = { z: -54, cote: -1 };       // cartes postales et timbres
export const VALISE = { z: -54, cote: 1 };        // la valise, posée sur une malle

// III. Londres : sound systems, musique, la rue
export const VINYLE = { z: -76, cote: -1 };       // platine + pochettes
export const SONO = { z: -76, cote: 1 };          // sound system
export const GRAFFITI = { z: -84, cote: -1 };     // mur de graffiti + bombes
export const CASSETTES = { z: -84, cote: 1 };     // ghetto-blaster → « Ma musique »

// IV. Andy Wahloo : Marrakech, la récup
export const ETAGERE = { z: -106, cote: -1 };     // étagère de canettes (physique)
export const CAISSES = { z: -106, cote: 1 };      // tas de caisses + orgue de bouteilles
export const SALON = { z: -114, cote: -1 };       // salon pop + néon

// V. Le studio dans la rue
export const FIL = { z: -136, cote: -1, bandes: ["rouge", "wax", "natte", "kente"] };
export const STUDIO = { z: -136, cote: 1 };       // fond, flash, Polaroid
export const CADRE_VIDE = { z: -144, cote: 1 };   // « À ton tour de poser »

// VI. Kesh Angels
export const KESH = { z: -166, img: ["kesh-1", "kesh-2"] };   // deux photos de la série (à fournir)

// toutes les stations collées aux murs (pour ne pas y mettre de porte, de gouttière, etc.)
export const OCCUPE = [CARTES, VALISE, VINYLE, SONO, GRAFFITI, CASSETTES, ETAGERE, CAISSES, SALON, FIL, STUDIO, CADRE_VIDE,
  { z: KESH.z, cote: -1 }, { z: KESH.z, cote: 1 }];

// Titres en couleurs inversées (essai : la face avant inverse ce qu'il y a derrière)
export const TITRES_INVERSES = false;

// Texte écrit sur le mur à côté des œuvres et des objets (s'écrit quand on s'approche)
export const TEXTE_MUR = true;

// Titres : une ligne en darija (arabe), une ligne en français, un sous-titre.
export const TITRES = [
  // titre d'ouverture : apparaît doucement dès les premiers pas, avant les photos
  { z: -11, intro: true, ar: "نجوم الروك ديالي", fr: "MY ROCK STARS", sous: "Hassan Hajjaj · Musée de la musique · 22.09.2026 → 25.04.2027" },
  { z: -44, ar: "من العرايش لـ لندن", fr: "LARACHE → LONDRES.", sous: "Le port, le ferry, la valise · 1973" },
  { z: -66, ar: "لندن", fr: "LONDRES.", sous: "Sound systems, reggae, hip-hop · années 80" },
  { z: -96, ar: "عندي والو", fr: "ANDY WAHLOO.", sous: "« Je n'ai rien du tout », en darija" },
  { z: -126, ar: "ستوديو فالزنقة", fr: "UN STUDIO DANS LA RUE.", sous: "Natte · caisses · canettes · Marrakech" },
  { z: -156, ar: "ملائكة مراكش", fr: "KESH ANGELS.", sous: "Les motardes de Marrakech" },
];

// Les parties (barre de progression : au survol, on voit les parties et on peut y sauter)
export const PARTIES = [
  { nom: "My Rock Stars", z: -11 },
  { nom: "Larache → Londres", z: -44 },
  { nom: "Londres", z: -66 },
  { nom: "Andy Wahloo", z: -96 },
  { nom: "Le studio dans la rue", z: -126 },
  { nom: "Kesh Angels", z: -156 },
  { nom: "Réserver", z: -180 },
];

// Texte provisoire écrit sur le mur à côté d'une œuvre quand on s'en approche
export const TEXTE_OEUVRE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
