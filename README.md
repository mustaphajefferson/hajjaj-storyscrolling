# Hassan Hajjaj · My Rock Stars — couloir 3D

Site statique (aucune étape de build) : `index.html` + modules ES dans `js/`, Three.js r186 et GSAP dans `vendor/`.
Version précédente (galerie ronde en CSS 3D) : branche `sauvegarde-galerie-ronde`.

## Tester en local
`python3 -m http.server` puis http://localhost:8000 (les modules ne marchent pas en `file://`).

## Où changer quoi
- **Contenu** (œuvres, tissus, titres darija/français, textes, position de chaque installation) : `js/data.js`. Images dans `assets/oeuvres/`.
- Couloir (murs noirs, cimaise, parquet, porte lumineuse provisoire) : `js/corridor.js` ; textures générées : `js/textures.js`.
- Bassin : `js/water.js` ; pots qui flottent : `js/floating.js` ; le pot 3D partagé : `js/objets.js`.
- Lampes (6 spots réassignés aux stations proches) : `js/lights.js`.
- Œuvres + texte écrit sur le mur : `js/paintings.js`. Tissus à tirer (simulation Verlet) : `js/cloth.js`.
- Projecteur de diapos : `js/projector.js`. Platine (bras, scratch, AudioWorklet, boucle provisoire) : `js/vinyl.js`.
- Étagère de pots avec physique (cannon-es, `vendor/cannon-es.min.js`) : `js/shelf.js`. Emplacement libre : `js/libre.js`.
- Caméra : `js/camera.js`. Titres qui brûlent : `js/titles.js`. Poussière : `js/particles.js`.
- États, boucle unique, interface, fiche d'œuvre : `js/main.js`.

Mettre à jour `?v=N` dans `index.html` à chaque mise en ligne (cache navigateur).

## Crédits
Visuels provisoires : dossier de presse de l'exposition, © Hassan Hajjaj. Polices : Bodoni Moda et Manrope (SIL Open Font License).
