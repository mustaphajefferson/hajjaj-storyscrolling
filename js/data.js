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

// Le parcours : des photos ET des objets, partie par partie. Chaque élément a un vis-à-vis (règle de goat).
// cote -1 = mur de gauche, 1 = mur de droite. Structure V3 (27 déc.) :
//   Larache       -3  théière (salon) | studio de Larache
//   Sa méthode   -22  Souad Massi | Keziah Jones ; -30 tissus | Mehdi Nassouli
//   Ses gens     -49  Billie Eilish | Mariam & Amadou ; -57 Maïa Barouh | Alicia & Swizz
//   Londres      -76  valise | Lee Scratch Perry ; -84 mur | Tierra Whack ; -92 Ba Bohot | sound system
//   Gnawa       -111  Yakut | Khadija Ouarzazia
//   Andy Wahloo -130  épicerie | Rachid Taha ; -138 Caravane | caisses
//   Kesh Angels -160, -169, puis la grande porte
// (VINYLE et CASSETTES ne sont plus créés depuis le 9 déc. : ne pas compter dessus pour un vis-à-vis)
const T = (...p) => p;     // paragraphes du texte écrit sur le mur (provisoires, à relire)
export const OEUVRES = [
  // I. My Rock Stars
  { z: -49, cote: 1, img: "mariam-amadou", notes: [[0.25, 0.13, "Fond : une natte en plastique, celle qu'on pose au sol des maisons"], [0.62, 0.55, "Robe à gros pois : Hajjaj dessine souvent les tenues de ses modèles"], [0.4, 0.78, "Guitare d'Amadou : le duo s'est rencontré à l'institut des jeunes aveugles de Bamako"], [0.03, 0.5, "Pour une fois, le cadre est un tissu, pas des canettes"]], titre: "Mariam & Amadou", date: "2017/1438", texte: T("D'après Jenny Fremont, c'est leur maison de disques qui a fait appel à Hajjaj pour la campagne de leur album. Amadou, mort en 2025, avait été voyant jusqu'à l'adolescence ; Mariam voit un tout petit peu.", "« Parmi les personnes connues, celles qui l'ont le plus touché, ce sont Amadou & Mariam. Cette journée-là était vraiment fabuleuse. » — Jenny Fremont, directrice du studio") },
  { z: -22, cote: -1, img: "souad-massi", notes: [[0.5, 0.2, "Natte à fleurs géantes : du plastique tressé bon marché, élevé au rang de décor"], [0.45, 0.55, "Souad Massi chante en arabe, en kabyle et en français, guitare folk à la main"], [0.03, 0.5, "Boîtes de thé : le thé à la menthe, rituel de l'accueil au Maghreb"]], titre: "Souad Massi", date: "2018/1440", texte: T("Chaque portrait suit le même protocole. Un décor coloré, souvent une natte en plastique ou un tissu du marché, la lumière du jour, et autour, un cadre rempli d'objets du quotidien répétés. Ce cadre rappelle le zellige marocain et les boîtes de soupe Campbell's d'Andy Warhol.", "Sources : dossier de presse.", "Ses maîtres sont les photographes de studio d'Afrique de l'Ouest, Malick Sidibé et Seydou Keïta.", "Sources : dossier de presse.", "« Il a vu à quel point le studio photo documentait une période, un endroit. C'est vraiment un travail africain. » — Jenny Fremont, directrice du studio") },
  { z: -49, cote: -1, img: "billie-eilish", notes: [[0.62, 0.24, "Bague-prénom en arabe : un bijou qu'on fait graver au souk"], [0.55, 0.68, "La calligraphie arabe devient un motif de veste streetwear"], [0.5, 0.1, "Un tapis du marché à la place du décor de studio"], [0.03, 0.5, "Boîtes de thé vert, alignées comme les soupes Campbell de Warhol"]], titre: "Billie Eilish", date: "2019/1440", texte: T("L'affiche de l'exposition.", "« Les célébrités sur les affiches, ça, ce sont les musées. Pour vendre une exposition, on met souvent une personne célèbre. » — Jenny Fremont", "« Hassan photographie beaucoup plus de personnes pas connues. C'est ça qui l'intéresse le plus. Les inconnus représentent davantage son travail. » — Jenny Fremont") },
  { z: -57, cote: 1, img: "kente", notes: [[0.5, 0.1, "Kente : le tissu royal ashanti du Ghana, tissé en bandes étroites"], [0.35, 0.6, "Pois et wax : les imprimés d'Afrique de l'Ouest mêlés à la mode de rue"], [0.03, 0.5, "Des conserves du quotidien, répétées comme un zellige"]], titre: "Alicia & Swizz", date: "2023/1444", texte: T("« Pour la Philharmonie, on a réussi à dire : OK, on met Alicia Keys et on met Billie Eilish. Mais on veut mettre aussi deux autres qui sont moins connus. » — Jenny Fremont, directrice du studio", "« La plupart des personnes connues ont été des commandes : un magazine ou un artiste qui le lui demande. Pour Madonna, c'était son anniversaire, et elle collectionnait Hassan. » — Jenny Fremont", "Ses œuvres réunissent stars et anonymes « sans hiérarchie, avec une même intensité ».", "Sources : dossier de presse, avant-propos.") },
  { z: -30, cote: 1, img: "mehdi-nassouli", notes: [[0.45, 0.42, "Un guembri couvert d'autocollants, comme une guitare de rock"], [0.82, 0.22, "Une natte grise tissée de feuilles, tendue en toile de fond"], [0.03, 0.5, "Boîtes de conserve rouges répétées en cadre"], [0.6, 0.68, "Patchwork de wax et pantalon sarouel : il habille ses modèles"]], titre: "Mehdi Nassouli", date: "2018/1439", texte: T("Musicien marocain, guembri à la main : le luth-basse des gnawa, tenu ici comme une guitare électrique.", "Sources : dossier de presse, section « Gnawa Connection ».", "« On a même des amis musiciens qui sont là et ils jouent. Il y a un échange de musique avant. On prend le temps de faire le photoshoot. » — Jenny Fremont, directrice du studio", "« Maintenant, quand je photographie un musicien, je l'invite à jouer sa propre musique. » — Hassan Hajjaj, catalogue Textuel, 2026") },
  // II. Larache → Londres
  { z: -22, cote: 1, img: "keziah-jones", notes: [[0.5, 0.19, "Lunettes de soleil : il y en a dans presque tous ses portraits"], [0.5, 0.6, "Une tenue de scène : Hajjaj habille ses modèles « comme des stars »"], [0.75, 0.35, "La natte framboise : le fond typique de ses portraits"], [0.04, 0.5, "Bidons au logo Afriquia, la marque marocaine de stations-service"]], titre: "Keziah Jones", date: "2011/1432", texte: T("Chaque modèle est habillé par lui : vêtements faits sur mesure, lunettes, chaussettes, chapeaux.", "Sources : dossier de presse.", "« Tu habilles tes modèles, tu fais en sorte qu'ils se sentent comme des stars sur scène, avec un décor. Et la musique vient clairement renforcer cette énergie. » — Hassan Hajjaj, catalogue Textuel, 2026", "« Quand je fais le portrait de Keziah Jones, c'est tout à la fois Paris et le Nigeria en une seule photo. Si le public ne regarde que les couleurs, peu importe : moi, je connais l'histoire qui se cache derrière. » — Hassan Hajjaj, catalogue Textuel, 2026") },
  { z: -57, cote: -1, img: "maia-barouh", notes: [[0.5, 0.66, "Tulle orange : la tenue de scène de la chanteuse, entre Tokyo et Paris"], [0.82, 0.85, "Sol et mur du même tissage : le modèle flotte dans le motif"], [0.03, 0.5, "Canettes vertes répétées : l'épicerie devient cadre"]], titre: "Maïa Barouh", date: "2023/1445", texte: T("« On ne voulait pas mettre autant de célébrités. Parfois, elles font un peu d'ombre aux gens moins connus, qui le méritent tout autant, voire plus. Maïa Barouh a son univers, son monde, mais elle est moins évidente. » — Jenny Fremont, directrice du studio") },
  // III. Londres
  { z: -76, cote: 1, img: "lee-scratch-perry", notes: [[0.28, 0.52, "Un bidon en plastique, objet banal devenu accessoire de star"], [0.3, 0.78, "Les pois : un motif qui revient sans cesse chez lui"], [0.5, 0.12, "Un tissu d'ameublement en jacquard, tendu en toile de fond"], [0.06, 0.6, "Figurines dorées et boules : même les jouets du souk font des cadres"]], titre: "Lee Scratch Perry", date: "2019/1441", texte: T("Au début des années 80, sous Thatcher, Londres vibre de reggae, de dub et de hip-hop. Hajjaj organise des soirées sound system dans des sous-sols de Kentish Town.", "Sources : dossier de presse.", "« La ville était un mélange culturel, et mes amis venaient d'horizons totalement différents. Nous devions créer notre propre village dans la ville. » — Hassan Hajjaj, catalogue MEP, 2019") },
  { z: -84, cote: 1, img: "tierra-whack", notes: [[0.62, 0.3, "Voile-masque à pièces dorées, comme une parure de fête"], [0.45, 0.66, "La caisse en plastique : siège, table, mur… son objet fétiche"], [0.5, 0.04, "Boules vertes en plastique alignées"]], titre: "Tierra Whack", date: "2019/1441", texte: T("« Un enfant de 4 ans peut s'éclater devant une photo de Hassan, comme une personne de 85 ans. Il y a tellement de lectures possibles. » — Jenny Fremont, directrice du studio", "« Votre génération est intéressée, elle pose des questions. Elle est beaucoup moins capitaliste, beaucoup plus ensemble, et met beaucoup moins facilement des étiquettes. Personne ne rentre dans la boîte. » — Jenny Fremont", "« Il n'a pas fait d'école d'art : je pense qu'il a ouvert pas mal de possibilités pour les jeunes. On est tellement contactés par des étudiants en mode, photo, art, graphisme… On voit à quel point ils se retrouvent sur des mood boards. » — Jenny Fremont") },
  // IV. Andy Wahloo
  { z: -130, cote: 1, img: "rachid-taha", notes: [[0.5, 0.22, "Rachid Taha, la voix de « Ya Rayah » et de « Rock el Casbah »"], [0.42, 0.5, "Costume couvert de mots arabes : l'écriture devient motif"], [0.8, 0.3, "Un fond vert uni : rare chez Hajjaj, qui adore les motifs"]], titre: "Rachid Taha", date: "2011/1432", texte: T("C'est lui qui a trouvé le surnom « Andy Wahloo » : « andi walou », « je n'ai rien du tout » en darija. Un clin d'œil à Andy Warhol.", "Sources : dossier de presse.", "Sa voix revient dans la musique qu'Acid Arab a composée pour l'exposition : « Mettre Rachid Taha dedans a été assez évident pour eux. Ils avaient un langage très commun avec Hassan. » — Jenny Fremont") },
  { z: -138, cote: -1, img: "caravane", notes: [[0.45, 0.55, "Le logo Coca-Cola réécrit « CARAVANE » : il détourne les marques mondiales"], [0.75, 0.35, "Un hang drum, instrument d'acier inventé en Suisse en 2000"], [0.04, 0.5, "Canettes orange, couleur Fanta"]], titre: "Caravane", date: "2011/1432", texte: T("La chanteuse Venus Bushfires. « En photographiant ses modèles parfois de dos, Hassan Hajjaj rejoue avec humour leur statut de rockstars. » — Dossier de presse de l'exposition", "Les logos de la consommation, détournés et faits main : c'est le cœur d'Andy Wahloo.") },
  { z: -92, cote: -1, img: "gnawa-assis", notes: [[0.5, 0.47, "Qraqeb : grandes castagnettes de fer, le battement de base de la musique gnawa"], [0.5, 0.62, "Les gnawa jouent la lila, une nuit de musique et de transe"], [0.5, 0.8, "Babouches : les chaussons de cuir du Maroc"]], titre: "Ba Bohot", date: "2015/1436", texte: T("Enfant au Maroc, il baigne dans la musique gnawa. À Londres, il l'oublie, puis la retrouve au début des années 1990 grâce à un disque de Hassan Hakmoun, trouvé par hasard.", "Ba Bohot est un maâlem, un maître gnawa. Cette musique porte la mémoire des esclaves. La nuit de la lila, elle mène à la transe ; sur les places publiques, elle se danse en acrobaties.", "Le passage de l'intimité de la lila à l'espace public le fascine.", "Sources : dossier de presse.") },
  // V. Gnawa
  { z: -111, cote: -1, img: "yakut", notes: [[0.5, 0.75, "Guembri : luth-basse à trois cordes, caisse tendue de peau de chameau"], [0.5, 0.4, "Tenue en patchwork : des morceaux de tissus du marché"]], titre: "Yakut", date: "2017/1438", texte: T("Le guembri, la basse à trois cordes des gnawa.", "Sources : dossier de presse.", "Gnawa et capoeira ont fait « un voyage similaire », tous deux nés de l'esclavage. — Hassan Hajjaj, cité par S. Shilton, 2024") },
  { z: -111, cote: 1, img: "tbel", notes: [[0.6, 0.58, "Tbel : le grand tambour à deux peaux, frappé avec une baguette courbe"], [0.3, 0.2, "Coiffe à cauris : ces coquillages rappellent l'origine subsaharienne des gnawa"], [0.03, 0.5, "Conserves rouges en cadre"]], titre: "Khadija Ouarzazia", date: "2012/1433", texte: T("En 2016, avec le musicien Marouane El Bahja, il crée « Colors of Gnaoua » au festival d'Essaouira : une exposition de photos et un concert de maîtres gnawa.", "Dans le rituel gnawa, chaque couleur appelle des esprits : le bleu pour le ciel et la mer, le vert pour les saints, le noir pour la forêt, le rouge pour les abattoirs, le jaune et le mauve pour les esprits des femmes. Son univers coloré dialogue avec ce code.", "Avec la série Gnawi Riders, il photographie les jeunes générations de musiciens gnawa.", "Sources : dossier de presse.") },
];

