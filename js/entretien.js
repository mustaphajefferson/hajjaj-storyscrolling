/* L'entretien avec Jenny Fremont, à la toute fin de l'expérience : un lac la nuit, un chemin de lanternes
   faites dans des canettes percées, une par question. On avance de lanterne en lanterne (molette, doigt,
   flèches, clic). La question de goat s'écrit (on ne l'entend pas), puis on choisit :
   - écouter Jenny : sa vraie voix, les mots apparaissent quand elle les dit, la flamme et l'eau suivent sa voix ;
   - lire sa réponse (version écrite, nettoyée).
   Chaque réponse ouverte laisse sa lanterne allumée ; quand toutes le sont, elles s'envolent.
   monterEntretien() construit tout une seule fois ; ouvrir()/fermer() l'affichent. Il peut dessiner dans le
   canvas de la médina (renderer + bloom donnés) : un seul contexte WebGL, important pour la mémoire de l'iPad.
   Contenu : assets/entretien/entretien.json (textes, instant de chaque mot, volume de la voix) + un mp3 par réponse. */
import * as THREE from "three";
import { creerEau, goutte } from "./water.js?v=62";
import { creerBloom } from "./bloom.js?v=62";
import { creerLanterne } from "./lanternes.js?v=62";
import { LEGER } from "./qualite.js?v=62";
import * as sons from "./sons.js?v=62";

const V = "?v=62", DOSSIER = "assets/entretien/";
const PAS = 5.4;                                   // distance entre deux lanternes
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, amorti = (k, dt) => 1 - Math.exp(-k * dt);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

