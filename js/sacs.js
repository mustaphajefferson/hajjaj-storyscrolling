/* Partie II. Les sacs de riz à logos détournés (monogramme « HH », virgule « Just Wahloo »…), comme les
   babouches et les sacs que Hajjaj taille dans des sacs de riz en toile plastique. Plans tissés bombés ;
   clic = le sac s'affaisse et rebondit. */
import * as THREE from "three";
import { SACS } from "./data.js";
import { station, toile, usure, souffle, note } from "./peint.js";

function trame(c, W, H, fond) {
  c.fillStyle = fond; c.fillRect(0, 0, W, H);
  // tissage de bandelettes plastique
  for (let y = 0; y < H; y += 6) { c.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.04})`; c.fillRect(0, y, W, 2); }
  for (let x = 0; x < W; x += 6) { c.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.05})`; c.fillRect(x, 0, 2, H); }
}
function silhouette(c, W, H) {
  // forme du sac : corps arrondi + col noué en haut
  c.beginPath();
  c.moveTo(W * 0.08, H * 0.96); c.quadraticCurveTo(W * 0.02, H * 0.55, W * 0.12, H * 0.24);
  c.quadraticCurveTo(W * 0.3, H * 0.16, W * 0.42, H * 0.12); c.lineTo(W * 0.4, H * 0.02); c.lineTo(W * 0.6, H * 0.02); c.lineTo(W * 0.58, H * 0.12);
  c.quadraticCurveTo(W * 0.7, H * 0.16, W * 0.88, H * 0.24); c.quadraticCurveTo(W * 0.98, H * 0.55, W * 0.92, H * 0.96);
  c.quadraticCurveTo(W * 0.5, H * 1.0, W * 0.08, H * 0.96); c.closePath();
}
function texSac(i) {
  return toile(512, 720, (c, W, H) => {
    c.save(); silhouette(c, W, H); c.clip();
    if (i === 0) {
      trame(c, W, H, "#7a4f2a");
      // monogramme « HH » + fleurs à quatre pétales en damier
      c.fillStyle = "#e9c88d"; c.textAlign = "center"; c.textBaseline = "middle";
      for (let y = 40; y < H; y += 90) for (let x = (y / 90) % 2 ? 0 : 55; x < W + 60; x += 110) {
        if (((x + y) / 10) % 2 < 1) { c.font = '400 40px "Alfa Slab One"'; c.fillText("HH", x, y); }
        else { c.save(); c.translate(x, y); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(0, -11, 7, 11, 0, 0, 7); c.fill(); } c.fillStyle = "#7a4f2a"; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); c.restore(); }
      }
    } else if (i === 1) {
      trame(c, W, H, "#f1ece0");
      c.fillStyle = "#1d3fbb"; c.fillRect(0, H * 0.28, W, 26); c.fillRect(0, H * 0.82, W, 18);
      c.fillStyle = "#d72631";
      c.save(); c.translate(W * 0.5, H * 0.55); c.beginPath(); c.moveTo(-170, 10); c.quadraticCurveTo(-120, 110, 40, 20); c.quadraticCurveTo(160, -40, 200, -70); c.quadraticCurveTo(60, 60, -60, 80); c.quadraticCurveTo(-170, 90, -170, 10); c.fill(); c.restore();
      c.fillStyle = "#111"; c.textAlign = "center"; c.font = '400 54px "Alfa Slab One"'; c.fillText("JUST WAHLOO", W / 2, H * 0.43);
      c.font = '400 70px "Rakkas"'; c.fillText("أرز ممتاز", W / 2, H * 0.74);
    } else {
      trame(c, W, H, "#e9e2cf");
      c.fillStyle = "#1e8c45"; c.fillRect(0, H * 0.22, W, H * 0.12);
      c.fillStyle = "#ffd400"; c.beginPath(); c.arc(W / 2, H * 0.56, 120, 0, 7); c.fill();
      c.fillStyle = "#d72631"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '400 110px "Rakkas"'; c.fillText("حجاج", W / 2, H * 0.55);
      c.fillStyle = "#111"; c.font = '400 36px "Alfa Slab One"'; c.fillText("RIZ · 25 KG", W / 2, H * 0.85);
      c.fillStyle = "#fff"; c.font = '400 34px "Alfa Slab One"'; c.fillText("MARRAKECH", W / 2, H * 0.285);
    }
    usure(c, W, H, 90, 0.16);
    c.restore();
    // ficelle du col
    c.strokeStyle = "#c9a45a"; c.lineWidth = 7; c.beginPath(); c.moveTo(W * 0.38, H * 0.1); c.lineTo(W * 0.62, H * 0.095); c.stroke();
  });
}

export function creerSacs(scene) {
  const S = SACS;
  const { g, it } = station(scene, S, { type: "sacs", titre: "Sacs de riz", sous: "Logos détournés · cliquez", hauteurVue: 2.2, cible: [0, 0.9, 0.3], force: 0.6 });
  const sacs = [];
  const conf = [[-0.82, 1.15, 0.05, 0.3], [0.05, 1.3, -0.04, 0.42], [0.88, 1.05, 0.08, 0.34]];
  conf.forEach(([x, h, rz, dz], i) => {
    const w = h * 0.72;
    const geo = new THREE.PlaneGeometry(w, h, 16, 20); geo.translate(0, h / 2, 0);
    // bombé : plus épais au milieu, aplati en bas
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k) / (w / 2), v = p.getY(k) / h; p.setZ(k, Math.max(0, 1 - u * u) * (0.45 + 0.55 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.95)) * 0.22); }
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = it.ajoute(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texSac(i), alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide })), "sac");
    m.position.set(x, 0, dz); m.rotation.z = rz; m.rotation.y = (i - 1) * 0.15; g.add(m);
    const sac = { m, e: 0, v: 0 }; m.userData.sac = sac; sacs.push(sac);
  });
  it.texte({ date: "Mode", titre: "Logos détournés", technique: ["Toile de sacs de riz", "Monogrammes faits main"], paragraphes: ["Texte provisoire. Dans sa boutique de Londres puis à Marrakech, Hajjaj imite les logos du luxe et du sport et les coud sur des sacs de riz, des babouches, des djellabas. Le faux devient plus vrai que le vrai."] }, 2.5, 1.6);

  it.saisir = (hit) => { const s = hit.object.userData.sac; if (s) { s.v = -5; souffle(0.25, { freq: 400, q: 0.6, gain: 0.25, type: "lowpass" }); note(70, { duree: 0.2, gain: 0.25 }); } return true; };
  it.maj = (dt, t, camZ) => {
    it.base(dt);
    if (Math.abs(camZ - S.z) > 25) return;
    for (const s of sacs) {
      s.v += (-s.e * 90) * dt; s.v *= Math.exp(-dt * 6); s.e += s.v * dt;
      const res = Math.sin(t * 1.3 + s.m.position.x) * 0.006 * (1 + it.survol);
      s.m.scale.set(1 - s.e * 0.35 + res, 1 + s.e + res, 1 - s.e * 0.5);
    }
  };
  return it;
}
