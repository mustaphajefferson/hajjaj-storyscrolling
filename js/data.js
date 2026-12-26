/* =========================================================================
   CONTENU — tout ce que goat remplacera : œuvres, titres, textes, ordre du parcours.
   Les images sont provisoires (dossier de presse de l'expo, © Hassan Hajjaj).
   ========================================================================= */

// Dimensions du couloir (mètres ; la caméra est à hauteur d'œil, 1,62 m) et le long du couloir (z vers -z)
// accueil : "eau" (lac étoilé + remparts + bab, essai V21) ou "rideau" (rideau de fer, V18-V20)
export const ACCUEIL = "eau";
export const COULOIR = {
  largeur: 7,          // mur à mur
  eau: 4.4,            // largeur du bassin central
  hauteur: 7,
  debut: 8,            // z de l'entrée
  avant: ACCUEIL === "eau" ? 2 : 10,   // le sol continue devant l'entrée (rideau : la rue devant le rideau ; eau : la chaussée est dans arrivee.js)
  porte: -194,         // z du mur du fond (la grande porte)
  fin: -208,           // fond de la pièce lumineuse derrière
};

// le titre de l'expo, qui flotte au-dessus de l'eau à l'accueil (arrivee.js)
// à la fin, on ressort sur l'eau devant la porte (boucle) : le texte qui flotte invite à réserver
export const TITRE_FIN = { ar: "أجيو تكتاشفو", fr: "VENEZ DÉCOUVRIR SON UNIVERS", sous: "Hassan Hajjaj · au Musée de la musique" };
export const LIEN_RESA = "https://philharmoniedeparis.fr/";
export const TITRE_ACCUEIL = { ar: "نجوم الروك ديالي", fr: "MY ROCK STARS", sous: "Hassan Hajjaj · Musée de la musique · 22.09.2026 → 25.04.2027" };

// Le parcours : des photos ET des objets, partie par partie. Chaque objet a une photo en face (ou un autre
// objet), pour que les deux murs racontent la même chose. cote -1 = mur de gauche, 1 = mur de droite.
//   0    Le studio de Larache (la genèse, son enfance)
//   I    My Rock Stars        4 photos (l'ouverture)
//   II   Larache → Londres    cartes postales | Keziah Jones · Maïa Barouh | valise
//   III  Londres              Lee Scratch Perry | sound system · platine | ghetto-blaster · graffiti | Tierra Whack
//   IV   Andy Wahloo          étagère | Rachid Taha · Caravane | caisses · salon | Ba Bohot
//   V    Gnawa                Yakut | Khadija Ouarzazia
//   VI   Le studio dans la rue  tissus
//   VII  Kesh Angels          deux photos
//   puis la grande porte (la fin, à faire)

