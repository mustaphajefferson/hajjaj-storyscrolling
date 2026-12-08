/* Les œuvres (paires gauche/droite) + les éléments communs à toutes les stations du mur :
   lampe de tableau en laiton, ombre de contact, petit cartel, et le texte écrit sur le mur qui
   se révèle quand on s'approche (clic). */
import * as THREE from "three";
import { COULOIR, PAIRES, TEXTE_OEUVRE } from "./data.js";
import { textureBloc } from "./textures.js";
import { ajouterLampe } from "./lights.js";

export const HAUT = 2.0;          // hauteur des œuvres (m)
export const CENTRE_Y = 2.05;     // centre des œuvres : un peu au-dessus des yeux

let ombreTex = null;
function textureOmbre() {
  if (ombreTex) return ombreTex;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.filter = "blur(16px)"; ctx.fillStyle = "rgba(0,0,0,0.9)"; ctx.fillRect(38, 38, 180, 180);
  return (ombreTex = new THREE.CanvasTexture(c));
}
const matLaiton = new THREE.MeshStandardMaterial({ color: 0xb8925a, metalness: 1, roughness: 0.35 });
const matAmpoule = new THREE.MeshBasicMaterial({ color: 0xfff0cf });

// groupe de station collé au mur : origine sur le mur, +z vers le centre du couloir
export function groupeMur(scene, cote, z) {
  const g = new THREE.Group();
  g.position.set(cote * (COULOIR.largeur / 2 - 0.01), 0, z);
  g.rotation.y = -cote * Math.PI / 2;
  scene.add(g);
  return g;
}

// petite lampe de tableau (barre en laiton + bras + fente lumineuse)
export function lampeTableau(largeur) {
  const lampe = new THREE.Group();
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, largeur, 16), matLaiton);
  barre.rotation.z = Math.PI / 2; lampe.add(barre);
  const fente = new THREE.Mesh(new THREE.BoxGeometry(largeur * 0.95, 0.01, 0.045), matAmpoule);
  fente.position.y = -0.04; lampe.add(fente);
  for (const s of [-0.4, 0.4]) {
    const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 8), matLaiton);
    bras.rotation.x = Math.PI / 2 - 0.5; bras.position.set(s * largeur, 0.1, -0.19); lampe.add(bras);
    const patte = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), matLaiton);
    patte.rotation.x = Math.PI / 2; patte.position.set(s * largeur, 0.2, -0.39); lampe.add(patte);
  }
  return lampe;
}

export function ombreContact(l, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: textureOmbre(), transparent: true, depthWrite: false, opacity: 0.8 }));
  m.scale.set(l * 1.22, h * 1.2, 1);
  return m;
}

// texte écrit sur le mur, à gauche (titre) et à droite (paragraphes) de l'élément
export function texteMur(g, { date, titre, technique, paragraphes }, largeurElement, centreY) {
  const blocs = [];
  const gauche = textureBloc([
    { texte: date, taille: 34, couleur: "#a9a398", apres: 30 },
    { texte: titre, police: "Bodoni Moda", taille: 92, interligne: 1.02, couleur: "#e9e3d7", majuscules: true, apres: 34 },
    ...technique.map((t) => ({ texte: t, taille: 34, couleur: "#a9a398", interligne: 1.4 })),
  ], 760);
  const droite = textureBloc(paragraphes.map((p, i) => ({ texte: p, taille: 34, couleur: "#c7c1b5", interligne: 1.6, apres: 26, lettrine: i === 0 })), 820);
  const LG = 1.35, LD = 1.45;
  for (const [tex, larg, sens] of [[gauche, LG, -1], [droite, LD, 1]]) {
    const h = larg / tex.ratio;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(larg, h), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    // en haut aligné avec le haut de l'élément, comme une mise en page de livre
    m.position.set(sens * (largeurElement / 2 + 0.38 + larg / 2), centreY + HAUT * 0.42 - h / 2, 0.012);
    g.add(m); blocs.push(m);
  }
  return blocs;
}

export function creerOeuvres(scene, loader, renderer) {
  const items = [];
  const matCote = new THREE.MeshStandardMaterial({ color: 0xe4ded3, roughness: 0.6 });
  const aniso = renderer.capabilities.getMaxAnisotropy();

  for (const paire of PAIRES) {
    for (const [cote, o] of [[-1, paire.g], [1, paire.d]]) {
      const g = groupeMur(scene, cote, paire.z);
      const it = { type: "oeuvre", ...o, cote, z: paire.z, groupe: g, survol: 0, k: 0, hauteurVue: HAUT };

      const tex = loader.load(`assets/oeuvres/${o.img}.jpg`, (t) => {
        const r = t.image.width / t.image.height;
        tirage.scale.x = r;
        ombre.scale.set(r * HAUT * 1.22, HAUT * 1.2, 1);
        it.textes = texteMur(g, { date: o.date, titre: o.titre, technique: ["Hassan Hajjaj", "Tirage Lambda métallique,", "cadre d'objets", "Visuel provisoire"], paragraphes: TEXTE_OEUVRE }, r * HAUT, CENTRE_Y);
      });
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
      const matImg = new THREE.MeshStandardMaterial({ map: tex, color: 0xd6d6d6, roughness: 0.82, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
      const tirage = new THREE.Mesh(new THREE.BoxGeometry(HAUT, HAUT, 0.07), [matCote, matCote, matCote, matCote, matImg, matCote]);
      tirage.scale.x = 0.75; tirage.position.set(0, CENTRE_Y, 0.05);
      g.add(tirage);
      const ombre = ombreContact(HAUT * 0.75, HAUT); ombre.position.set(0.05, CENTRE_Y - 0.1, 0.012); g.add(ombre);
      const lampe = lampeTableau(0.62); lampe.position.set(0, CENTRE_Y + HAUT / 2 + 0.3, 0.4); g.add(lampe);

      it.cible = tirage; it.cibles = [tirage]; it.matImg = matImg;
      it.lampe = ajouterLampe(g, new THREE.Vector3(0, CENTRE_Y + HAUT / 2 + 1.9, 1.7), new THREE.Vector3(0, CENTRE_Y - 0.1, 0), 1);
      it.maj = (dt) => {
        matImg.emissiveIntensity = it.survol * 0.06;
        it.lampe.bonus = it.survol;
        if (it.textes) for (const m of it.textes) m.material.opacity = THREE.MathUtils.smoothstep(it.k, 0.35, 1) * 0.95;
      };
      tirage.userData.station = it;
      items.push(it);
    }
  }
  return items;
}
