# Hassan Hajjaj · My Rock Stars — couloir 3D

Site statique (aucune étape de build) : `index.html` + modules ES dans `js/`, Three.js r186 et GSAP dans `vendor/`.
Version précédente (galerie ronde en CSS 3D) : branche `sauvegarde-galerie-ronde`.

## Tester en local
`python3 -m http.server` puis http://localhost:8000 (les modules ne marchent pas en `file://`).

## Où changer quoi
- **Contenu** (œuvres, titres de chapitres, textes) : `js/data.js`. Images dans `assets/oeuvres/` (jpg, ~880 px de haut).
- Couloir (murs, parquet, mur du fond, pièce lumineuse) : `js/corridor.js` ; textures générées en code : `js/textures.js`.
- Bassin (reflet + ondulations + ronds sous la souris) : `js/water.js`.
- Œuvres, lampes, étiquettes, lumières qui s'allument à l'approche : `js/paintings.js`.
- Trajectoire de la caméra, ralentissements, amorti, regard à la souris, approche d'une œuvre : `js/camera.js`.
- Titres en lettres 3D traversés : `js/titles.js` (police : `assets/fonts/bodoni-caps.typeface.json`, majuscules seulement).
- Rideau : `js/curtain.js`. Poussière : `js/particles.js`.
- États, boucle unique, interface, fiche d'œuvre : `js/main.js`.

Mettre à jour `?v=N` dans `index.html` à chaque mise en ligne (cache navigateur).

## Crédits
Visuels provisoires : dossier de presse de l'exposition, © Hassan Hajjaj. Polices : Bodoni Moda et Manrope (SIL Open Font License).