function feuille() {
  return new Promise((r) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/entretien.css" + V; l.onload = l.onerror = r; document.head.appendChild(l); });
}

export async function monterEntretien({ renderer = null, bloom = null, auFermer = null, surEcoute = null, retour = "Revenir à la fin de la visite" } = {}) {
  const [Q] = await Promise.all([fetch(DOSSIER + "entretien.json" + V).then((r) => { if (!r.ok) throw new Error("entretien.json : " + r.status); return r.json(); }), feuille(),
    document.fonts.load('400 100px "Rakkas"', "سلام"), document.fonts.load('400 40px "Alfa Slab One"'), document.fonts.load('500 20px "Manrope"')]);
  const N = Q.length;

  /* ---------- l'interface ---------- */
  const el = document.createElement("section"); el.className = "ent"; el.setAttribute("aria-label", "L'entretien avec Jenny Fremont"); el.setAttribute("aria-hidden", "true"); el.tabIndex = -1;
  el.innerHTML = `<div class="ent-toucher"></div>
    <div class="ent-intro"><p class="ent-ar" lang="ar" dir="rtl">حوار مع جيني</p><h2>L'entretien</h2>
      <p class="ent-chapo">Jenny Fremont dirige le studio de Hassan Hajjaj. Achille Valleur lui a posé ses questions en décembre 2026. Chaque lanterne en garde une. Allumez-les pour entendre ses réponses.</p>
      <button class="ent-entrer" type="button"><span>Première question</span><svg viewBox="0 0 28 14" width="28" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M0 7h26M20 1l6 6-6 6"/></svg></button></div>
    <article class="ent-page" aria-live="off">
      <p class="ent-num"></p><h3 class="ent-titre"></h3><p class="ent-question"></p>
      <div class="ent-choix"><button class="ent-ecouter" type="button"><span class="ent-rond"><i></i></span><span class="ent-lib"><b>Écouter Jenny</b><em></em></span></button><button class="ent-lire" type="button">Lire sa réponse</button></div>
      <div class="ent-reponse"><div class="ent-texte" tabindex="0"></div></div>
      <div class="ent-lecteur"><button class="ent-pause" type="button" aria-label="Pause"><i></i></button><canvas class="ent-onde" role="slider" tabindex="0" aria-label="Avancer dans la réponse" aria-valuemin="0"></canvas><span class="ent-temps"></span></div>
      <div class="ent-suite"><button class="ent-basculer" type="button"></button><button class="ent-suivante" type="button"><span>Question suivante</span><svg viewBox="0 0 28 14" width="24" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M0 7h26M20 1l6 6-6 6"/></svg></button></div>
    </article>
    <div class="ent-final"><p class="ent-cit">« Laissez-vous submerger par les sons et les couleurs. Ça fait du bien. »</p><cite>Jenny Fremont, directrice du studio de Hassan Hajjaj</cite><div><button class="ent-relire" type="button">Réécouter une réponse</button><button class="ent-sortir" type="button">${retour}</button></div></div>
    <nav class="ent-nav" aria-label="Les questions">${Q.map((q, i) => `<button type="button" data-i="${i}" aria-label="${i ? "Question " + i + " : " : ""}${q.titre}"><i></i><span>${q.titre}</span></button>`).join("")}</nav>
    <p class="ent-aide">${matchMedia("(pointer: coarse)").matches ? "Glissez, ou touchez une lanterne" : "Faites défiler, ou cliquez sur une lanterne"}</p>
    <button class="ent-retour" type="button"><span>${retour}</span><b>×</b></button>
    <div class="ent-voile"></div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const page = $(".ent-page"), texte = $(".ent-texte"), onde = $(".ent-onde"), temps = $(".ent-temps"), points = [...el.querySelectorAll(".ent-nav button")];

  /* ---------- le rendu : celui de la médina, ou le nôtre (page entretien.html) ---------- */
  const seul = !renderer;
  if (seul) {
    const cv = document.createElement("canvas"); cv.className = "ent-gl"; document.body.insertBefore(cv, el);
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, LEGER ? 1 : 1.75)); renderer.setSize(innerWidth, innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
    bloom = creerBloom(renderer, { force: 0.45, diffus: 0.025 });
  }

  /* ---------- la scène : le même lac et le même ciel que l'écran de fin ---------- */
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203); scene.fog = new THREE.FogExp2(0x04050c, 0.021);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 320); camera.layers.enable(1);
  const Q_EAU = LEGER ? 0.45 : 0.9;
  const lac = creerEau(scene, Q_EAU, { debut: 60, fin: -190, largeur: 300, y: 0 });
  scene.add(new THREE.HemisphereLight(0x8c9ad8, 0x20150c, 0.55));
  const lune = new THREE.DirectionalLight(0xaebcff, 0.75); lune.position.set(-6, 9, 8); scene.add(lune);
  const lueur = new THREE.PointLight(0xff9d48, 0, 9, 1.6); scene.add(lueur);          // la lanterne devant nous éclaire ses voisines

  const lanternes = Q.map((q, i) => {
    const L = creerLanterne(q, i); L.base.set(i === 0 ? 0 : (i % 2 ? 1 : -1) * (1.05 + (i * 37 % 10) * 0.05), 0, -i * PAS); scene.add(L.g); return L;
  });
  const cibles = lanternes.map((L) => L.touche);

  const etoiles = (() => {
    const n = LEGER ? 1800 : 3200, p = new Float32Array(n * 3), a = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const az = Math.random() * 6.283, e = Math.pow(Math.random(), 1.6) * 1.5 + 0.004, R = 260; p.set([Math.cos(e) * Math.sin(az) * R, Math.sin(e) * R, Math.cos(e) * Math.cos(az) * R], i * 3); a.set([Math.random() < 0.05 ? 3.4 + Math.random() * 1.8 : 1.1 + Math.pow(Math.random(), 3) * 2, Math.random() * 100], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aT", new THREE.BufferAttribute(a, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute vec2 aT; uniform float uT, uP; varying float vA; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); float s = 0.55 + 0.45 * sin(uT * (0.6 + fract(aT.y) * 2.2) + aT.y); vA = (0.35 + 0.65 * s) * min(1.0, aT.x / 2.0); gl_PointSize = aT.x * uP * (0.8 + 0.3 * s); }`,
      fragmentShader: `varying float vA; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); a *= a; gl_FragColor = vec4(pow(vec3(1.0, 0.95, 0.86) * a * vA, vec3(2.2)) * 3.0, 1.0); }` });
    const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = -2; scene.add(P); return P;
  })();

  // dans le reflet (deux fois moins net), les étoiles sont dessinées plus petites : sinon les vagues les étirent en traînées
  { const reflet = lac.onBeforeRender, u = etoiles.material.uniforms.uP;
    lac.onBeforeRender = function (...a) { const p = u.value; u.value = p * 0.42; reflet.apply(this, a); u.value = p; }; }

  // au bout du chemin, la porte de la médina, toute petite, avec sa lueur
  (() => {
    const arc = (ra) => { const s = new THREE.Shape(), a0 = -Math.PI * 0.18, a1 = Math.PI * 1.18, x0 = Math.cos(a0) * ra; s.moveTo(x0, 0); s.lineTo(x0, 3.4 + Math.sin(a0) * ra); s.absarc(0, 3.4, ra, a0, a1, false); s.lineTo(-x0, 0); s.closePath(); return s; };
    const g = new THREE.Group(); g.position.set(0, 0, -(N - 1) * PAS - 15);
    const m = arc(2.55); m.holes.push(new THREE.Path(arc(1.8).getPoints(40).reverse()));
    const pierre = new THREE.Mesh(new THREE.ExtrudeGeometry(m, { depth: 1, bevelEnabled: false, curveSegments: 32 }), new THREE.MeshBasicMaterial({ color: 0x1a110a, fog: false }));
    const dedans = new THREE.Mesh(new THREE.ShapeGeometry(arc(1.8), 32), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vP; void main(){ float d = length(vec2(vP.x, (vP.y - 1.4) * 0.6)); gl_FragColor = vec4(vec3(0.13, 0.05, 0.012) * (0.12 + 0.85 * exp(-d * d * 0.7)), 1.0); }" }));
    dedans.position.z = 0.3; g.add(pierre, dedans); scene.add(g);
  })();

  // étincelles au-dessus de la lanterne active
  const rond = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(0.35, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const NB = 46, brP = new Float32Array(NB * 3), brV = Array.from({ length: NB }, () => ({ a: Math.random() * 3, x: 0, z: 0, v: 0.3 }));
  const braises = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(brP, 3)), new THREE.PointsMaterial({ map: rond, color: new THREE.Color(2.2, 1.0, 0.32), size: 0.034, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  braises.frustumCulled = false; braises.layers.set(1); scene.add(braises);

  /* ---------- l'état ---------- */
  let actif = false, i = -1, pos = -1, vue = "intro", mode = null, raf = 0, tPrec = 0, t = 0, envol = 0, envolCible = 0, finaleVue = false, survol = -1, pres = 0;
  let voix = 0, tRonde = 0, minuteurQ = 0, iMot = -1, spans = [], libreJusqua = 0;
  const audio = new Audio(); audio.preload = "auto"; audio.setAttribute("playsinline", "");
  const duree = () => (audio.duration && isFinite(audio.duration) ? audio.duration : Q[Math.max(0, i)].duree);

  function musiqueEcoute(oui) {
    surEcoute?.(oui);                                                                  // la musique du site se tait
    const b = window.__sons; if (b?.bus) b.bus.gain.setTargetAtTime(oui ? 0.12 : 0.7, b.A.currentTime, 0.4);   // la rue s'éloigne
  }
  function setVue(v) { vue = v; el.dataset.vue = v; }

  function stopper() { audio.pause(); if (mode === "ecoute") musiqueEcoute(false); mode = null; el.classList.remove("joue"); page.classList.remove("ecoute", "lecture"); }
  function aller(k, { son = true } = {}) {
    k = clamp(k, -1, N - 1); if (k === i && vue !== "final") return;
    stopper(); clearTimeout(minuteurQ); if (vue === "final") envolCible = 0;
    i = k; points.forEach((b, j) => { b.classList.toggle("ici", j === i); if (j === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    page.classList.remove("visible"); texte.innerHTML = ""; spans = [];
    if (son) sons.mouvement(0.9, 0.7);
    if (i < 0) { setVue("intro"); return; }
    setVue("route");
    const q = Q[i]; audio.src = DOSSIER + q.id + ".mp3" + V;
    minuteurQ = setTimeout(() => {                                                      // on arrive devant : la question s'écrit
      $(".ent-num").textContent = i === 0 ? "Avant de commencer" : i === N - 1 ? "Pour finir" : `Question ${i} sur ${N - 2}`;
      $(".ent-titre").textContent = q.titre;
      const pq = $(".ent-question"); pq.innerHTML = ""; q.question.split(" ").forEach((m, k2) => { const s = document.createElement("span"); s.textContent = m; s.style.animationDelay = (0.25 + k2 * 0.045) + "s"; pq.append(s, " "); });
      $(".ent-choix").style.animationDelay = (0.55 + q.question.split(" ").length * 0.045) + "s";
      $(".ent-ecouter em").textContent = mmss(q.duree); $(".ent-suivante span").textContent = i === N - 1 ? "Terminer" : "Question suivante";
      page.classList.remove("visible"); void page.offsetWidth; page.classList.add("visible"); setVue("question");
    }, reduit ? 0 : 950);
  }

  function allumer() {
    const L = lanternes[i]; if (L.allumee) return;
    L.allumee = true; points[i].classList.add("allumee"); points[i].setAttribute("aria-label", points[i].getAttribute("aria-label") + " (allumée)"); sons.scintille(); goutte(lac, L.base.x, L.base.z, 1.1);
  }
  function remplir(m) {
    texte.innerHTML = ""; spans = []; iMot = -1; texte.scrollTop = 0; libreJusqua = 0;
    if (m === "lecture") { for (const p of Q[i].lu) { const e = document.createElement("p"); e.textContent = p; texte.append(e); } return; }
    for (const p of Q[i].dit) { const e = document.createElement("p"); for (const [mot, tm] of p) { const s = document.createElement("span"); s.textContent = mot; s.dataset.t = tm; e.append(s, " "); spans.push(s); } texte.append(e); }
    const cale = document.createElement("div"); cale.className = "ent-cale"; texte.append(cale);
  }
  function ecouter() {
    if (i < 0) return;
    if (mode !== "ecoute") { mode = "ecoute"; page.classList.remove("lecture"); page.classList.add("ecoute"); remplir("ecoute"); setVue("reponse"); $(".ent-basculer").textContent = "Lire sa réponse"; if (audio.ended) audio.currentTime = 0; tailleOnde(); }
    allumer(); musiqueEcoute(true);
    audio.play().catch((e) => { if (e.name !== "AbortError") panne(); });
  }
  function lire() {
    if (i < 0) return; if (mode === "ecoute") { audio.pause(); musiqueEcoute(false); }
    mode = "lecture"; page.classList.remove("ecoute"); page.classList.add("lecture"); remplir("lecture"); setVue("reponse"); allumer(); $(".ent-basculer").textContent = "Écouter Jenny";
  }
  function panne() { if (mode !== "ecoute") return; lire(); const e = document.createElement("p"); e.className = "ent-panne"; e.textContent = "Le son n'a pas pu se lancer. Voici sa réponse par écrit."; texte.prepend(e); }
  function suivante() {
    if (lanternes.every((L) => L.allumee) && !finaleVue) { finale(); return; }
    if (i < N - 1) aller(i + 1);
    else { const k = lanternes.findIndex((L) => !L.allumee); if (k >= 0) aller(k); else finale(); }        // il reste des lanternes éteintes : on y retourne
  }
  function finale() { stopper(); finaleVue = true; page.classList.remove("visible"); envolCible = 1; setVue("final"); sons.apparition(); sons.scintille(); }

  audio.addEventListener("error", () => { if (audio.src && mode === "ecoute") panne(); });
  audio.addEventListener("play", () => { el.classList.add("joue"); $(".ent-pause").setAttribute("aria-label", "Pause"); });
  audio.addEventListener("pause", () => { el.classList.remove("joue"); $(".ent-pause").setAttribute("aria-label", "Reprendre"); });
  audio.addEventListener("ended", () => { musiqueEcoute(false); el.classList.add("finie"); });
  audio.addEventListener("play", () => el.classList.remove("finie"));
  document.addEventListener("visibilitychange", () => { if (document.hidden && !audio.paused) audio.pause(); });

  const basculer = () => (audio.paused ? ecouter() : audio.pause());
  $(".ent-entrer").addEventListener("click", () => aller(0));
  $(".ent-ecouter").addEventListener("click", ecouter); $(".ent-lire").addEventListener("click", lire); $(".ent-pause").addEventListener("click", basculer);
  $(".ent-basculer").addEventListener("click", () => (mode === "ecoute" ? lire() : ecouter())); $(".ent-suivante").addEventListener("click", suivante);
  $(".ent-retour").addEventListener("click", () => fermer()); $(".ent-sortir").addEventListener("click", () => fermer());
  $(".ent-relire").addEventListener("click", () => { envolCible = 0; const k = i; i = -2; aller(k < 0 ? 0 : k); });
  points.forEach((b, j) => b.addEventListener("click", () => aller(j)));
  // toucher un mot déjà dit : on y revient
  texte.addEventListener("click", (e) => { const s = e.target.closest("span[data-t]"); if (s && mode === "ecoute" && s.classList.contains("dit")) { audio.currentTime = +s.dataset.t; libreJusqua = 0; if (audio.paused) ecouter(); } });
  for (const ty of ["wheel", "touchmove"]) texte.addEventListener(ty, () => { libreJusqua = performance.now() + 4000; }, { passive: true });

  /* ---------- l'onde : le volume de sa voix, en losanges ; on glisse dessus pour avancer ---------- */
  const xo = onde.getContext("2d"); let barres = [];
  function tailleOnde() {
    const w = onde.clientWidth, h = onde.clientHeight, d = Math.min(devicePixelRatio, 2); if (!w || i < 0) return;
    onde.width = w * d; onde.height = h * d; xo.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.floor(w / 7), E = Q[i].env; barres = Array.from({ length: n }, (_, k) => { let s = 0, c = 0; for (let j = Math.floor(k / n * E.length); j < Math.max(Math.floor((k + 1) / n * E.length), Math.floor(k / n * E.length) + 1); j++) { s += parseInt(E[j] || "0", 36) / 35; c++; } return s / c; });
    onde.setAttribute("aria-valuemax", Math.round(Q[i].duree)); dessinerOnde();
  }
  function dessinerOnde() {
    const w = onde.clientWidth, h = onde.clientHeight, f = audio.currentTime / duree(); xo.clearRect(0, 0, w, h);
    barres.forEach((v, k) => { const x = (k + 0.5) * w / barres.length, q = 2 + v * (h / 2 - 3), l = 2.6; xo.fillStyle = (k + 0.5) / barres.length <= f ? "#ffcf98" : "rgba(255,243,226,.26)"; xo.beginPath(); xo.moveTo(x, h / 2 - q); xo.lineTo(x + l, h / 2); xo.lineTo(x, h / 2 + q); xo.lineTo(x - l, h / 2); xo.fill(); });
    temps.textContent = `${mmss(audio.currentTime)} / ${mmss(duree())}`; onde.setAttribute("aria-valuenow", Math.round(audio.currentTime)); onde.setAttribute("aria-valuetext", mmss(audio.currentTime));
  }
  let tire = false; const viser = (e) => { const r = onde.getBoundingClientRect(); audio.currentTime = clamp((e.clientX - r.left) / r.width, 0, 0.995) * duree(); libreJusqua = 0; dessinerOnde(); };
  onde.addEventListener("pointerdown", (e) => { tire = true; onde.setPointerCapture(e.pointerId); viser(e); });
  onde.addEventListener("pointermove", (e) => { if (tire) viser(e); });
  for (const ty of ["pointerup", "pointercancel"]) onde.addEventListener(ty, () => (tire = false));

  /* ---------- avancer : molette, doigt, flèches ; survol et clic sur les lanternes ---------- */
  let cumul = 0, tPas = 0, doigt = null;
  const pas = (s) => { const n = performance.now(); if (n - tPas < 900) return; tPas = n; cumul = 0; if (vue === "final") return; if (s > 0 && i === N - 1) return; aller(i + s); };
  el.addEventListener("wheel", (e) => { if (e.target.closest(".ent-texte") && texte.scrollHeight > texte.clientHeight + 4) return; e.preventDefault(); if (performance.now() - tPas < 900) { cumul = 0; return; } if (cumul * e.deltaY < 0) cumul = 0; cumul += e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(cumul) > 70) pas(Math.sign(cumul)); }, { passive: false });
  const zone = $(".ent-toucher"), ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const viserLanterne = (e) => { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, camera); const h = ray.intersectObjects(cibles, false)[0]; return h ? h.object.userData.i : -1; };
  zone.addEventListener("pointerdown", (e) => { doigt = { x: e.clientX, y: e.clientY }; zone.setPointerCapture(e.pointerId); });
  zone.addEventListener("pointerup", (e) => {
    if (!doigt) return; const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y; doigt = null;
    if (Math.hypot(dx, dy) > 45) { pas(Math.abs(dy) > Math.abs(dx) ? -Math.sign(dy) : -Math.sign(dx)); return; }
    if (vue === "final") return; const k = viserLanterne(e);
    if (k < 0) { ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp) && (goutte(lac, tmp.x, tmp.z, 0.8), sons.goutteSouris()); return; }
    if (k !== i) aller(k); else if (vue === "question") ecouter(); else if (mode === "ecoute") basculer();
  });
  zone.addEventListener("pointercancel", () => (doigt = null));
  zone.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || vue === "final") return; const k = viserLanterne(e); if (k !== survol) { survol = k; zone.style.cursor = k >= 0 ? "pointer" : ""; points.forEach((b, j) => b.classList.toggle("vise", j === k)); if (k >= 0) sons.survol("objet"); } });
  zone.addEventListener("pointerleave", () => { survol = -1; points.forEach((b) => b.classList.remove("vise")); });
  addEventListener("keydown", (e) => {
    if (!actif) return; const T = e.target;
    if (e.key === "Escape") { e.stopImmediatePropagation(); fermer(); return; }
    if (T === onde && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { audio.currentTime = clamp(audio.currentTime + (e.key === "ArrowRight" ? 5 : -5), 0, duree()); e.preventDefault(); return; }
    if (T === texte && /Arrow(Up|Down)/.test(e.key)) return;
    if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); pas(1); } else if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); pas(-1); }
    else if (e.key === " " && !T.closest?.("button") && (vue === "question" || mode === "ecoute")) { e.preventDefault(); basculer(); }
  }, true);

  /* ---------- la caméra ---------- */
  const tmp = new THREE.Vector3(), cP = new THREE.Vector3(), cV = new THREE.Vector3(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), b1 = new THREE.Vector3(), b2 = new THREE.Vector3();
  let paysage = true, decale = 0;
  const etape = (k, P, D) => { if (k < 0) { P.set(0.5, 1.9, 7.4); D.set(0, paysage ? 3.1 : 2.6, -14); return; } const b = lanternes[k].base; P.set(b.x * 0.55, 1.12, b.z + (paysage ? 3.5 : 4.6)); D.set(b.x, paysage ? 0.72 : 0.62, b.z); };
  function placer(dt) {
    pos += clamp((i - pos) * amorti(2.1, dt), -dt * 3.2, dt * 3.2); if (Math.abs(i - pos) < 0.0005) pos = i;
    const k = Math.floor(pos), f = pos - k, s = f * f * (3 - 2 * f); etape(k, a1, a2); etape(Math.min(k + 1, N - 1), b1, b2); cP.lerpVectors(a1, b1, s); cV.lerpVectors(a2, b2, s);
    pres += ((vue === "reponse" ? 1 : 0) - pres) * amorti(1.6, dt); cP.lerp(tmp.set(cV.x, cP.y - 0.12, cV.z), pres * 0.16);
    envol += (envolCible - envol) * amorti(envolCible ? 0.35 : 1.4, dt); const h = envol * envol * (3 - 2 * envol); cP.lerp(tmp.set(0, 1.5, 9), h); cV.lerp(tmp.set(0, 5.2, -18), h); scene.fog.density = 0.021 * (1 - 0.75 * h);
    camera.position.set(cP.x + Math.sin(t * 0.23) * 0.05, cP.y + Math.sin(t * 0.31) * 0.03, cP.z); camera.lookAt(cV);
    // la lanterne à gauche (écran large) ou en haut (écran vertical), le texte à côté
    const c = i < 0 ? 0 : 1 - envol; decale += (c - decale) * amorti(2, dt);
    camera.setViewOffset(innerWidth, innerHeight, paysage ? innerWidth * 0.22 * decale : 0, paysage ? 0 : innerHeight * 0.255 * decale, innerWidth, innerHeight);
  }
  function taille() {
    paysage = innerWidth / innerHeight > 1.05; camera.aspect = innerWidth / innerHeight; camera.fov = paysage ? 42 : 52; camera.updateProjectionMatrix(); el.classList.toggle("vertical", !paysage);
    if (seul) { renderer.setSize(innerWidth, innerHeight, false); bloom.taille(); }
    const d = Math.min(devicePixelRatio, LEGER ? 1.5 : 2) * 0.5 * Q_EAU; lac.getRenderTarget().setSize(Math.round(innerWidth * d), Math.round(innerHeight * d)); tailleOnde();
  }
  addEventListener("resize", () => { if (actif) taille(); });

  /* ---------- la boucle ---------- */
  function image(dt) {
    t += dt; lac.material.uniforms.uTemps.value = t; etoiles.material.uniforms.uT.value = t;
    // la voix, lue dans le volume pré-calculé (20 valeurs par seconde)
    const joue = mode === "ecoute" && !audio.paused; let v = 0;
    if (joue) { const x = audio.currentTime * 20, E = Q[i].env, k = Math.floor(x), A = parseInt(E[k] || "0", 36) / 35, B = parseInt(E[k + 1] || "0", 36) / 35; v = lerp(A, B, x - k); }
    voix += (v - voix) * amorti(v > voix ? 22 : 9, dt);
    lanternes.forEach((L, j) => L.maj(dt, t, { voix: j === i ? voix : 0, active: j === i, survol: j === survol, envol }));
    const L = lanternes[Math.max(0, i)]; tRonde -= dt;
    if (joue && voix > 0.45 && tRonde <= 0) { goutte(lac, L.g.position.x, L.g.position.z, 0.35 + voix * 0.5); tRonde = 0.42; }
    lueur.position.set(L.g.position.x, 1.5, L.g.position.z + 0.9); lueur.intensity = i < 0 ? 0 : L.feu * (1.6 + voix * 2.2) * (1 - envol);
    const br = i >= 0 && L.allumee ? 1 - envol : 0; braises.material.opacity += (br - braises.material.opacity) * amorti(2, dt);
    for (let k = 0; k < NB; k++) { const B = brV[k]; B.a += dt * (0.32 + B.v * 0.3); if (B.a > 1.6) { B.a = 0; B.x = (Math.random() - 0.5) * 0.3; B.z = (Math.random() - 0.5) * 0.3; B.v = Math.random(); } brP[k * 3] = L.g.position.x + B.x * (1 + B.a) + Math.sin(t * 1.4 + k) * 0.05 * B.a; brP[k * 3 + 1] = 1.2 + B.a * (0.7 + B.v * 0.5); brP[k * 3 + 2] = L.g.position.z + B.z * (1 + B.a); }
    braises.geometry.attributes.position.needsUpdate = true;
    placer(dt); if (mode === "ecoute") suivreMots(dt);
    bloom.rendre(scene, camera);
  }
  function suivreMots(dt) {
    const x = audio.currentTime + 0.06; let k = iMot;
    while (k + 1 < spans.length && +spans[k + 1].dataset.t <= x) k++; while (k >= 0 && +spans[k].dataset.t > x) k--;
    if (k !== iMot) { spans[iMot]?.classList.remove("ici"); if (k > iMot) for (let j = iMot + 1; j <= k; j++) spans[j].classList.add("dit"); else for (let j = k + 1; j <= iMot; j++) spans[j].classList.remove("dit"); iMot = k; spans[k]?.classList.add("ici"); }
    if (performance.now() > libreJusqua) { const y = k < 0 ? 0 : Math.max(0, spans[k].offsetTop - texte.clientHeight * 0.58), d = y - texte.scrollTop; if (Math.abs(d) > 1) texte.scrollTop += Math.sign(d) * Math.max(1, Math.abs(d) * amorti(Math.abs(d) > 400 ? 9 : 3.5, dt)); }
    dessinerOnde();
  }
  function boucle(n) { if (!actif) return; raf = requestAnimationFrame(boucle); const dt = Math.min(0.05, (n - tPrec) / 1000); tPrec = n; if (dt > 0) image(dt); }

  /* ---------- ouvrir / fermer (un fondu au noir couvre le changement de scène) ---------- */
  const attendre = (ms) => new Promise((r) => setTimeout(r, reduit ? 0 : ms));
  let occupe = false;
  async function ouvrir({ auNoir = null } = {}) {
    if (actif || occupe) return; occupe = true;
    el.classList.add("ouvert", "noir"); el.setAttribute("aria-hidden", "false"); await attendre(750);
    auNoir?.(); document.body.classList.add("entretien"); el.classList.add("la");
    i = -2; aller(-1, { son: false }); pos = -1; envol = envolCible = 0; decale = 0;
    actif = true; taille(); tPrec = performance.now(); image(0.016); raf = requestAnimationFrame(boucle);
    await attendre(120); el.classList.remove("noir"); el.focus({ preventScroll: true }); occupe = false;
  }
  async function fermer() {
    if (!actif || occupe) return; occupe = true;
    stopper(); clearTimeout(minuteurQ); el.classList.add("noir"); await attendre(750);
    actif = false; cancelAnimationFrame(raf); el.classList.remove("la"); document.body.classList.remove("entretien"); auFermer?.();
    await attendre(120); el.classList.remove("noir"); await attendre(700); el.classList.remove("ouvert"); el.setAttribute("aria-hidden", "true"); occupe = false;
  }
  // pour les tests automatiques
  const api = { ouvrir, fermer, get actif() { return actif; } };
  window.__entretien = { ...api, aller, ecouter, lire, finale, image, audio, lanternes, get pos() { return pos; }, get vue() { return vue; }, figer() { actif = false; cancelAnimationFrame(raf); }, avancer(s) { for (let k = 0; k < s * 20; k++) placer(0.05); } };
  return api;
}
