/* Le pot rouge « Bechar El Kheir » en vrai 3D : un tour (LatheGeometry) qui suit exactement la
   silhouette de la photo, et la photo projetée de face (le dos reçoit la même image en miroir).
   Géométrie et matériau partagés par tous les pots du site. */
import * as THREE from "three";

export const POT_H = 0.34;            // hauteur en mètres
let cache = null;

export function pot(loader) {
  if (cache) return cache;
  // silhouette (demi-largeur en px) relevée sur l'image 360 × 682, du bas vers le haut
  const prof = [[0, 0], [1, 60], [31, 120], [61, 142], [91, 150], [121, 155], [181, 155], [241, 158], [301, 162], [361, 164], [421, 168], [481, 174], [511, 177], [571, 178], [661, 175], [676, 150], [681, 0]];
  const PX = POT_H / 682, RMAX = 180 * PX;
  const pts = prof.map(([y, r]) => new THREE.Vector2(r * PX, y * PX));
  const geo = new THREE.LatheGeometry(pts, 40);
  // UV : projection de face (comme la photo) → u = position x, v = hauteur
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * RMAX), pos.getY(i) / POT_H);
  geo.translate(0, -POT_H / 2, 0);   // origine au centre
  geo.computeVertexNormals();
  const tex = loader.load("assets/objets/pot-bechar.webp");
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05, color: 0xffffff });
  cache = { geo, mat, rayon: RMAX * 0.95 };
  return cache;
}
