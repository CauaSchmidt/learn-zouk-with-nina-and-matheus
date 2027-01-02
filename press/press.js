/* Página de material para eventos: textos em textos.js, vídeos e contatos em data.js */
(function () {
  "use strict";
  var P = window.PRESS, S = window.SITE;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/></svg>';

  // Idioma: ?lang=pt no endereço, depois a escolha salva no site, depois inglês
  var lang = (/[?&]lang=(en|pt|es)\b/.exec(location.search) || [])[1];
  if (!lang) { try { lang = localStorage.getItem("lz-lang"); } catch (e) { /* sem armazenamento */ } }
  if (!P.ui[lang]) lang = "en";

  function draw() {
    var t = P.ui[lang];
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    document.title = t.title;
    $$("[data-t]").forEach(function (el) { el.textContent = t[el.getAttribute("data-t")]; });
    $$(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    $("#home").href = lang === "en" ? "/" : "/" + lang + "/";
    $("#zip-note").textContent = P.zipMb ? t.allNote.replace("{mb}", P.zipMb) : "zip";
    $("#photos").innerHTML = P.photos.map(function (p) {
      var file = "/press/photos/" + p.file + ".jpg";
      return '<li><a class="press-photo" href="' + file + '" download aria-label="' + esc(t.download + ": " + p.who) + '">' +
        '<img src="/img/' + p.src + '-480.webp" srcset="/img/' + p.src + '-480.webp 480w, /img/' + p.src + '-800.webp 800w" sizes="(max-width: 900px) 50vw, 300px" alt="" loading="lazy" decoding="async">' +
        "<span>" + esc(p.who) + ARROW + "</span></a></li>";
    }).join("");
    $("#bios").innerHTML = P.bios.map(function (b, i) {
      return '<article class="press-bio"><h3>' + esc(b.name) + "</h3><div>" + ["short", "long"].map(function (k) {
        return '<div class="press-text"><header><h4>' + esc(t[k]) + '</h4><button type="button" class="press-copy" data-bio="' + i + "/" + k + '" aria-label="' + esc(t.copy + ": " + b.name + ", " + t[k]) + '">' + esc(t.copy) + "</button></header><p>" + esc(b[k][lang]) + "</p></div>";
      }).join("") + "</div></article>";
    }).join("");
    $("#tags").innerHTML = P.tags.map(function (g) {
      return '<li><div><a href="https://www.instagram.com/' + g.at.slice(1) + '" target="_blank" rel="noopener">' + g.at + "</a><span>" + esc(g.who) + '</span></div><button type="button" class="press-copy" data-text="' + g.at + '" aria-label="' + esc(t.copy + ": " + g.at) + '">' + esc(t.copy) + "</button></li>";
    }).join("");
    $("#videos").innerHTML = S.videos.map(function (v) {
      return '<li><a href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">' + esc(v.title) + "</a></li>";
    }).join("");
    $("#press-wa").href = "https://wa.me/" + S.contact.whatsapp + "?text=" + encodeURIComponent(t.waText);
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var a = document.createElement("textarea");
      a.value = text; a.style.position = "fixed"; a.style.opacity = "0";
      document.body.appendChild(a); a.select();
      var done = document.execCommand("copy");
      a.remove();
      if (done) ok(); else no();
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".press-copy");
    if (b) {
      var p = (b.getAttribute("data-bio") || "").split("/");
      copy(b.getAttribute("data-text") || P.bios[p[0]][p[1]][lang]).then(function () {
        b.textContent = P.ui[lang].copied; b.classList.add("is-ok");
        setTimeout(function () { b.textContent = P.ui[lang].copy; b.classList.remove("is-ok"); }, 1800);
      }, function () { /* sem permissão para copiar: o texto continua na tela para selecionar */ });
      return;
    }
    var l = e.target.closest(".lang button");
    if (l) { lang = l.getAttribute("data-lang"); try { localStorage.setItem("lz-lang", lang); } catch (x) { /* ignora */ } draw(); }
  });
  draw();
})();