const T = (...p) => p;     // paragraphes du texte écrit sur le mur (provisoires, à relire)
export const OEUVRES = [
  // I. My Rock Stars
  { z: -19, cote: -1, img: "mariam-amadou", notes: [[0.25, 0.13, "Fond : une natte en plastique, celle qu'on pose au sol des maisons"], [0.62, 0.55, "Robe à gros pois : Hajjaj dessine souvent les tenues de ses modèles"], [0.4, 0.78, "Guitare d'Amadou : le duo s'est rencontré à l'institut des jeunes aveugles de Bamako"], [0.03, 0.5, "Pour une fois, le cadre est un tissu, pas des canettes"]], titre: "Mariam & Amadou", date: "2017/1438", texte: T("Le couple malien de Bamako, guitare à la main, sur un fond rouge à étoiles blanches. Sa robe jaune à gros pois répond au cadre turquoise.", "C'est leur maison de disques qui a fait appel à Hajjaj pour la campagne de leur album. Amadou, mort en 2025, avait été voyant jusqu'à l'adolescence ; Mariam voit un tout petit peu.", "« Parmi les personnes connues, celles qui l'ont le plus touché, ce sont Amadou & Mariam. Cette journée-là était vraiment fabuleuse. » — Jenny Fremont, directrice du studio") },
  { z: -19, cote: 1, img: "souad-massi", notes: [[0.5, 0.2, "Natte à fleurs géantes : du plastique tressé bon marché, élevé au rang de décor"], [0.45, 0.55, "Souad Massi chante en arabe, en kabyle et en français, guitare folk à la main"], [0.03, 0.5, "Boîtes de thé : le thé à la menthe, rituel de l'accueil au Maghreb"]], titre: "Souad Massi", date: "2018/1440", texte: T("La chanteuse algérienne, guitare posée, devant une grande fleur sur fond fuchsia. Cadre de boîtes jaune moutarde.", "« En shooting, j'écoute tout le temps de la musique. Je photographie en rythme. »", "« Un enfant de 4 ans peut s'éclater devant une photo de Hassan, comme une personne de 85 ans. » — Jenny Fremont, directrice du studio") },
  { z: -25, cote: -1, img: "billie-eilish", notes: [[0.62, 0.24, "Bague-prénom en arabe : un bijou qu'on fait graver au souk"], [0.55, 0.68, "La calligraphie arabe devient un motif de veste streetwear"], [0.5, 0.1, "Un tapis du marché à la place du décor de studio"], [0.03, 0.5, "Boîtes de thé vert, alignées comme les soupes Campbell de Warhol"]], titre: "Billie Eilish", date: "2019/1440", texte: T("L'affiche de l'exposition. Cheveux vert fluo, lunettes bleu ciel, veste rouge à calligraphie arabe géante.", "« Les célébrités sur les affiches, ça, ce sont les musées. Pour vendre une exposition, on met souvent une personne célèbre. » — Jenny Fremont", "« Hassan photographie beaucoup plus de personnes pas connues. C'est ça qui l'intéresse le plus. Les inconnus représentent davantage son travail. » — Jenny Fremont") },
  { z: -25, cote: 1, img: "kente", notes: [[0.5, 0.1, "Kente : le tissu royal ashanti du Ghana, tissé en bandes étroites"], [0.35, 0.6, "Pois et wax : les imprimés d'Afrique de l'Ouest mêlés à la mode de rue"], [0.03, 0.5, "Des conserves du quotidien, répétées comme un zellige"]], titre: "Alicia & Swizz", date: "2023/1444", texte: T("Alicia Keys et Swizz Beatz devant un kente orange, noir et rouge. Robe à pois, wax, baskets.", "Un panthéon personnel où les stars mondiales côtoient les amis du quartier, « sans hiérarchie, avec une même intensité ».", "« La plupart des personnes connues ont été des commandes : un magazine ou un artiste qui le lui demande. Pour Madonna, c'était son anniversaire, et elle collectionnait Hassan. » — Jenny Fremont") },
  // II. Larache → Londres
  { z: -46, cote: 1, img: "keziah-jones", notes: [[0.5, 0.19, "Lunettes de soleil : il y en a dans presque tous ses portraits"], [0.5, 0.6, "Une tenue de scène : Hajjaj habille ses modèles « comme des stars »"], [0.75, 0.35, "La natte framboise : le fond typique de ses portraits"], [0.04, 0.5, "Bidons au logo Afriquia, la marque marocaine de stations-service"]], titre: "Keziah Jones", date: "2011/1432", texte: T("« Quand je fais le portrait de Keziah Jones, c'est tout à la fois Paris et le Nigeria en une seule photo. »", "Chemise blanche, pantalon à feuillage, natte framboise : des gens « constamment en mouvement », comme lui, parti de Larache à 13 ans.", "« À la Philharmonie, on a dit : d'accord pour les stars, mais on veut aussi des artistes moins évidents. Keziah Jones, qui a quand même son public. » — Jenny Fremont") },
  { z: -53, cote: -1, img: "maia-barouh", notes: [[0.5, 0.66, "Tulle orange : la tenue de scène de la chanteuse, entre Tokyo et Paris"], [0.82, 0.85, "Sol et mur du même tissage : le modèle flotte dans le motif"], [0.03, 0.5, "Canettes vertes répétées : l'épicerie devient cadre"]], titre: "Maïa Barouh", date: "2023/1445", texte: T("Chanteuse et flûtiste entre Tokyo et Paris. Tulle orange, lunettes blanches, fauteuil, fond bleu tissé.", "« On ne voulait pas mettre autant de célébrités. Parfois, elles font un peu d'ombre aux gens moins connus, qui le méritent tout autant, voire plus. Maïa Barouh a son univers, son monde, mais elle est moins évidente. » — Jenny Fremont") },
  // III. Londres
  { z: -74, cote: -1, img: "lee-scratch-perry", notes: [[0.28, 0.52, "Un bidon en plastique, objet banal devenu accessoire de star"], [0.3, 0.78, "Les pois : un motif qui revient sans cesse chez lui"], [0.5, 0.12, "Un tissu d'ameublement en jacquard, tendu en toile de fond"], [0.06, 0.6, "Figurines dorées et boules : même les jouets du souk font des cadres"]], titre: "Lee Scratch Perry", date: "2019/1441", texte: T("Le maître jamaïcain du dub. Veste noire à pois, bidon rose, fond jacquard bleu et jaune.", "À Londres, dans les années 80, Hajjaj grandit avec les sound systems : reggae, dub, puis hip-hop.", "« Ses copains venaient du monde entier. Il a vu les mêmes batailles que les Pakistanais, que les Jamaïcains. On est tous une même race, on est tous humains. » — Jenny Fremont") },
  { z: -88, cote: 1, img: "tierra-whack", notes: [[0.62, 0.3, "Voile-masque à pièces dorées, comme une parure de fête"], [0.45, 0.66, "La caisse en plastique : siège, table, mur… son objet fétiche"], [0.5, 0.04, "Boules vertes en plastique alignées"]], titre: "Tierra Whack", date: "2019/1441", texte: T("La rappeuse de Philadelphie, tout en rose, voile-masque perlé doré, assise sur des caisses en plastique jaunes.", "« Nous devions créer notre propre village dans la ville. » La rue, le hip-hop, la mode : son Londres.") },
  // IV. Andy Wahloo
  { z: -108, cote: 1, img: "rachid-taha", notes: [[0.5, 0.22, "Rachid Taha, la voix de « Ya Rayah » et de « Rock el Casbah »"], [0.42, 0.5, "Costume couvert de mots arabes : l'écriture devient motif"], [0.8, 0.3, "Un fond vert uni : rare chez Hajjaj, qui adore les motifs"]], titre: "Rachid Taha", date: "2011/1432", texte: T("C'est lui qui a trouvé le surnom « Andy Wahloo » : « andi walou », « je n'ai rien du tout » en darija. Un clin d'œil à Andy Warhol.", "Sa voix revient dans la musique qu'Acid Arab a composée pour l'exposition : « Mettre Rachid Taha dedans a été assez évident pour eux. Ils avaient un langage très commun avec Hassan. » — Jenny Fremont") },
  { z: -115, cote: -1, img: "caravane", notes: [[0.45, 0.55, "Le logo Coca-Cola réécrit « CARAVANE » : il détourne les marques mondiales"], [0.75, 0.35, "Un hang drum, instrument d'acier inventé en Suisse en 2000"], [0.04, 0.5, "Canettes orange, couleur Fanta"]], titre: "Caravane", date: "2011/1432", texte: T("Venus Bushfires, de dos, dans une robe rouge au logo de Coca-Cola réécrit « CARAVANE ».", "Les logos de la consommation, détournés et faits main : c'est le cœur d'Andy Wahloo.") },
  { z: -122, cote: 1, img: "gnawa-assis", notes: [[0.5, 0.47, "Qraqeb : grandes castagnettes de fer, le battement de base de la musique gnawa"], [0.5, 0.62, "Les gnawa jouent la lila, une nuit de musique et de transe"], [0.5, 0.8, "Babouches : les chaussons de cuir du Maroc"]], titre: "Ba Bohot", date: "2015/1436", texte: T("Un maâlem gnawa, assis, qraqeb à la main, sur un fond vert tissé, dans un cadre vert.", "Le salon marocain pop, les nattes en plastique, les poufs en pneus : là où l'on écoute les gnawa.") },
  // V. Gnawa
  { z: -142, cote: -1, img: "yakut", notes: [[0.5, 0.75, "Guembri : luth-basse à trois cordes, caisse tendue de peau de chameau"], [0.5, 0.4, "Tenue en patchwork : des morceaux de tissus du marché"]], titre: "Yakut", date: "2017/1438", texte: T("Le guembri, la basse à trois cordes des gnawa, devant un fond floral brun et rose.", "Gnawa et capoeira ont fait « un voyage similaire », dit Hajjaj : tous deux sont nés de l'esclavage.") },
  { z: -142, cote: 1, img: "tbel", notes: [[0.6, 0.58, "Tbel : le grand tambour à deux peaux, frappé avec une baguette courbe"], [0.3, 0.2, "Coiffe à cauris : ces coquillages rappellent l'origine subsaharienne des gnawa"], [0.03, 0.5, "Conserves rouges en cadre"]], titre: "Khadija Ouarzazia", date: "2012/1433", texte: T("En rouge, penchée sur son tbel, le grand tambour des gnawa, sur un fond orange losangé.", "Les couleurs des esprits gnawa : bleu, vert, noir, rouge, jaune.") },
];

