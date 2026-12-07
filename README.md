# Hassan Hajjaj — My Rock Stars · site storyscrolling

En ligne : https://mustaphajefferson.github.io/hajjaj-storyscrolling/
Projet étudiant LISAA, site non officiel. On construit le site brique par brique : pour l'instant, la **home** seulement.

## Home
- Mot arabe géant **نجومي** (« mes étoiles », un clin d'œil à *My Rock Stars*), avec le nom de l'artiste, le titre de l'expo, le lieu et les dates.
- Portrait : l'acrobate découpé, sur la texture à carrés, dans un cadre de pots Bechar El Kheir.
- Fond : des rangées d'objets qui défilent sur des étagères colorées.

Interactions :
- **Clic sur le cadre** : nouvelle « édition » du portrait (couleurs du cadre, des pots, de la texture et des rangées), comme ses variations en série.
- **L'acrobate** penche avec la souris et retrouve son équilibre ; au clic, il saute.
- **Les pots** se soulèvent à l'approche du curseur et ondulent en permanence.
- **Les objets des rangées** : survol = zoom, clic = saut ; la souris change le sens et la vitesse du défilement, la molette met le turbo.
- **Le mot arabe** : des échos colorés suivent la souris ; au clic, il rebondit.
- **Clic dans le vide** : explosion d'étoiles et d'objets. Le curseur est une étoile. Tout est en parallaxe 3D.

## Fichiers
- `assets/home/` : `acrobate.webp`, `pot-bechar.webp`, `texture-carres.webp` (et la source `texture-carres-source.svg`).
- `assets/home/rangees/` : les objets qui défilent. Les `provisoire-*` sont à remplacer par tes découpes (PNG transparent, environ 300 px de haut). Je les ajoute à la liste `ROW_OBJECTS` dans `js/home.js`.
- Code : `index.html`, `css/home.css`, `js/home.js`, et GSAP dans `vendor/`. Pas de build.
