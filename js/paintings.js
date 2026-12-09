/* Les œuvres (paires gauche/droite) + les éléments communs à toutes les stations du mur :
   lampe de tableau en laiton, ombre de contact, petit cartel, et le texte écrit sur le mur qui
   se révèle quand on s'approche (clic). */
import * as THREE from "three";
import { COULOIR, OEUVRES, TEXTE_OEUVRE, TEXTE_MUR } from "./data.js";
import { textureBloc } from "./textures.js";
import { ajouterLampe } from "./lights.js";

export const HAUT = 2.0;          // hauteur des œuvres (m)
export const CENTRE_Y = 2.25;     // centre des œuvres : un peu au-dessus des yeux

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
    bras.rotation.x = Math.atan2(-0.39, 0.2); bras.position.set(s * largeur, 0.1, -0.195); lampe.add(bras);   // de la barre à la patte murale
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

// Animation d'écriture : les lignes apparaissent l'une après l'autre, de gauche à droite, avec une pointe
// d'encre dorée au bout du trait et un léger flou qui se resserre.
const vertEcrit = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const fragEcrit = `
  uniform sampler2D map, ordre; uniform float uP; varying vec2 vUv;
  void main(){
    vec4 o = texture2D(ordre, vec2(0.5, vUv.y));
    if (o.r > 0.999) discard;
    float local = (uP - o.r) / max(o.g, 0.004);            // 0 → 1 le long de la ligne
    float x = vUv.x / max(o.b, 0.05);
    float bord = local - x;
    if (bord < 0.0) discard;
    float net = smoothstep(0.0, 0.25, bord);
    vec2 flou = vec2((1.0 - net) * 0.004, 0.0);
    vec4 c = (texture2D(map, vUv) + texture2D(map, vUv + flou) + texture2D(map, vUv - flou)) / 3.0;
    vec3 encre = mix(vec3(1.0, 0.78, 0.4), vec3(1.0), net);
    gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * encre, c.a * (0.25 + 0.75 * net) * 0.95);
  }`;

// fait avancer l'écriture des textes d'une station (s'écrit quand on s'est approché, s'efface vite en partant)
export function ecrireTextes(it, dt) {
  if (!it.textes) return;
  const cible = it.k > 0.6 ? 1 : 0;
  it.ecrit = it.ecrit || 0;
  it.ecrit = cible ? Math.min(1, it.ecrit + dt * 0.19) : Math.max(0, it.ecrit - dt * 1.5);
  it.textes.forEach((m, i) => {
    const p = THREE.MathUtils.clamp(it.ecrit * 1.5 - i * 0.45, 0, 1);
    m.material.uniforms.uP.value = p; m.visible = p > 0;
  });
}

// texte écrit sur le mur, à gauche (titre) et à droite (paragraphes) de l'élément
export function texteMur(g, { date, titre, technique, paragraphes }, largeurElement, centreY) {
  const blocs = [];
  if (!TEXTE_MUR) return blocs;
  const gauche = textureBloc([
    { texte: date, taille: 40, poids: 600, couleur: "#bdb6aa", apres: 30 },
    { texte: titre, police: "Alfa Slab One", taille: 84, interligne: 1.12, couleur: "#f1ebdf", majuscules: true, apres: 34 },
    ...technique.map((t) => ({ texte: t, taille: 40, poids: 500, couleur: "#bdb6aa", interligne: 1.4 })),
  ], 760);
  // gros corps de texte (on le lit de loin, quand on s'est approché) : moins de mots par ligne
  const droite = textureBloc(paragraphes.map((p, i) => ({ texte: p, taille: 50, poids: 500, couleur: "#ddd7cb", interligne: 1.5, apres: 30, lettrine: i === 0 })), 820);
  const LG = 1.35, LD = 1.45;
  for (const [tex, larg, sens] of [[gauche, LG, -1], [droite, LD, 1]]) {
    const h = larg / tex.ratio;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(larg, h), new THREE.ShaderMaterial({
      uniforms: { map: { value: tex.texture }, ordre: { value: tex.ordre }, uP: { value: 0 } },
      vertexShader: vertEcrit, fragmentShader: fragEcrit, transparent: true, depthWrite: false, toneMapped: false }));
    m.visible = false;
    // en haut aligné avec le haut de l'élément, comme une mise en page de livre
    m.position.set(sens * (largeurElement / 2 + 0.28 + larg / 2), centreY + HAUT * 0.42 - h / 2, 0.012);
    g.add(m); blocs.push(m);
  }
  return blocs;
}

export function creerOeuvres(scene, loader, renderer) {
  const items = [];
  const matCote = new THREE.MeshStandardMaterial({ color: 0xe4ded3, roughness: 0.6 });
  const aniso = renderer.capabilities.getMaxAnisotropy();

  for (const o of OEUVRES) {
    {
      const cote = o.cote;
      const g = groupeMur(scene, cote, o.z);
      const it = { type: "oeuvre", ...o, sous: o.date, cote, z: o.z, groupe: g, survol: 0, k: 0, hauteurVue: HAUT };

      const tex = loader.load(`assets/oeuvres/${o.img}.jpg`, (t) => {
        const r = t.image.width / t.image.height;
        // annotations : un point sur un détail de la photo + une explication (u, v depuis le haut à gauche)
        it.notes = (o.notes || []).map(([u, v, t]) => ({ p: new THREE.Vector3((u - 0.5) * r * HAUT, CENTRE_Y + (0.5 - v) * HAUT, 0.095), u, t }));
        tirage.scale.x = r; it.cadreNotes = { w: r * HAUT, cy: CENTRE_Y };
        ombre.scale.set(r * HAUT * 1.22, HAUT * 1.2, 1);
        it.textes = texteMur(g, { date: o.date, titre: o.titre, technique: ["Hassan Hajjaj", "Tirage Lambda métallique,", "cadre d'objets", "Visuel provisoire"], paragraphes: o.texte || TEXTE_OEUVRE }, r * HAUT, CENTRE_Y);
      });
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
      const matImg = new THREE.MeshStandardMaterial({ map: tex, color: 0xc4c4c4, roughness: 0.82, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
      const tirage = new THREE.Mesh(new THREE.BoxGeometry(HAUT, HAUT, 0.07), [matCote, matCote, matCote, matCote, matImg, matCote]);
      tirage.scale.x = 0.75; tirage.position.set(0, CENTRE_Y, 0.05);
      g.add(tirage);
      const ombre = ombreContact(HAUT * 0.75, HAUT); ombre.position.set(0.05, CENTRE_Y - 0.1, 0.012); g.add(ombre);
      const lampe = lampeTableau(0.62); lampe.position.set(0, CENTRE_Y + HAUT / 2 + 0.3, 0.4); g.add(lampe);

      it.cible = tirage; it.cibles = [tirage]; it.matImg = matImg;
      it.lampe = ajouterLampe(g, new THREE.Vector3(0, CENTRE_Y + HAUT / 2 + 1.9, 1.7), new THREE.Vector3(0, CENTRE_Y - 0.1, 0), 0.36);
      it.maj = (dt) => {
        matImg.emissiveIntensity = it.survol * 0.06;
        it.lampe.bonus = it.survol;
        ecrireTextes(it, dt);
      };
      tirage.userData.station = it;
      items.push(it);
    }
  }
  return items;
}