// II. Larache → Londres : le départ
export const CARTES = { z: -46, cote: -1 };       // cartes postales et timbres
export const VALISE = { z: -53, cote: 1 };        // la valise, posée sur une malle

// III. Londres : sound systems, musique, la rue
export const SONO = { z: -74, cote: 1 };          // sound system
export const VINYLE = { z: -81, cote: -1 };       // platine + pochettes
export const CASSETTES = { z: -81, cote: 1 };     // ghetto-blaster → « Sa musique »
export const GRAFFITI = { z: -88, cote: -1 };     // mur de graffiti + bombes

// IV. Andy Wahloo : Marrakech, la récup
export const ETAGERE = { z: -108, cote: -1 };     // étagère de canettes (physique)
export const CAISSES = { z: -115, cote: 1 };      // tas de caisses + orgue de bouteilles
export const SALON = { z: -122, cote: -1 };       // salon pop + néon

// VI. Le studio dans la rue
export const FIL = { z: -162, cote: -1, bandes: ["rouge", "wax", "natte", "kente"] };
// 0. La genèse : le studio photo de Larache de son enfance, au tout début de la ruelle (avant « Ses gens »)
export const STUDIO = { z: -3, cote: 1, l: 1.3 };         // rideau, damier, cheval, cow-boy, flash et tirage noir et blanc (large : pas de porte à côté)

