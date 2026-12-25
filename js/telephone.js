/* Sur téléphone, l'expérience n'est pas disponible : on affiche un écran d'information et on ne charge
   pas la 3D. Tablettes (iPad compris) et ordinateurs : rien ne change.
   Téléphone = écran tactile dont le petit côté fait moins de 600 px (un iPad mini en fait 744). */
(function () {
  var tactile = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  var petit = Math.min(screen.width, screen.height) < 600;
  if (!(tactile && petit) && !/[?&]telephone\b/.test(location.search)) return;
  window.__telephone = true;
  document.documentElement.classList.add("telephone");
  var css = document.createElement("style");
  css.textContent =
    '@font-face{font-family:"Alfa Slab One";src:url("assets/fonts/alfa-slab-one-latin.woff2") format("woff2");font-display:swap}' +
    '@font-face{font-family:"Manrope";src:url("assets/fonts/manrope.woff2") format("woff2");font-weight:200 800;font-display:swap}' +
    '@font-face{font-family:"Rakkas";src:url("assets/fonts/rakkas-arabic.woff2") format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF;font-display:swap}' +
    'html.telephone,html.telephone body{margin:0;height:100%;overflow:hidden;background:#020203}' +
    'html.telephone body>*:not(.tel-ecran){display:none!important}' +
    '.tel-ecran{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:32px;box-sizing:border-box;text-align:center;color:#f4ead8;font-family:Manrope,sans-serif;' +
    'background:radial-gradient(ellipse at 50% 120%,rgba(255,190,120,.16),transparent 60%),#020203}' +
    '.tel-ecran::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.7;' +
    'background-image:radial-gradient(1px 1px at 12% 18%,#fff 50%,transparent),radial-gradient(1px 1px at 78% 12%,#fff 50%,transparent),radial-gradient(1.5px 1.5px at 33% 42%,#ffe9c8 50%,transparent),radial-gradient(1px 1px at 88% 36%,#fff 50%,transparent),radial-gradient(1px 1px at 56% 8%,#fff 50%,transparent),radial-gradient(1px 1px at 22% 70%,#fff 50%,transparent),radial-gradient(1.5px 1.5px at 68% 62%,#ffe9c8 50%,transparent),radial-gradient(1px 1px at 44% 86%,#fff 50%,transparent),radial-gradient(1px 1px at 92% 80%,#fff 50%,transparent),radial-gradient(1px 1px at 6% 48%,#fff 50%,transparent)}' +
    '.tel-ecran .ar{font-family:Rakkas,serif;font-size:40px;line-height:1.1;color:#f4ead8}' +
    '.tel-ecran h1{margin:0;font:400 26px/1.05 "Alfa Slab One",serif;letter-spacing:.04em;text-transform:uppercase}' +
    '.tel-ecran .qui{margin:0;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#ffcf98}' +
    '.tel-ecran p.msg{margin:18px 0 0;max-width:320px;font-size:15px;line-height:1.55;color:rgba(244,234,216,.85)}' +
    '.tel-ecran a{margin-top:10px;color:#ffcf98;font-size:12px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid rgba(255,207,152,.5);padding-bottom:6px}';
  document.head.appendChild(css);
  function monter() {
    var d = document.createElement("div"); d.className = "tel-ecran"; d.setAttribute("role", "alert");
    d.innerHTML = '<div class="ar" lang="ar" dir="rtl">نجوم الروك ديالي</div><h1>My Rock Stars</h1><p class="qui">Hassan Hajjaj</p>' +
      '<p class="msg">Cette expérience immersive n\'est pas disponible sur téléphone. Ouvrez-la sur un ordinateur ou une tablette.</p>' +
      '<a href="https://philharmoniedeparis.fr/" target="_blank" rel="noopener">Réserver ses places →</a>';
    document.body.appendChild(d);
  }
  if (document.body) monter(); else document.addEventListener("DOMContentLoaded", monter);
})();
