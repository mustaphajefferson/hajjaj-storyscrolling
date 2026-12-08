# Hassan Hajjaj · My Rock Stars — couloir 3D

Site statique (aucune étape de build) : `index.html` + modules ES dans `js/`, Three.js r186 et GSAP dans `vendor/`.
Version précédente (galerie ronde en CSS 3D) : branche `sauvegarde-galerie-ronde`.

## Tester en local
`python3 -m http.server` puis http://localhost:8000 (les modules ne marchent pas en `file://`).

## Où changer quoi
- **Contenu** (œuvres, tissus, titres darija/français, textes, position de chaque installation) : `js/data.js`. Images dans `assets/oeuvres/`.
- Ruelle de médina de nuit (façades, portes, affiches, enseignes, guirlandes, linge, ciel, bab au fond) : `js/medina.js` ; ses textures peintes en code : `js/medina-textures.js`.
- Bassin : `js/water.js` ; pots qui flottent : `js/floating.js` ; le pot 3D partagé : `js/objets.js`.
- Lampes (6 spots réassignés aux stations proches) : `js/lights.js`.
- Œuvres + texte qui s'écrit sur le mur : `js/paintings.js`. Fil à linge et bandes de tissu (Verlet) : `js/cloth.js`.
- Platine + 5 disques à choisir (AudioWorklet) : `js/vinyl.js` ; sons fabriqués en code : `js/musique.js`.
- Étagère de pots (cannon-es) : `js/shelf.js`. Salon + néon : `js/salon.js`. Platine (`js/vinyl.js`) : vide au départ ; chaque pochette pose son disque (phénakistiscopes de goat : `phenakistiscope.webp` 13 images, `disque-2..5.webp` 16/16/8/16 images, table DISQUES), affiché par crans = stroboscope.
- Caméra : `js/camera.js`. Titres qui brûlent : `js/titles.js`. Poussière : `js/particles.js`.
- États, boucle unique, interface, fiche d'œuvre : `js/main.js`.

Mettre à jour `?v=N` dans `index.html` à chaque mise en ligne (cache navigateur).

## Crédits
Visuels provisoires : dossier de presse de l'exposition, © Hassan Hajjaj. Polices : Bodoni Moda et Manrope (SIL Open Font License).
