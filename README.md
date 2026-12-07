# Hassan Hajjaj — My Rock Stars · storyscrolling (V2)

Site autonome en storyscrolling pour l'expo « Hassan Hajjaj : My Rock Stars »
(Musée de la musique, Philharmonie de Paris, 22 sept. 2026 → 25 avr. 2027). Projet étudiant LISAA.

**En ligne :** https://mustaphajefferson.github.io/hajjaj-storyscrolling/

## Le principe
Un **monde-collage géant** que la caméra traverse au scroll : diagonales, bascules, virages, plongée au cœur d'un mandala, puis vue d'ensemble.
Le fond est un **kaléidoscope** fait des motifs de Hajjaj. Tout reste animé quand on arrête de scroller.
Le parcours compte 10 stations, chacune racontée **dans le style actuel de Hajjaj** (cadre d'objets, étagères d'objets du quotidien, motifs) :

Accueil · 01 Larache · 02 Le départ · 03 Londres · 04 La mode · 05 Andy Wahloo · 06 Kesh Angels · 07 Le studio · 08 La musique · 09 My Rock Stars · 10 À ton tour + billetterie

Le texte est réduit au minimum : le titre de l'expo à l'accueil, puis un lieu ou une date par station.

## Comment livrer tes fichiers (pour goat)
Tu n'as rien à coder. **Un fichier déposé au bon endroit, avec le bon nom, remplace tout seul le bloc provisoire.**
Formats : `.webp`, `.png` ou `.jpg`. Sur le site, appuie sur **T** pour afficher le nom de fichier attendu sur chaque élément.

### Stations (`assets/stations/<station>/`)
Dossiers : `01-larache`, `02-depart`, `03-londres`, `04-mode`, `05-andy-wahloo`, `06-kesh-angels`, `07-studio`, `08-musique`.
Chaque station a 3 profondeurs, pour la parallaxe :
- `fond.png` : le fond plein (motif, natte, tissu…), environ **1900 × 1190 px**.
- `visuel.png` : l'image centrale au format 4:5 (**760 × 950 px**), celle qui est dans le cadre d'objets.
- `avant.png` : le premier plan, **transparent**, en **1700 × 1050 px** (des objets qui débordent, des feuilles, des étiquettes…).

Pour la station 07, le visuel est le portrait en calques : voir ci-dessous.

### Portrait en calques, pour la station 07 (`assets/portrait/`)
Il faut 6 PNG transparents, **tous en 760 × 950 px**, exportés depuis le même plan de travail :
`01-fond-natte`, `02-modele`, `03-vetements`, `04-instrument`, `05-lunettes`, `06-cadre-canettes`.
Ils arrivent éclatés et se rassemblent quand la caméra arrive.

### Objets (`assets/objets/`)
Ce sont les objets découpés qui composent les cadres, les étagères, les mandalas et le collage. Il faut des PNG **transparents**, avec un objet seul par fichier, d'environ 300 px.
Noms à respecter : `canette`, `lunettes`, `etoile`, `fleur`, `enceinte`, `caisse`, `logo`, `babouche`, `theiere`, `vinyle`, `polaroid`, `valise`, `bateau`, `timbre`, `pneu`, `chapeau`, `cheval`, `guembri`, `moto`.
Un seul fichier remplace toutes les occurrences de l'objet.

### Textures (`assets/textures/`)
- `texture-01` … `texture-14` : les motifs du collage (natte, pois, wax, étoiles, canettes, monogramme, chevrons, fleurs, zellige, rayures…), en carré de 256 à 512 px, **raccordables** (ils se répètent).
- `kaleido.jpg` : l'image qui nourrit le kaléidoscope de fond, en carré de 1024 px. Un mélange de motifs et d'objets marche très bien.

### Photos (`assets/photos/`)
`photo-01` … `photo-14` : les œuvres de Hajjaj éparpillées dans le collage, au format 4:5. Elles forment le mur « My Rock Stars » dans la vue d'ensemble.

### Final (`assets/final/`)
`cadre-vide.png` : un cadre d'objets vide (4:5, centre transparent).

### Poids
Vise moins de 400 Ko par image (WebP idéal, avec squoosh.app).

## Technique (pour Claude)
- Site statique sans build. Les bibliothèques sont dans `vendor/` : PixiJS 8 (monde 2D sur GPU), GSAP 3 + ScrollTrigger, Lenis.
- `js/textures.js` : motifs, objets et placeholders générés en Canvas 2D.
- `js/kaleido.js` : kaléidoscope en shader WebGL.
- `js/main.js` contient :
  - `ST` (les stations : position, rotation, échelle, motif, objets) ;
  - `buildWorld` / `buildStation` (le collage) ;
  - `buildTimeline` (le trajet de la caméra, scrubbé au scroll) ;
  - le ticker (respiration de la caméra, parallaxe souris, kaléidoscope piloté par la vitesse de scroll).
- Le remplacement des assets est géré par `texture(clé, cheminAsset, générateur)` et `swapAssets()`.
- Test local : `python3 -m http.server`, puis ouvrir http://localhost:8000.

La V1 (zoom/dézoom classique) reste dans l'historique git (commit « Squelette storyscrolling »).
Crédits photo : © Hassan Hajjaj, à compléter image par image dans le pied de page. Site non officiel.
