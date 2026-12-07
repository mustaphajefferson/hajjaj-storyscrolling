# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : la composition d'ouverture (sans titre)
- **Le cadre d'étagères**, fixe tout autour de l'écran pendant tout le site : des cases, avec un objet par case. Pour l'instant c'est le pot rouge Bechar El Kheir, en pseudo-3D : la photo est « déroulée » puis réenroulée sur un cylindre qui tourne. Les cases s'ouvrent une à une, les pots tombent dedans, et au survol le pot s'emballe et saute.
- **La feuille** : le wax de goat, découpé en calques animables :
  - le fond jaune s'ouvre depuis le centre ;
  - les tracés se dessinent de A à B, du centre vers l'extérieur ;
  - les médaillons se construisent anneau par anneau, et les fleurs pétale par pétale ;
  - ensuite, médaillons et fleurs tournent en permanence (sens alternés) et accélèrent près du curseur ; la feuille respire et suit la souris.
- Le centre de la feuille est réservé à sa photo et à un texte (prochaine étape).

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- `assets/home/wax/` : `lines.svg`, `medallion.svg` et `flower.svg`, découpés depuis `source-compo.svg` (la compo de goat, tuile de 1250 × 800 répétée en 2 × 2).
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.