// VII. Kesh Angels
// photos de la série, face à face (r = largeur / hauteur) ; goat doit en envoyer 2 de plus (3 de chaque côté)
export const KESH = { z: -182, photos: [
  { z: -178, cote: -1, img: "kesh-1", r: 1019 / 1400 }, { z: -178, cote: 1, img: "kesh-2", r: 1000 / 1353 },
  { z: -186, cote: -1, img: "kesh-3", r: 750 / 525 }, { z: -186, cote: 1, img: "kesh-4", r: 1400 / 1019 },
] };

// toutes les stations collées aux murs (pour ne pas y mettre de porte, de gouttière, etc.)
// (platine et ghetto-blaster retirés le 9 déc. : trop proches du sound system)
export const OCCUPE = [CARTES, VALISE, SONO, GRAFFITI, ETAGERE, CAISSES, SALON, FIL, STUDIO,
  ...KESH.photos.map((k) => ({ z: k.z, cote: k.cote })), ...OEUVRES.map((o) => ({ z: o.z, cote: o.cote }))];

// Titres en couleurs inversées (essai : la face avant inverse ce qu'il y a derrière)
export const TITRES_INVERSES = false;

// Texte écrit sur le mur à côté des œuvres et des objets (s'écrit quand on s'approche)
export const TEXTE_MUR = false;   // le texte n'est plus écrit sur le mur en 3D : il apparaît à l'écran (main.js, majRecit)

// Titres : une ligne en darija (arabe), une ligne en français, un sous-titre.
export const TITRES = [
  // titre d'ouverture : apparaît doucement dès les premiers pas, avant les photos
  { z: -11, intro: true, ar: "ناسو", fr: "SES GENS.", sous: "Musiciens, amis, inconnus : un panthéon personnel, sans hiérarchie" },
  { z: -36, ar: "الرحلة", fr: "LE DÉPART.", sous: "Larache → Londres · 1973 · il a 12 ans" },
  { z: -64, ar: "لندن", fr: "LONDRES.", sous: "Grandir à Londres : sound systems, reggae, hip-hop · années 80" },
  { z: -98, ar: "عندي والو", fr: "ANDY WAHLOO.", sous: "« Je n'ai rien du tout », en darija" },
  { z: -132, ar: "ستوديو فالزنقة", fr: "UN STUDIO DANS LA RUE.", sous: "Musiciens gnawa, natte, caisses · Marrakech" },
  { z: -172, ar: "ملائكة مراكش", fr: "KESH ANGELS.", sous: "Les motardes de Marrakech" },
];

// Les parties (barre de progression : au survol, on voit les parties et on peut y sauter)
export const PARTIES = [
  { nom: "Ses gens", z: -11 },
  { nom: "Le départ", z: -36 },
  { nom: "Londres", z: -64 },
  { nom: "Andy Wahloo", z: -98 },
  { nom: "Le studio dans la rue", z: -132 },
  { nom: "Kesh Angels", z: -172 },
  { nom: "Réserver", z: -194 },
];

// Texte provisoire écrit sur le mur à côté d'une œuvre quand on s'en approche
export const TEXTE_OEUVRE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
