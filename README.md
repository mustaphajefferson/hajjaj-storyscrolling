# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : la galerie ronde infinie (structure du site)
- **Le cadre d'étagères** de pots 3D, fixe tout autour (un seul canvas, 30 i/s).
- **Au milieu** : un couloir circulaire en CSS 3D (aucune librairie), d'après la vidéo de référence de goat : mur extérieur avec les œuvres dans des niches en arc, mur intérieur, sol, plafond. La caméra est fixe et c'est l'anneau qui tourne, donc on avance sans fin.
- Se déplacer : molette / trackpad / tactile / flèches du clavier / boutons ← →. Au repos, on se cale sur l'œuvre la plus proche. La souris fait regarder un peu autour.
- 6 salles (noms provisoires dans `SALLES`, en haut de la section 3 de `js/main.js`), chacune = un panneau-titre + 4 œuvres PLACEHOLDERS (`PAR_SALLE`). La légende du bas affiche la salle qu'on longe ; « Entrer dans la salle » y amène.
- Clic sur une œuvre : elle s'ouvre en grand (plus tard : photo HD, mini-jeu, juke-box, rangée de canettes 3D…). Échap ou clic à côté pour revenir.

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- `assets/compo/` : `oiseaux.svg`, `feuille.svg`, `motif-rouge.svg` (tuile sans son fond rouge foncé ; l'original est dans `source-motif-rouge.svg`).
- `assets/fonts/` : Reem Kufi (arabe et latin), en local.
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.

## Se pencher sur une œuvre (8 déc.)
- Caméra au milieu du couloir : mur intérieur à gauche, mur extérieur à droite, œuvres sur les deux.
- Clic sur une œuvre : l'anneau l'amène à côté, la caméra se tourne vers elle (90°) et « zoome » (perspective × ZOOM) ; la souris oriente toujours la vue. Clic à côté / Échap / molette = on recule.
- Murs : couleur unie, segments coupés en haut/bas, joint de 0,3 px entre segments, pas de sol/plafond 3D (le fond de .fabric les remplace). Sinon Chrome efface des morceaux de mur de près.
