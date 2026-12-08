/* Le présentoir de lunettes (comme chez un vendeur du souk). On clique sur une paire : elle s'envole vers
   nous, on la « met », et tout le couloir se teinte de la couleur des verres. Elle reste sur le nez
   pendant la visite jusqu'à ce qu'on l'enlève (bouton, ou clic sur une autre paire). */
import * as THREE from "three";
import { LUNETTES } from "./data.js";
import { groupeMur, texteMur, ecrireTextes } from "./paintings.js";
import { ajouterLampe } from "./lights.js";

const PAIRES = [
  { forme: "coeur", verre: "#ff2d7a", monture: "#ffffff", teinte: "rgba(255,45,122,.42)" },
  { forme: "rond", verre: "#ffd400", monture: "#111111", teinte: "rgba(255,212,0,.36)" },
  { forme: "etoile", verre: "#2c6fb7", monture: "#e7c98a", teinte: "rgba(44,111,183,.45)" },
  { forme: "carre", verre: "#49b33a", monture: "#c0262d", teinte: "rgba(73,179,58,.4)" },
  { forme: "coeur", verre: "#c0262d", monture: "#111111", teinte: "rgba(220,30,40,.42)" },
  { forme: "rond", verre: "#8e5ba8", monture: "#ffffff", teinte: "rgba(142,91,168,.45)" },
];

function formeVerre(nom, r) {
  const s = new THREE.Shape();
  if (nom === "coeur") {
    s.moveTo(0, -r * 0.95);
    s.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 1.05, r * 1.05, 0, r * 0.45);
    s.bezierCurveTo(r * 1.05, r * 1.05, r * 1.3, -r * 0.1, 0, -r * 0.95);
  } else if (nom === "etoile") {
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.5 : r * 1.05; k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  } else if (nom === "carre") {
    const c = r * 0.9; s.moveTo(-c, -c * 0.8); s.lineTo(c, -c * 0.8); s.lineTo(c, c * 0.8); s.lineTo(-c, c * 0.8);
  } else s.absarc(0, 0, r, 0, Math.PI * 2, false);
  return s;
}

function paire(P) {
  const g = new THREE.Group(), r = 0.075;
  const monture = new THREE.MeshStandardMaterial({ color: P.monture, roughness: 0.35, metalness: 0.1 });
  const verre = new THREE.MeshStandardMaterial({ color: P.verre, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85, emissive: P.verre, emissiveIntensity: 0.15 });
  for (const sx of [-1, 1]) {
    const f = formeVerre(P.forme, r);
    // monture = forme agrandie, épaisse ; verre = la forme, devant
    const geoM = new THREE.ExtrudeGeometry(formeVerre(P.forme, r * 1.22), { depth: 0.012, bevelEnabled: false });
    const m = new THREE.Mesh(geoM, monture); m.position.set(sx * r * 1.25, 0, 0); g.add(m);
    const v = new THREE.Mesh(new THREE.ShapeGeometry(f), verre); v.position.set(sx * r * 1.25, 0, 0.0135); g.add(v);
    const branche = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.16), monture); branche.position.set(sx * r * 2.35, r * 0.25, -0.08); g.add(branche);
  }
  const pont = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), monture); pont.position.set(0, r * 0.35, 0.006); g.add(pont);
  return g;
}

