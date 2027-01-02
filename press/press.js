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

  /* ---------- Baixar tudo: junta fotos, logo e bios num zip na hora ---------- */
  var table = [];
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  function crc32(u8) { var c = 0xffffffff; for (var i = 0; i < u8.length; i++) c = table[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  // Zip simples, sem compactar (as fotos já são compactadas)
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0, size = 0;
    var d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), len = f.data.length;
      var common = function (v, o) {
        v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true);
        v.setUint32(o + 10, crc, true); v.setUint32(o + 14, len, true); v.setUint32(o + 18, len, true); v.setUint16(o + 22, name.length, true);
      };
      var h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); common(h, 4);
      var e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); common(e, 6); e.setUint32(42, offset, true);
      parts.push(h.buffer, name, f.data); central.push(e.buffer, name);
      offset += 30 + name.length + len; size += 46 + name.length;
    });
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end.buffer]), { type: "application/zip" });
  }
  function bioFile(l) {
    var u = P.ui[l], text = P.bios.map(function (b) {
      return b.name.toUpperCase() + "\n\n" + u.short + ":\n" + b.short[l] + "\n\n" + u.long + ":\n" + b.long[l];
    }).join("\n\n\n") + "\n\n\n" + u.tags + ": " + P.tags.map(function (g) { return g.at; }).join("  ") + "\n";
    return { name: "bios-" + l + ".txt", data: new TextEncoder().encode("\ufeff" + text.replace(/\n/g, "\r\n")) };
  }
  $("#zip").addEventListener("click", function () {
    var btn = this, note = $("#zip-note"), done = 0;
    if (btn.getAttribute("aria-busy") === "true") return;
    var list = P.photos.map(function (p) { return "photos/" + p.file + ".jpg"; }).concat(["logo/nina-and-matheus-logo-white.png", "logo/nina-and-matheus-logo-black.png"]);
    btn.setAttribute("aria-busy", "true");
    note.textContent = P.ui[lang].preparing.replace("{n}", 0);
    Promise.all(list.map(function (name) {
      return fetch("/press/" + name).then(function (r) { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(function (b) {
        note.textContent = P.ui[lang].preparing.replace("{n}", Math.round(++done / list.length * 100));
        return { name: name, data: new Uint8Array(b) };
      });
    })).then(function (files) {
      var url = URL.createObjectURL(zip(files.concat(["en", "pt", "es"].map(bioFile))));
      var a = document.createElement("a");
      a.href = url; a.download = "nina-and-matheus-press-kit.zip";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      note.textContent = P.ui[lang].allNote.replace("{mb}", P.zipMb);
    }).catch(function () { note.textContent = P.ui[lang].failed; })
      .then(function () { btn.removeAttribute("aria-busy"); });
  });
  draw();
})();