// II. Larache → Londres : le départ
export const VALISE = { z: -76, cote: -1 };        // la valise, posée sur une malle : en face de Lee Scratch Perry (le départ, l’arrivée)

// III. Londres : sound systems, musique, la rue
export const SONO = { z: -92, cote: 1 };          // sound system
export const VINYLE = { z: -84, cote: -1 };       // platine + pochettes
export const CASSETTES = { z: -84, cote: 1 };     // ghetto-blaster → « Sa musique »
export const GRAFFITI = { z: -84, cote: -1 };     // mur de graffiti + bombes

// IV. Andy Wahloo : Marrakech, la récup
export const ETAGERE = { z: -130, cote: -1 };     // étagère de canettes (physique)
export const CAISSES = { z: -138, cote: 1 };      // tas de caisses + orgue de bouteilles
export const SALON = { z: -3, cote: -1 };       // salon pop + néon

// VI. Le studio dans la rue
export const FIL = { z: -30, cote: -1, bandes: ["rouge", "wax", "natte", "kente"] };
// 0. La genèse : le studio photo de Larache de son enfance, au tout début de la ruelle (avant « Ses gens »)
export const STUDIO = { z: -3, cote: 1, l: 1.3 };         // rideau, damier, cheval, cow-boy, flash et tirage noir et blanc (large : pas de porte à côté)