export function creerLunettes(scene, camera) {
  const L = LUNETTES;
  const g = groupeMur(scene, L.cote, L.z);
  const it = { type: "lunettes", ...L, groupe: g, survol: 0, k: 0, hauteurVue: 2.0, interactif: true, titre: "Lunettes" };

  // panneau du présentoir : tissu rose à pois, cadre en bois, petites patères
  const c = document.createElement("canvas"); c.width = c.height = 512; const ctx = c.getContext("2d");
  ctx.fillStyle = "#e6007e"; ctx.fillRect(0, 0, 512, 512); ctx.fillStyle = "#f4f2ee";
  for (let y = 0; y < 512; y += 48) for (let x = (y / 48 % 2) * 24; x < 512; x += 48) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2.2);
  const PW = 1.5, PH = 1.65, PY = 2.05;
  const panneau = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 0.04), [0, 0, 0, 0, 0, 0].map((_, i) => i === 4 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: 0x3a2516 })));
  panneau.position.set(0, PY, 0.02); g.add(panneau);
  const bois = new THREE.MeshStandardMaterial({ color: 0x3a2516, roughness: 0.6 });
  for (const [w, h, x, y] of [[PW + 0.1, 0.05, 0, PY + PH / 2], [PW + 0.1, 0.05, 0, PY - PH / 2], [0.05, PH, -PW / 2, PY], [0.05, PH, PW / 2, PY]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), bois); b.position.set(x, y, 0.035); g.add(b); }
  // un miroir rond en haut (pour « essayer »)
  const miroir = new THREE.Mesh(new THREE.CircleGeometry(0.16, 40), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.2, roughness: 0.15 }));
  miroir.position.set(0, PY + PH / 2 + 0.25, 0.02); g.add(miroir);

  const lunettes = PAIRES.map((P, i) => {
    const m = paire(P);
    const col = i % 2, lig = Math.floor(i / 2);
    m.position.set((col - 0.5) * 0.62, PY + 0.5 - lig * 0.5, 0.2);
    m.userData.repos = m.position.clone();
    m.traverse((o) => { if (o.isMesh) o.userData = { station: it, paire: i }; });
    const patere = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xb8925a, metalness: 1, roughness: 0.3 }));
    patere.rotation.x = Math.PI / 2; patere.position.set(m.position.x, m.position.y + 0.02, 0.08); g.add(patere);
    g.add(m); return m;
  });
  const cibles = []; lunettes.forEach((m) => m.traverse((o) => o.isMesh && cibles.push(o)));

  // le filtre coloré à l'écran + le bouton pour enlever
  const teinte = document.createElement("div"); teinte.className = "teinte"; document.body.appendChild(teinte);
  const enlever = document.createElement("button"); enlever.className = "enlever"; enlever.type = "button"; enlever.textContent = "Enlever les lunettes"; document.body.appendChild(enlever);
  let portee = -1, envol = null;
  function porter(i) {
    if (portee === i) { retirer(); return; }
    if (portee >= 0) retirer();
    portee = i; envol = { i, t: 0, de: lunettes[i].position.clone() };
  }
  function retirer() {
    if (portee < 0) return;
    const m = lunettes[portee]; m.visible = true; m.position.copy(m.userData.repos); m.scale.setScalar(1);
    portee = -1; document.body.classList.remove("teinte-on"); teinte.style.background = "";
  }
  enlever.addEventListener("click", retirer);

  it.cible = new THREE.Object3D(); it.cible.position.set(0, PY + 0.1, 0); g.add(it.cible);
  it.cibles = cibles;
  it.lampe = ajouterLampe(g, new THREE.Vector3(0, 4.3, 1.6), new THREE.Vector3(0, PY, 0), 1);
  texteMur(g, { date: "Lunettes", titre: "Essayez", technique: ["Cliquez sur une paire", "pour voir la vie en couleur"], paragraphes: ["Texte provisoire. Lunettes cœur, montures monochromes, verres colorés : chez Hajjaj, les modèles regardent souvent l'objectif à travers une couleur."] }, PW, PY)
    .forEach((m) => (it.textes ||= []).push(m));

  it.saisir = (hit) => { const i = hit.object.userData.paire; if (i === undefined) return false; porter(i); return true; };
  it.glisser = () => {}; it.lacher = () => {};
  const inv = new THREE.Matrix4(), devant = new THREE.Vector3();
  it.maj = (dt, t) => {
    ecrireTextes(it, dt);
    it.lampe.bonus = it.survol;
    lunettes.forEach((m, i) => { if (i !== portee) m.rotation.y = Math.sin(t * 0.8 + i) * 0.12; });
    if (envol) {
      envol.t = Math.min(1, envol.t + dt / 0.9);
      const m = lunettes[envol.i], e = THREE.MathUtils.smoothstep(envol.t, 0, 1);
      // vers un point juste devant la caméra (en coordonnées du présentoir)
      camera.getWorldDirection(devant).multiplyScalar(0.35).add(camera.position);
      g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert(); devant.applyMatrix4(inv);
      m.position.lerpVectors(envol.de, devant, e);
      m.rotation.y = 0; m.scale.setScalar(1 + e * 0.5);
      if (envol.t >= 1) {
        m.visible = false; envol = null;
        teinte.style.background = `radial-gradient(ellipse at 50% 50%, ${PAIRES[portee].teinte} 55%, ${PAIRES[portee].verre} 140%)`;
        document.body.classList.add("teinte-on");
      }
    }
  };
  return it;
}
