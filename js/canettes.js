/* Étiquettes de canettes peintes (Coca, Fanta, Sprite en arabe), pour les cadres de canettes. */
import * as THREE from "three";
import { toile, usure } from "./peint.js?v=56";

const ETIQ = [
  { fond: "#d72631", txt: "#fff6ea", ar: "كوكا", sous: "COCA" },
  { fond: "#f2c200", txt: "#c0262d", ar: "فانتا", sous: "FANTA" },
  { fond: "#1e8c45", txt: "#fff6ea", ar: "سبرايت", sous: "SPRITE" },
];
export function texCanette(i) {
  const e = ETIQ[i % ETIQ.length];
  return toile(512, 256, (c, W, H) => {
    c.fillStyle = e.fond; c.fillRect(0, 0, W, H);
    // vague blanche qui fait le tour
    c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, H * 0.62 + Math.sin((x / W) * Math.PI * 4) * 14);
    for (let x = W; x >= 0; x -= 8) c.lineTo(x, H * 0.7 + Math.sin((x / W) * Math.PI * 4 + 0.6) * 12);
    c.fill();
    c.fillStyle = e.txt; c.textAlign = "center"; c.textBaseline = "middle";
    for (const x of [W * 0.25, W * 0.75]) { c.font = '400 92px "Rakkas"'; c.fillText(e.ar, x, H * 0.38); c.font = '400 26px "Alfa Slab One"'; c.fillText(e.sous, x, H * 0.86); }
    // bords en métal
    const m = c.createLinearGradient(0, 0, 0, H); m.addColorStop(0, "#c9c9c9"); m.addColorStop(0.06, "rgba(0,0,0,0)"); m.addColorStop(0.94, "rgba(0,0,0,0)"); m.addColorStop(1, "#a9a9a9");
    c.fillStyle = m; c.fillRect(0, 0, W, H);
    usure(c, W, H, 40, 0.15);
  });
}

