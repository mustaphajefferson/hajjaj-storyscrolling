# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : la compo des oiseaux (d'après la capture de goat)
- **Le cadre d'étagères**, fixe tout autour de l'écran : de petites cases, un pot rouge Bechar El Kheir en pseudo-3D par case (un seul canvas pour tous les pots, 30 i/s). Les cases s'ouvrent une à une, les pots tombent dedans ; au survol, le pot s'emballe et saute.
- **Au milieu** : fond rouge #d33544, le motif rouge de goat par-dessus (`motif-rouge.svg`, sa tuile sans le fond) qui glisse sans fin ; une feuille verte à fine stroke noire dans chaque coin (elles respirent) ; les deux oiseaux au centre, qui flottent en contretemps et se rapprochent quand la souris est au centre ; dessous, le nom de l'expo en arabe darija « نجوم الروك ديالي » (Reem Kufi arabe, doré en relief, reflet qui passe), et en petit « Hassan Hajjaj · My Rock Stars » (Reem Kufi).
- **Objets 3D** : un palmier dessiné en code à gauche (aucun fichier : tronc en anneaux ombrés, palmes en vraie 3D qui tournent lentement autour du tronc et se balancent ; il s'agite au survol) et une grosse canette rouge à droite (même technique que les pots, vue calculée à la volée sans images stockées ; survol = accélère, clic = saute et s'emballe).
- Entrée : motif en fondu, feuilles qui poussent, oiseaux qui arrivent de chaque côté, titre arabe dévoilé de droite à gauche.

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- `assets/compo/` : `oiseaux.svg`, `feuille.svg`, `motif-rouge.svg` (tuile sans son fond rouge foncé ; l'original est dans `source-motif-rouge.svg`).
- `assets/fonts/` : Reem Kufi (arabe et latin), en local.
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.
