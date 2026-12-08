# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit brique par brique, à partir des compositions de goat.

## État actuel : TEST de la boutique-souk en 3D
- **Le cadre d'étagères** de pots 3D, fixe tout autour (un seul canvas, 30 i/s).
- **Au milieu** : une pièce en CSS 3D (aucune librairie) — 4 murs, sol en natte, plafond en poutres de cèdre avec une étoile. On est au centre ; le scroll fait le tour de la pièce (une pause face à chaque mur), la souris fait regarder autour.
  1. l'épicerie : 4 étagères de pots qui tournent (un canvas, redessiné seulement quand le mur est visible) ;
  2. le portrait : l'acrobate dans un cadre de pots, sur papier peint motif rouge ;
  3. les tapis suspendus (Ndebele, wax, motif rouge) qui se balancent ;
  4. les oiseaux sur fond rouge, feuilles aux coins.
- La compo des oiseaux (titre arabe, palmier, grosse canette) est mise de côté : commit a2a4805.

## Fichiers
- `assets/objets/pot-bechar.webp` : l'objet des cases (constante `OBJET` dans `js/main.js`).
- `assets/souk/` : acrobate.webp et les tapis (ndebele, wax, motif) en images légères.
- `assets/compo/` : `oiseaux.svg`, `feuille.svg`, `motif-rouge.svg` (tuile sans son fond rouge foncé ; l'original est dans `source-motif-rouge.svg`).
- `assets/fonts/` : Reem Kufi (arabe et latin), en local.
- Code : `index.html`, `css/style.css`, `js/main.js`, et GSAP dans `vendor/`.
