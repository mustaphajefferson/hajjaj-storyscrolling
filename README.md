# Hassan Hajjaj — My Rock Stars · storyscrolling

Site autonome en storyscrolling pour l'expo « Hassan Hajjaj : My Rock Stars »
(Musée de la musique, Philharmonie de Paris, 22 sept. 2026 → 25 avr. 2027).
Projet étudiant LISAA, workshop storyscrolling.

**En ligne :** https://mustaphajefferson.github.io/hajjaj-storyscrolling/

Concept : « on démonte le portrait ». Le portrait se construit calque par calque, puis on plonge
dans chaque élément (canette, natte, logos, lunettes, instrument). Chaque plongée ouvre une scène.
Le portrait perd l'élément, puis se réassemble et recule dans le mur des stars. Final : « À ton tour de poser » + billetterie.

## Comment livrer tes fichiers (pour goat)

Tu n'as rien à coder. **Dépose le fichier au bon endroit, avec le bon nom, et il remplace tout seul le bloc provisoire.**
Formats acceptés : `.webp`, `.png`, `.svg` ou `.jpg` (le site essaie dans cet ordre).
Sur le site, chaque bloc provisoire porte une étiquette noire avec son nom de fichier. Touche **T** pour masquer les étiquettes.

### 1. Le portrait principal (`assets/portrait/`)
Un calque = un fichier. **Tous au même format : 2000 × 2500 px (4:5), PNG transparent**, exportés depuis le même plan de travail
pour qu'ils se superposent pile. Du fond vers l'avant :

| Fichier | Contenu | Scène où on plonge dedans |
|---|---|---|
| `01-fond-natte.png` | le fond (natte, tapis, tissu) | 3 · Larache |
| `02-modele.png` | la personne seule (détourée) | — |
| `03-vetements.png` | les vêtements / logos détournés | 4 · Londres |
| `04-instrument.png` | guitare, guembri, enceinte… | 6 · La musique |
| `05-lunettes.png` | les lunettes | 5 · Habiller ses stars |
| `06-cadre-canettes.png` | le cadre d'objets (centre transparent) | 2 · Andy Wahloo |

Astuce Illustrator/Photoshop : un calque par élément, « Exporter les calques en fichiers » avec le plan de travail entier.

### 2. Les scènes de plongée (`assets/scenes/s2-canette/` … `s6-musique/`)
Chaque scène a **3 plans** pour l'effet de profondeur (parallaxe). Format paysage 2400 × 1600 px conseillé.

- `plan-1-fond.png` : le fond, plein (motif, couleur, texture). Il déborde un peu, prévois de la marge.
- `plan-2-milieu.png` : le décor du milieu, **transparent** en haut (caisses, maisons, rue…).
- `plan-3-avant.png` : un objet seul, **transparent**, au premier plan (canette, polaroid, logo, lunettes, guembri).

Dossiers : `s2-canette`, `s3-natte`, `s4-logos`, `s5-lunettes`, `s6-musique`.

### 3. Le mur My Rock Stars (`assets/mur/`)
`portrait-01.jpg` … `portrait-14.jpg` : les autres portraits de l'expo, format 4:5 (ex. 800 × 1000 px). Recadrés automatiquement.

### 4. Final (`assets/final/`)
- `cadre-vide.png` : un cadre d'objets vide (4:5, centre transparent).
- `intro-fond.jpg` (facultatif) : fond de l'écran d'accueil.

### Poids
Vise moins de 500 Ko par image (WebP idéal : squoosh.app). Le site doit rester léger.

## Technique (pour Claude)
- HTML/CSS/JS statique, sans build. GSAP 3 + ScrollTrigger + Lenis copiés dans `vendor/`.
- `js/main.js` : une seule timeline maître pilote le portrait des scènes 1 à 7 (pas de conflit en sautant de chapitre).
- Plongées : `<section class="dive" data-layer="…" data-focus="x y" data-color="…">` dans `index.html`.
- Lien billetterie : constante `BILLETTERIE` en haut de `js/main.js`.
- Test local : `python3 -m http.server` puis http://localhost:8000.

Crédits photo : © Hassan Hajjaj (à compléter image par image dans le pied de page). Site non officiel.