// VII. Kesh Angels
// photos de la série, face à face (r = largeur / hauteur) ; goat doit en envoyer 2 de plus (3 de chaque côté)
export const KESH = { z: -164, photos: [
  { z: -160, cote: -1, img: "kesh-1", r: 1019 / 1400 }, { z: -160, cote: 1, img: "kesh-2", r: 1000 / 1353 },
  { z: -169, cote: -1, img: "kesh-3", r: 750 / 525 }, { z: -169, cote: 1, img: "kesh-4", r: 1400 / 1019 },
] };

// toutes les stations collées aux murs (pour ne pas y mettre de porte, de gouttière, etc.)
// (platine et ghetto-blaster retirés le 9 déc. : trop proches du sound system)
export const OCCUPE = [VALISE, SONO, GRAFFITI, ETAGERE, CAISSES, SALON, FIL, STUDIO,
  ...KESH.photos.map((k) => ({ z: k.z, cote: k.cote })), ...OEUVRES.map((o) => ({ z: o.z, cote: o.cote }))];

// Titres en couleurs inversées (essai : la face avant inverse ce qu'il y a derrière)
export const TITRES_INVERSES = false;

// Texte écrit sur le mur à côté des œuvres et des objets (s'écrit quand on s'approche)
export const TEXTE_MUR = false;   // le texte n'est plus écrit sur le mur en 3D : il apparaît à l'écran (main.js, majRecit)

