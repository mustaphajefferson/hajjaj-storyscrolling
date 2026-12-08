# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : le cadre seul
- **Le cadre d'étagères**, fixe tout autour de l'écran pendant tout le site : de petites cases, avec un objet par case. Pour l'instant c'est le pot rouge Bechar El Kheir, en pseudo-3D : la photo est « déroulée » puis réenroulée sur un cylindre qui tourne. Les cases s'ouvrent une à une, les pots tombent dedans, et au survol le pot s'emballe et saute.
- **Le fond de disques** (compo de goat, `assets/fond/source-disques.svg`) : centre des disques hors cadre, en haut à gauche. Chaque anneau entre deux bandes crème est un calque séparé (`anneau-0` à `anneau-8.svg`, centre et rayons dans `disques.json`). Pour tourner sans trou, la plus grande part de chaque anneau est répétée en miroir tout autour du centre. Entrée : les anneaux arrivent un par un en tournant, puis idle en sens alternés ; l'anneau sous la souris accélère.

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- `assets/fond/` : le fond de disques découpé en anneaux.
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.
