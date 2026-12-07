# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : le cadre seul
- **Le cadre d'étagères**, fixe tout autour de l'écran pendant tout le site : de petites cases, avec un objet par case. Pour l'instant c'est le pot rouge Bechar El Kheir, en pseudo-3D : la photo est « déroulée » puis réenroulée sur un cylindre qui tourne. Les cases s'ouvrent une à une, les pots tombent dedans, et au survol le pot s'emballe et saute.
- Le centre est vide : l'animation du wax a été retirée (elle reste dans l'historique git, commit d4512ab).

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.