// Titres : une ligne en darija (arabe), une ligne en français, un sous-titre.
export const TITRES = [
  // titre d'ouverture : apparaît doucement dès les premiers pas, juste après le studio et la théière
  { z: -13, intro: true, ar: "الصنعة", fr: "SA MÉTHODE.", sous: "Un décor, des habits, de la musique, un cadre d'objets" },
  { z: -40, ar: "ناسو", fr: "SES GENS.", sous: "Stars et inconnus, sans hiérarchie" },
  { z: -67, ar: "لندن", fr: "LONDRES.", sous: "Arriver à 12 ans, grandir avec les sound systems · 1973 → années 80" },
  { z: -102, ar: "كناوة", fr: "GNAWA.", sous: "La musique de son enfance, retrouvée" },
  { z: -121, ar: "عندي والو", fr: "ANDY WAHLOO.", sous: "« Je n'ai rien du tout » : la récup devient un langage" },
  { z: -150, ar: "ملائكة مراكش", fr: "KESH ANGELS.", sous: "Les motardes de Marrakech" },
];

// Les parties (barre de progression : au survol, on voit les parties et on peut y sauter)
export const PARTIES = [
  { nom: "Larache", z: 2 },
  { nom: "Sa méthode", z: -13 },
  { nom: "Ses gens", z: -40 },
  { nom: "Londres", z: -67 },
  { nom: "Gnawa", z: -102 },
  { nom: "Andy Wahloo", z: -121 },
  { nom: "Kesh Angels", z: -150 },
  { nom: "Réserver", z: -194 },
];

// Texte provisoire écrit sur le mur à côté d'une œuvre quand on s'en approche
export const TEXTE_OEUVRE = [
  "Texte provisoire. Ici, quelques lignes sur l'œuvre : qui pose, où, la musique qui passait pendant la prise de vue, d'où viennent les objets du cadre.",
  "Hassan Hajjaj habille ses modèles, construit le décor et le cadre lui-même : nattes en plastique, wax, canettes, boîtes de conserve. « Je mets un morceau et je photographie en rythme. »",
];
