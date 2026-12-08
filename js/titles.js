/* Titres de chapitres en VRAIES lettres 3D (extrudées, avec biseau), posées au milieu du couloir.
   On avance vers eux, ils grandissent jusqu'à remplir l'écran, et la caméra passe à travers :
   les faces deviennent translucides de près, les tranches restent lumineuses, puis le titre
   s'efface une fois derrière nous. Le bassin les reflète. */
import * as THREE from "three";
import { TextGeometry, Font } from "three";
import { TITRES } from "./data.js";
import { textureTexte } from "./textures.js";

const LARGEUR_MAX = 5.6;   // largeur maxi d'une ligne (m) — le couloir fait 7 m
const Y = 2.75;

export async function creerTitres(scene) {
  const json = await (await fetch("assets/fonts/bodoni-caps.typeface.json")).json();
  const font = new Font(json);
  const titres = [];

  for (const T of TITRES) {
    const g = new THREE.Group(); g.position.set(0, Y, T.z); scene.add(g);
    const matFace = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.5, metalness: 0.1, emissive: 0x8d877c, transparent: true, opacity: 0 });
    const matTranche = new THREE.MeshStandardMaterial({ color: 0xf0e2c6, roughness: 0.22, metalness: 0.7, emissive: 0x5a4c38, transparent: true, opacity: 0 });
    const geos = T.lignes.map((l) => {
      const geo = new TextGeometry(l, { font, size: 1, depth: 0.16, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.007, bevelSegments: 2 });
      geo.computeBoundingBox(); return geo;
    });
    const larg = Math.max(...geos.map((g2) => g2.boundingBox.max.x - g2.boundingBox.min.x));
    const ech = LARGEUR_MAX / larg;
    const interligne = 1.02 * ech;
    geos.forEach((geo, i) => {
      const b = geo.boundingBox;
      geo.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -0.08);
      const m = new THREE.Mesh(geo, [matFace, matTranche]);
      m.scale.setScalar(ech);
      m.position.y = ((T.lignes.length - 1) / 2 - i) * interligne;
      m.renderOrder = 2;
      g.add(m);
    });
    // sous-titre
    const { texture, ratio } = textureTexte([T.sous], { taille: 64, couleur: "#d9d2c5", poids: 400 });
    const sh = 0.36;
    const sous = new THREE.Mesh(new THREE.PlaneGeometry(sh * ratio, sh), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
    sous.position.y = -((T.lignes.length - 1) / 2) * interligne - 0.62 * ech - 0.1;
    g.add(sous);
    titres.push({ z: T.z, g, matFace, matTranche, sous });
  }

  function maj(camZ, t) {
    for (const T of titres) {
      const d = camZ - T.z;                         // distance restante (négative = traversé)
      const entree = THREE.MathUtils.smoothstep(36 - d, 0, 16);        // apparaît au loin
      const sortie = 1 - THREE.MathUtils.smoothstep(-d, 0.2, 3.5);    // s'efface derrière nous
      const a = entree * sortie;
      const proche = THREE.MathUtils.smoothstep(7 - d, 0, 6);          // de près, les faces se vident
      T.matFace.opacity = a * (0.95 - proche * 0.62);
      T.matTranche.opacity = a;
      T.sous.material.opacity = a * (1 - proche);
      T.g.visible = a > 0.002;
      T.g.position.y = Y + Math.sin(t * 0.5 + T.z) * 0.04;   // flotte très légèrement
    }
  }
  return { maj };
}
