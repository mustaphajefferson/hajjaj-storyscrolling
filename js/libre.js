/* Emplacement libre (à définir avec goat) : un cadre « à la Hajjaj » fait de petits pots alignés,
   vide au centre, avec juste « à venir » écrit sur le mur. */
import * as THREE from "three";
import { LIBRE } from "./data.js";
import { groupeMur } from "./paintings.js";
import { ajouterLampe } from "./lights.js";
import { pot, POT_H } from "./objets.js";
import { textureTexte } from "./textures.js";

export function creerLibre(scene, loader) {
  const g = groupeMur(scene, LIBRE.cote, LIBRE.z);
  const { geo, mat, rayon } = pot(loader);
  const L = 2.2, H = 2.4, CY = 2.05, e = 0.42, pasX = rayon * 2 * e + 0.012, pasY = POT_H * e + 0.012;
  const pos = [];
  for (let x = -L / 2; x <= L / 2 + 1e-3; x += pasX) { pos.push([x, CY + H / 2]); pos.push([x, CY - H / 2]); }
  for (let y = CY - H / 2 + pasY; y < CY + H / 2 - pasY / 2; y += pasY) { pos.push([-L / 2, y]); pos.push([L / 2, y]); }
  const im = new THREE.InstancedMesh(geo, mat, pos.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(e, e, e);
  pos.forEach(([x, y], i) => { m.compose(new THREE.Vector3(x, y, 0.05), q, s); im.setMatrixAt(i, m); });
  g.add(im);
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.1, H - 0.12), new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.9 }));
  fond.position.set(0, CY, 0.02); g.add(fond);
  const t = textureTexte(["À VENIR"], { police: "Bodoni Moda", taille: 120, couleur: "#a9a398", espacement: 12 });
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9 / t.ratio), new THREE.MeshBasicMaterial({ map: t.texture, transparent: true, depthWrite: false, opacity: 0.7 }));
  txt.position.set(0, CY, 0.03); g.add(txt);
  ajouterLampe(g, new THREE.Vector3(0, CY + H / 2 + 1.9, 1.7), new THREE.Vector3(0, CY - 0.1, 0), 0.8);
}
