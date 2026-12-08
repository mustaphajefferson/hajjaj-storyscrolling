/* Les œuvres : par paires gauche/droite. Chaque œuvre = tirage avec épaisseur, ombre de contact,
   petite lampe de tableau en laiton, étiquette sur le mur. Un petit groupe de vraies lumières (spots)
   suit les paires les plus proches : elles s'allument à l'approche, une paire à la fois. */
import * as THREE from "three";
import { COULOIR, PAIRES } from "./data.js";
import { textureTexte } from "./textures.js";

const HAUT = 2.15;          // hauteur des œuvres (m)
const CENTRE_Y = 2.45;      // hauteur du centre des œuvres
const NB_SPOTS = 6;         // lumières réelles (3 paires) : coût constant quel que soit le nombre d'œuvres

function textureOmbre() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.filter = "blur(18px)"; ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(40, 40, 176, 176);
  return new THREE.CanvasTexture(c);
}

export function creerOeuvres(scene, loader, renderer) {
  const W = COULOIR.largeur;
  const oeuvres = [];
  const ombreTex = textureOmbre();
  const matLaiton = new THREE.MeshStandardMaterial({ color: 0xc9a25e, metalness: 1, roughness: 0.32 });
  const matCote = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.5 });
  const matAmpoule = new THREE.MeshBasicMaterial({ color: 0xfff1d0 });
  const aniso = renderer.capabilities.getMaxAnisotropy();

  PAIRES.forEach((paire, ip) => {
    for (const [cote, o] of [[-1, paire.g], [1, paire.d]]) {
      const g = new THREE.Group();
      g.position.set(cote * (W / 2 - 0.01), 0, paire.z);
      g.rotation.y = -cote * Math.PI / 2;       // face au centre du couloir
      scene.add(g);

      const tex = loader.load(`assets/oeuvres/${o.img}.jpg`, (t) => {
        const r = t.image.width / t.image.height;
        tirage.scale.set(r, 1, 1); ombre.scale.set(r * HAUT * 1.25, HAUT * 1.25, 1);
        lampe.scale.x = Math.max(0.55, r * 0.75);
        etiquette.position.x = (r * HAUT) / 2 + 0.25 + etiquette.userData.w / 2;
      });
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
      const matImg = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
      // tirage : HAUT × HAUT à l’échelle 1 ; scale.x = rapport largeur/hauteur de l’image ; 7 cm d’épaisseur
      const tirage = new THREE.Mesh(new THREE.BoxGeometry(HAUT, HAUT, 0.07), [matCote, matCote, matCote, matCote, matImg, matCote]);
      tirage.scale.set(0.75, 1, 1);
      tirage.position.set(0, CENTRE_Y, 0.06);
      g.add(tirage);

      const ombre = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false, opacity: 0.75 }));
      ombre.position.set(0.04, CENTRE_Y - 0.09, 0.012); ombre.scale.set(HAUT, HAUT * 1.25, 1);
      g.add(ombre);

      // lampe de tableau : barre en laiton + deux bras vers le mur + fente lumineuse dessous
      const lampe = new THREE.Group();
      const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 16), matLaiton);
      barre.rotation.z = Math.PI / 2; lampe.add(barre);
      const fente = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.012, 0.05), matAmpoule);
      fente.position.y = -0.045; lampe.add(fente);
      for (const s of [-0.38, 0.38]) {
        const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 8), matLaiton);
        bras.rotation.x = Math.PI / 2 - 0.45; bras.position.set(s, 0.1, -0.2); lampe.add(bras);
      }
      lampe.position.set(0, CENTRE_Y + HAUT / 2 + 0.32, 0.42);
      g.add(lampe);

      // étiquette sur le mur, en haut à côté de l'œuvre (comme dans la référence)
      const { texture: tt, ratio } = textureTexte([o.titre], { taille: 56, couleur: "#c9c3b8", poids: 400 });
      const eh = 0.16, ew = eh * ratio;
      const etiquette = new THREE.Mesh(new THREE.PlaneGeometry(ew, eh), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, opacity: 0.0 }));
      etiquette.userData.w = ew;
      etiquette.position.set(HAUT * 0.375 + 0.25 + ew / 2, CENTRE_Y + HAUT / 2 - 0.15, 0.02);
      g.add(etiquette);

      const it = { ...o, cote, paire: ip, z: paire.z, groupe: g, tirage, matImg, etiquette, survol: 0, lumiere: 0 };
      tirage.userData.oeuvre = it;
      oeuvres.push(it);
    }
  });

  // les spots réels : réassignés aux 3 paires les plus proches de la caméra
  const spots = [];
  for (let i = 0; i < NB_SPOTS; i++) {
    const s = new THREE.SpotLight(0xffe2b0, 0, 11, 0.78, 0.6, 1.3);
    scene.add(s); scene.add(s.target);
    spots.push(s);
  }

  function maj(camZ, dt, intensiteMax = 1, focus = null, k = 0) {
    // révélation progressive : chaque œuvre s'allume quand la caméra approche, s'éteint derrière
    for (const it of oeuvres) {
      const d = it.z - camZ;                                  // >0 : l'œuvre est derrière nous
      const cible = d > 4 ? 0.05 : THREE.MathUtils.clamp(1 - (-d - 3) / 16, 0.05, 1);
      it.lumiere += (cible - it.lumiere) * (1 - Math.exp(-dt * 2.2));
      it.matImg.emissiveIntensity = it.survol * 0.18;
      it.etiquette.material.opacity = (0.5 + it.survol * 0.5) * it.lumiere * (it === focus ? 1 - k : 1);
    }
    // paires les plus proches devant / autour de la caméra
    const proches = PAIRES.map((p, i) => ({ i, d: Math.abs(p.z - camZ + 3) })).sort((a, b) => a.d - b.d).slice(0, NB_SPOTS / 2);
    proches.forEach((p, k) => {
      for (const c of [0, 1]) {
        const it = oeuvres[p.i * 2 + c], s = spots[k * 2 + c];
        const lp = new THREE.Vector3(0, CENTRE_Y + HAUT / 2 + 0.25, 0.55); it.groupe.localToWorld(lp);
        const tp = new THREE.Vector3(0, CENTRE_Y - 0.25, 0); it.groupe.localToWorld(tp);
        s.position.copy(lp); s.target.position.copy(tp);
        s.intensity = 85 * it.lumiere * (1 + it.survol * 0.35) * intensiteMax;
      }
    });
  }

  return { oeuvres, maj, cibles: oeuvres.map((o) => o.tirage) };
}

export { CENTRE_Y };
