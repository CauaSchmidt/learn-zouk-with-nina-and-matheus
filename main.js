(function () {
  "use strict";

  var S = window.SITE;
  // Agenda salva no painel: troca a do data.js
  if (window.AGENDA && Array.isArray(window.AGENDA.events)) {
    S.events = window.AGENDA.events;
    S.weekends = window.AGENDA.weekends || {};
    if (window.AGENDA.calendar) S.calendar = window.AGENDA.calendar;
  }
  var I18N = window.I18N;
  var doc = document.documentElement;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var debounce = function (fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Transição interrompida (ex.: rolagem no meio) não deve virar erro no console
  var quiet = function (vt) { var noop = function () {}; vt.ready.catch(noop); vt.finished.catch(noop); vt.updateCallbackDone.catch(noop); };

  /* ================= Idioma ================= */
  var LOCALES = { en: "en-US", pt: "pt-BR", es: "es-ES" };
  // Cada idioma tem o seu endereço (o Google indexa os três): / inglês, /pt/ português, /es/ espanhol
  var PATHS = { en: "/", pt: "/pt/", es: "/es/" };
  var pathLang = (/^\/(pt|es)(\/|$)/.exec(location.pathname) || [])[1] || null;
  var lang = pathLang || "en";
  if (!pathLang) {
    try {
      var saved = localStorage.getItem("lz-lang");
      if (saved && LOCALES[saved]) lang = saved;
    } catch (e) { /* sem armazenamento: fica em inglês */ }
  }
  var canonical = document.createElement("link");
  canonical.rel = "canonical";
  document.head.appendChild(canonical);
  function syncUrl() {
    var path = PATHS[lang];
    canonical.href = "https://learnzouk.com" + path;
    // Só troca o endereço nas páginas de idioma (/, /pt/, /es/)
    if (location.pathname !== path && history.replaceState && /^\/((pt|es)\/?)?$/.test(location.pathname)) {
      history.replaceState(null, "", path + location.search + location.hash);
    }
  }

  function t(key, vars) {
    var s = (I18N[lang] && I18N[lang][key]);
    if (s == null) s = I18N.en[key];
    if (s == null) s = key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace("{" + k + "}", vars[k]); });
    return s;
  }
  // Nome do evento: texto simples ou { en, pt, es }
  function evName(e) { return loc(e.name); }
  function loc(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[lang] || v.en || "";
  }

  // Guarda o texto em inglês que está no HTML
  $$("[data-i18n]").forEach(function (el) { el._en = el.innerHTML; });
  $$("[data-i18n-attr]").forEach(function (el) {
    el._enAttr = {};
    el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
      var p = pair.split(":");
      el._enAttr[p[0]] = el.getAttribute(p[0]);
    });
  });

  function applyStaticText() {
    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var v = lang === "en" ? el._en : (I18N[lang][key] != null ? I18N[lang][key] : el._en);
      if (el.innerHTML !== v) el.innerHTML = v;
    });
    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":");
        var v = lang === "en" ? el._enAttr[p[0]] : (I18N[lang][p[1]] != null ? I18N[lang][p[1]] : el._enAttr[p[0]]);
        el.setAttribute(p[0], v);
      });
    });
    doc.lang = LOCALES[lang].slice(0, 2) === "pt" ? "pt-BR" : lang;
    document.title = t("meta.title");
    var meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("meta.description"));
    $$(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
  }

  /* ================= WhatsApp ================= */
  // Todos os contatos do site vão para o mesmo número (o da Nina, em data.js)
  function waLink(message) {
    return "https://wa.me/" + S.contact.whatsapp + "?text=" + encodeURIComponent(message);
  }
  // Aula particular num evento: o texto muda conforme quem vai dar aula lá
  function privateWa(e, date) {
    var where = evName(e) + (e.location ? " (" + e.location + ")" : "");
    var key = e.instructor === "nina" ? "wa.privateAtNina" : e.instructor === "matheus" ? "wa.privateAtMatheus" : "wa.privateAt";
    return waLink(t(key, { event: where, date: date }));
  }
  function applyWhatsApp() {
    $$("[data-wa]").forEach(function (a) {
      a.href = waLink(t(a.getAttribute("data-wa")));
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ================= Luz de palco ================= */
  var navLinks = $$(".nav a, .menu-links a");
  var toneObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      document.body.setAttribute("data-tone", entry.target.getAttribute("data-tone"));
      var id = entry.target.id;
      navLinks.forEach(function (a) {
        if (id && a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-48% 0px -51% 0px" });
  $$("[data-tone]").forEach(function (el) { if (el !== document.body) toneObserver.observe(el); });

  /* ================= Cabeçalho ================= */
  var header = $("#header");
  var lastY = window.scrollY;
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 24);
    if (Math.abs(y - lastY) > 6) {
      var hide = y > lastY && y > window.innerHeight * 0.7 && !doc.classList.contains("menu-open");
      header.classList.toggle("is-hidden", hide);
      lastY = y;
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  onScroll();

  /* ================= Menu no celular ================= */
  var menu = $("#menu");
  var toggle = $(".menu-toggle");
  var toggleLabel = $(".menu-toggle-label");
  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    menu.inert = !open;
    menu.setAttribute("aria-hidden", String(!open));
    toggle.setAttribute("aria-expanded", String(open));
    toggleLabel.textContent = t(open ? "menu.close" : "menu.open");
    doc.classList.toggle("menu-open", open);
    if (open) header.classList.remove("is-hidden");
  }
  toggle.addEventListener("click", function () { setMenu(!menu.classList.contains("is-open")); });
  $$(".menu-links a, .menu-foot a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 961px)").addEventListener("change", function (e) { if (e.matches) setMenu(false); });

  /* ================= Palavras gigantes ================= */
  function fitWidth(el, target) {
    var probe = el.cloneNode(true);
    probe.removeAttribute("data-fit");
    probe.style.cssText = "position:absolute;left:-99999px;top:0;visibility:hidden;animation:none;font-size:100px;display:inline-block;width:auto;white-space:nowrap";
    $$("*", probe).forEach(function (c) { c.style.display = "block"; c.style.width = "max-content"; });
    document.body.appendChild(probe);
    var w = 0;
    var kids = probe.children.length ? Array.prototype.slice.call(probe.children) : [probe];
    kids.forEach(function (k) { w = Math.max(w, k.getBoundingClientRect().width); });
    probe.remove();
    return w ? (target / w) * 100 : 0;
  }
  var giant = $(".giant");
  var contactTitle = $("[data-fit]");
  function fitAll() {
    var g = fitWidth(giant, doc.clientWidth * 0.96);
    if (g) doc.style.setProperty("--giant", g.toFixed(1) + "px");
    var box = contactTitle.parentElement;
    var inner = box.getBoundingClientRect().width - parseFloat(getComputedStyle(box).paddingLeft) * 2;
    var c = fitWidth(contactTitle, inner * 0.86);
    if (c) contactTitle.style.setProperty("--fit", Math.min(c, 320).toFixed(1) + "px");
  }
  window.addEventListener("resize", debounce(fitAll, 150));

  /* ================= Faixa de palcos ================= */
  var seen = {};
  var stages = S.events.filter(function (e) { return !e.isLocation; })
    .concat(S.extraStages || [])
    .filter(function (e) { var k = evName(e); if (seen[k]) return false; seen[k] = true; return true; });
  var ticker = $("#ticker");
  ticker.innerHTML =
    stages.map(function (e) { return "<li>" + esc(evName(e)) + "</li>"; }).join("") +
    stages.map(function (e) { return '<li aria-hidden="true">' + esc(evName(e)) + "</li>"; }).join("");
  ticker.style.setProperty("--ticker-duration", Math.max(40, stages.length * 4.5) + "s");

  /* ================= Formas de aprender ================= */
  var offers = $$(".offer");
  var media = $$(".learn-media img");
  function showMedia(i) { media.forEach(function (m, j) { m.classList.toggle("is-active", j === i); }); }
  function setOffer(target) {
    offers.forEach(function (o) {
      var open = o === target;
      o.classList.toggle("is-open", open);
      $(".offer-toggle", o).setAttribute("aria-expanded", String(open));
      $(".offer-panel", o).inert = !open;
    });
    if (target) showMedia(Number(target.getAttribute("data-media")));
  }
  offers.forEach(function (o) {
    $(".offer-toggle", o).addEventListener("click", function () { setOffer(o.classList.contains("is-open") ? null : o); });
    o.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") showMedia(Number(o.getAttribute("data-media"))); });
  });
  $("#offers").addEventListener("pointerleave", function () {
    var open = offers.filter(function (o) { return o.classList.contains("is-open"); })[0];
    if (open) showMedia(Number(open.getAttribute("data-media")));
  });
  setOffer(offers[0]);

  /* ================= Cursos ================= */
  var productsList = $("#products");
  function renderProducts() {
    productsList.innerHTML = (S.products || []).map(function (p) {
      return '<li class="product">' +
        '<a class="product-img" href="' + esc(p.url) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async"></a>' +
        '<div class="product-body">' +
          '<p class="product-tag">' + esc(loc(p.tag)) + "</p>" +
          '<h3 class="product-title">' + esc(p.title) + "</h3>" +
          '<p class="product-text">' + esc(loc(p.description)) + "</p>" +
          '<div class="product-foot">' +
            '<p class="product-price">' + esc(p.price) + "<span>" + esc(t("courses.once")) + "</span></p>" +
            '<a class="btn btn-sm" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(t("courses.view")) + "</a>" +
          "</div>" +
        "</div>" +
      "</li>";
    }).join("");
  }

  /* ================= Sobre: história na horizontal ================= */
  // No computador a seção trava e a rolagem vertical move os capítulos para o lado.
  var story = $("#story");
  var track = $("#story-track");
  var storyBar = $("#story-bar");
  var chapters = $$(".chapter", track);
  var pinMQ = window.matchMedia("(min-width: 801px) and (min-height: 520px)");
  var st = { on: false, dist: 0, cur: 0, raf: 0, items: [] };

  function storyApply(p) {
    var x = -p * st.dist;
    var vw = window.innerWidth;
    track.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
    storyBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    st.items.forEach(function (it) {
      var off = (it.c + x - vw / 2) / vw;
      if (off < -1.4 || off > 1.4) return;
      if (it.img) it.img.style.transform = "translate3d(" + (off * -48).toFixed(1) + "px,0,0) scale(1.14)";
      if (it.mark) it.mark.style.transform = "translate3d(" + (off * 140).toFixed(1) + "px,0,0)";
    });
  }
  function storyTarget() {
    var r = story.getBoundingClientRect();
    return st.dist ? Math.min(1, Math.max(0, -r.top / st.dist)) : 0;
  }
  function storyFrame() {
    var target = storyTarget();
    st.cur += (target - st.cur) * 0.16;
    if (Math.abs(target - st.cur) * st.dist < 0.4) st.cur = target;
    storyApply(st.cur);
    st.raf = st.cur !== target ? requestAnimationFrame(storyFrame) : 0;
  }
  function measureStory() {
    var should = pinMQ.matches && !reduceMotion.matches;
    story.classList.toggle("is-pinned", should);
    st.on = should;
    if (!should) {
      story.style.height = "";
      track.style.transform = "";
      st.items.forEach(function (it) {
        if (it.img) it.img.style.transform = "";
        if (it.mark) it.mark.style.transform = "";
      });
      return;
    }
    var last = chapters[chapters.length - 1];
    st.dist = Math.max(0, last.offsetLeft + last.offsetWidth / 2 - track.parentNode.clientWidth / 2);
    story.style.height = (st.dist + window.innerHeight) + "px";
    st.items = chapters.map(function (c) {
      return { c: c.offsetLeft + c.offsetWidth / 2, img: $(".chapter-photo img", c), mark: $(".chapter-mark", c) };
    });
    st.cur = storyTarget();
    storyApply(st.cur);
  }
  window.addEventListener("scroll", function () {
    if (st.on && !st.raf) st.raf = requestAnimationFrame(storyFrame);
  }, { passive: true });
  window.addEventListener("resize", debounce(measureStory, 150));
  pinMQ.addEventListener("change", measureStory);
  reduceMotion.addEventListener("change", measureStory);

  /* ================= O que fazemos: foto que segue o mouse ================= */
  var workEl = $("#work");
  var skillsEl = $("#skills");
  var skills = $$(".skill", skillsEl);
  var floatEl = $("#skill-float");
  var floatImgs = $$("img", floatEl);
  var hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 801px)");
  var fl = { on: false, mx: 0, my: 0, x: 0, y: 0, w: 0, h: 0, raf: 0, fresh: true };

  function setSkill(el) {
    skills.forEach(function (s) { s.classList.toggle("is-active", s === el); });
    var i = el ? Number(el.getAttribute("data-img")) : -1;
    floatImgs.forEach(function (img, j) { img.classList.toggle("is-active", j === i); });
  }
  function floatFrame() {
    var r = workEl.getBoundingClientRect();
    var tx = fl.mx - r.left;
    var ty = fl.my - r.top;
    if (fl.fresh) { fl.x = tx; fl.y = ty; fl.fresh = false; }
    var dx = tx - fl.x;
    fl.x += dx * 0.15;
    fl.y += (ty - fl.y) * 0.15;
    var rot = Math.max(-9, Math.min(9, dx * 0.05));
    floatEl.style.transform = "translate3d(" + (fl.x - fl.w / 2).toFixed(1) + "px," + (fl.y - fl.h / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
    var moving = Math.abs(dx) > 0.3 || Math.abs(ty - fl.y) > 0.3;
    fl.raf = (fl.on || moving) ? requestAnimationFrame(floatFrame) : 0;
  }
  skills.forEach(function (s) {
    s.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !hoverMQ.matches) return;
      setSkill(s);
    });
    s.addEventListener("focus", function () { setSkill(s); });
    s.addEventListener("blur", function () { if (!skillsEl.classList.contains("is-hovering")) setSkill(null); });
  });
  skillsEl.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "mouse" || !hoverMQ.matches) return;
    fl.on = true;
    fl.fresh = !floatEl.classList.contains("is-visible");
    fl.w = floatEl.offsetWidth;
    fl.h = floatEl.offsetHeight;
    fl.mx = e.clientX; fl.my = e.clientY;
    skillsEl.classList.add("is-hovering");
    floatEl.classList.add("is-visible");
    if (!fl.raf) fl.raf = requestAnimationFrame(floatFrame);
  });
  skillsEl.addEventListener("pointermove", function (e) {
    if (!fl.on) return;
    fl.mx = e.clientX; fl.my = e.clientY;
    if (!fl.raf) fl.raf = requestAnimationFrame(floatFrame);
  });
  skillsEl.addEventListener("pointerleave", function () {
    if (!fl.on) return;
    fl.on = false;
    skillsEl.classList.remove("is-hovering");
    floatEl.classList.remove("is-visible");
    setSkill(null);
  });
  window.addEventListener("scroll", function () {
    if (fl.on && !fl.raf) fl.raf = requestAnimationFrame(floatFrame);
  }, { passive: true });

  /* ================= Calendário ================= */
  function rangeYear(e) {
    return rangeLabel(parse(e.startDate), parse(e.endDate)) + (lang === "en" ? ", " : " ") + parse(e.endDate).getFullYear();
  }
  function isoDay(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); }
  var today = new Date();
  var forcedDay = /[?&]today=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  if (forcedDay) today = parse(forcedDay[1]);
  today.setHours(0, 0, 0, 0);

  // Semana do evento: de segunda-feira da semana em que ele começa até o último dia
  function weekStart(d) { var w = new Date(d); w.setDate(w.getDate() - ((w.getDay() + 6) % 7)); return w; }
  function isLive(e) { return !!e && today >= weekStart(parse(e.startDate)) && today <= parse(e.endDate); }
  function whenLabel(e) {
    var start = parse(e.startDate);
    if (today >= start) return t("cal.now");
    if (!(window.Intl && Intl.RelativeTimeFormat)) return "";
    var rtf = new Intl.RelativeTimeFormat(LOCALES[lang], { numeric: "auto" });
    var days = Math.round((start - today) / 864e5);
    return days > 60 ? rtf.format(Math.round(days / 30), "month") : rtf.format(days, "day");
  }

  function monthShort(d) {
    return new Intl.DateTimeFormat(LOCALES[lang], { month: "short" }).format(d).replace(".", "");
  }
  function monthLong(d) {
    var s = new Intl.DateTimeFormat(LOCALES[lang], { month: "long" }).format(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function rangeLabel(a, b) {
    var sameMonth = a.getMonth() === b.getMonth();
    // Evento de um dia só
    if (isoDay(a) === isoDay(b)) return lang === "en" ? monthShort(a) + " " + a.getDate() : a.getDate() + " " + monthShort(a);
    if (lang === "en") {
      return monthShort(a) + " " + a.getDate() + "–" + (sameMonth ? "" : monthShort(b) + " ") + b.getDate();
    }
    return sameMonth
      ? a.getDate() + "–" + b.getDate() + " " + monthShort(b)
      : a.getDate() + " " + monthShort(a) + "–" + b.getDate() + " " + monthShort(b);
  }

  var events = S.events.slice().sort(function (a, b) { return parse(a.startDate) - parse(b.startDate); });
  var months = [];
  // Mês encerrado sai sozinho: no dia 1º a agenda já começa no mês novo
  (function buildMonths() {
    var from = parse(S.calendar.from + "-01");
    var thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    var carry = [];
    var to = parse(S.calendar.to + "-01");
    for (var d = new Date(from); d <= to; d.setMonth(d.getMonth() + 1)) {
      var weekends = [];
      var f = new Date(d.getFullYear(), d.getMonth(), 1);
      while (f.getDay() !== 5) f.setDate(f.getDate() + 1);
      for (; f.getMonth() === d.getMonth(); f.setDate(f.getDate() + 7)) {
        var fri = new Date(f);
        var sun = new Date(f); sun.setDate(sun.getDate() + 2);
        weekends.push({
          fri: fri, sun: sun,
          past: sun < today,
          events: events.filter(function (e) { return parse(e.startDate) <= sun && parse(e.endDate) >= fri; })
        });
      }
      if (d < thisMonth) {
        // Fim de semana na virada do mês, com evento ainda em andamento: passa para o mês novo
        carry = weekends.filter(function (w) { return !w.past && w.events.length; });
        continue;
      }
      months.push({ date: new Date(d), key: d.getFullYear() + "-" + (d.getMonth() + 1), weekends: carry.concat(weekends) });
      carry = [];
    }
  })();

  /* ================= Dados para o Google: próximos eventos ================= */
  (function eventSchema() {
    var up = events.filter(function (e) { return parse(e.endDate) >= today && e.location; });
    if (!up.length) return;
    var graph = up.map(function (e) {
      var parts = e.location.split(",");
      return {
        "@type": "DanceEvent",
        name: typeof e.name === "string" ? e.name : e.name.en,
        description: (typeof e.name === "string" ? e.name : e.name.en) + " with " + (e.instructor === "nina" ? "Nina Darbello" : e.instructor === "matheus" ? "Matheus Franco" : "Nina & Matheus") + " (Brazilian Zouk and Lambada)",
        startDate: e.startDate,
        endDate: e.endDate,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: {
          "@type": "Place", name: e.location,
          address: { "@type": "PostalAddress", addressLocality: parts[0].trim(), addressCountry: (parts[1] || parts[0]).trim() }
        },
        performer: e.instructor === "nina" ? { "@type": "Person", name: "Nina Darbello" } : e.instructor === "matheus" ? { "@type": "Person", name: "Matheus Franco" } : { "@type": "PerformingGroup", name: "Nina & Matheus", url: "https://learnzouk.com/" },
        image: "https://learnzouk.com/img/og-duo.jpg",
        url: e.link || "https://learnzouk.com/#calendar"
      };
    });
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(s);
  })();

  var monthsEl = $("#months");
  var indexEl = $("#cal-index");
  var nextStopEl = $("#next-stop");
  var openKey = null;

  function weekInfo(w) { return (S.weekends && S.weekends[isoDay(w.fri)]) || {}; }
  function weekState(w) {
    var info = weekInfo(w);
    if (w.events.length) return "event";
    if (info.closed) return "closed";
    if (info.region) return "region";
    return "free";
  }
  // Primeiro fim de semana de um evento (para o botão "Ver no calendário")
  function weekOf(e) {
    for (var i = 0; i < months.length; i++) {
      for (var j = 0; j < months[i].weekends.length; j++) {
        if (months[i].weekends[j].events.indexOf(e) !== -1) return isoDay(months[i].weekends[j].fri);
      }
    }
    return null;
  }
  function wkBtn(href, label, ghost, attrs) {
    return '<a class="wk-btn' + (ghost ? " is-ghost" : "") + '" href="' + esc(href) + '" target="_blank" rel="noopener"' + (attrs || "") + ">" + esc(label) + "</a>";
  }
  // Convite a partir da agenda: abre o formulário com o fim de semana já preenchido
  function inviteAttrs(w, who) {
    return ' data-invite="' + isoDay(w.fri) + "/" + isoDay(w.sun) + '"' + (who ? ' data-who="' + who + '"' : "");
  }

  // O que aparece ao clicar no fim de semana
  function detailInner(w) {
    var info = weekInfo(w), st = weekState(w);
    var dateText = rangeLabel(w.fri, w.sun) + " " + w.sun.getFullYear();
    var out = "";
    if (st === "event") {
      out = w.events.map(function (e) {
        var acts = "";
        if (!w.past) acts += wkBtn(privateWa(e, rangeYear(e)), t("cal.bookPrivate"));
        if (e.link) acts += wkBtn(e.link, t("cal.site"), true);
        if (e.instagram) acts += wkBtn(e.instagram, t("cal.instagram"), true);
        return '<div class="wk-d-event">' +
          (w.events.length > 1 ? '<p class="wk-d-name">' + esc(evName(e)) + "</p>" : "") +
          '<p class="wk-d-dates">' + esc(t("cal.eventDates", { dates: rangeYear(e) })) + "</p>" +
          (acts ? '<div class="wk-acts">' + acts + "</div>" : "") +
          "</div>";
      }).join("");
      if (info.nina && !w.past) {
        out += '<div class="wk-acts">' + wkBtn(waLink(t("wa.ninaIn", { where: t("region.in." + info.nina), date: dateText })), t("cal.inviteNina"), true, inviteAttrs(w, "nina")) + "</div>";
      }
    } else if (st === "region") {
      out = '<div class="wk-acts">' + wkBtn(waLink(t("wa.weekendIn", { where: t("region.in." + info.region), date: dateText })), t("cta.invite"), false, inviteAttrs(w)) + "</div>";
    } else {
      out = '<div class="wk-acts">' + wkBtn(waLink(t("wa.weekend", { date: dateText })), t("cta.invite"), false, inviteAttrs(w)) + "</div>";
    }
    return '<div class="wk-detail-body">' + out + "</div>";
  }

  function wkHtml(w) {
    var key = isoDay(w.fri), info = weekInfo(w), st = weekState(w);
    var clickable = st !== "closed" && !(w.past && st !== "event");
    var main = "";
    if (st === "event") {
      main = w.events.map(function (e) {
        return '<span class="wk-title">' + esc(evName(e)) + "</span>" +
          '<span class="wk-sub">' + (e.location ? esc(e.location) + " · " : "") + esc(t("who." + e.instructor)) + "</span>";
      }).join('<span class="wk-sep"></span>');
      if (info.nina && !w.past) main += '<span class="wk-nina-note">' + esc(t("cal.ninaIn", { where: t("region.in." + info.nina) })) + "</span>";
    } else if (st === "region") {
      main = '<span class="wk-title">' + esc(t("cal.openIn", { where: t("region.in." + info.region) })) + "</span>" +
        (info.weekdaysFrom ? '<span class="wk-sub">' + esc(t("cal.weekdays", { range: rangeLabel(parse(info.weekdaysFrom), w.fri) })) + "</span>" : "");
    } else if (st === "free") {
      main = '<span class="wk-title">' + esc(w.past ? "—" : t("cal.open")) + "</span>";
    } else {
      main = '<span class="wk-title">' + esc(t("cal.closed")) + "</span>";
    }
    var live = !w.past && w.events.some(function (e) { return isLive(e); });
    var head = '<span class="wk-date">' + rangeLabel(w.fri, w.sun) + "</span>" +
      '<span class="wk-main">' +
        (live ? '<span class="wk-live"><i class="live-dot" aria-hidden="true"></i>' + esc(t("map.live")) + "</span>" : "") +
        main +
      "</span>" +
      (clickable ? '<span class="wk-hint">' + esc(t("cal.moreInfo")) + '<i aria-hidden="true"></i></span>' : "");
    var open = key === openKey;
    return '<li class="wk is-' + st + (w.past ? " is-past" : "") + (open ? " is-expanded" : "") + '" data-key="' + key + '">' +
      (clickable
        ? '<button type="button" class="wk-row" aria-expanded="' + open + '" aria-controls="wkd-' + key + '">' + head + "</button>" +
          '<div class="wk-detail" id="wkd-' + key + '"' + (open ? "" : " inert") + '><div class="wk-detail-inner">' + detailInner(w) + "</div></div>"
        : '<div class="wk-row">' + head + "</div>") +
      "</li>";
  }

  function setOpen(key) {
    openKey = key;
    $$(".wk", monthsEl).forEach(function (li) {
      var on = li.getAttribute("data-key") === key;
      li.classList.toggle("is-expanded", on);
      var btn = $("button.wk-row", li);
      if (btn) btn.setAttribute("aria-expanded", String(on));
      var det = $(".wk-detail", li);
      if (det) det.inert = !on;
    });
  }
  monthsEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button.wk-row");
    if (!btn) return;
    var key = btn.parentNode.getAttribute("data-key");
    setOpen(openKey === key ? null : key);
  });

  function renderCalendar() {
    var scrollLeft = monthsEl.scrollLeft;
    monthsEl.innerHTML = months.map(function (mo) {
      var booked = mo.weekends.filter(function (w) { return w.events.length; }).length;
      return '<article class="month" data-key="' + mo.key + '">' +
        '<header class="month-head"><h3 class="month-name">' + monthLong(mo.date) + '</h3><span class="month-year">' + mo.date.getFullYear() + "</span></header>" +
        '<p class="month-count">' + esc(booked ? t("cal.count", { n: booked, t: mo.weekends.length }) : t("cal.countNone")) + "</p>" +
        '<ol class="weekends">' + mo.weekends.map(wkHtml).join("") + "</ol>" +
        "</article>";
    }).join("");

    indexEl.innerHTML = months.map(function (mo, i) {
      var y = mo.date.getFullYear();
      var showYear = i === 0 || mo.date.getMonth() === 0;
      var busy = mo.weekends.some(function (w) { return w.events.length; });
      return '<button type="button" class="cal-chip' + (busy ? " has-events" : "") + '" data-i="' + i + '" aria-label="' + esc(monthLong(mo.date) + " " + y) + '">' +
        esc(monthShort(mo.date)) + (showYear ? "<small>" + String(y).slice(2) + "</small>" : "") + "</button>";
    }).join("");

    var up = events.filter(function (e) { return parse(e.endDate) >= today; });
    var next = up[0];
    if (next) {
      var start = parse(next.startDate);
      var live = isLive(next);
      var started = today >= start;
      var dates = rangeYear(next);
      var then = up[1];
      nextStopEl.hidden = false;
      nextStopEl.classList.toggle("is-live", live);
      nextStopEl.innerHTML =
        '<div class="next-main">' +
          '<p class="next-label">' + (live ? '<i class="live-dot" aria-hidden="true"></i>' : "") + esc(started ? t("map.live") : live ? t("cal.thisWeek") : t("cal.nextStop")) + "</p>" +
          '<h3 class="next-name">' + esc(evName(next)) + "</h3>" +
          '<p class="next-meta">' + (next.location ? '<span class="next-place">' + esc(next.location) + "</span>" : "") +
            '<span class="next-dates">' + esc(dates) + "</span>" +
            '<span class="next-when">' + esc(whenLabel(next)) + "</span></p>" +
          (then ? '<p class="next-then"><span>' + esc(t("cal.then")) + "</span> <strong>" + esc(evName(then)) + "</strong>" +
            (then.location ? " · " + esc(then.location) : "") + " · " + esc(rangeLabel(parse(then.startDate), parse(then.endDate))) + "</p>" : "") +
        "</div>" +
        '<div class="next-actions">' +
          '<a class="btn" href="' + esc(privateWa(next, dates)) + '" target="_blank" rel="noopener">' + esc(t("cal.bookPrivate")) + "</a>" +
          '<button type="button" class="btn btn-ghost next-event" data-week="' + (weekOf(next) || "") + '">' + esc(t("cal.see")) + "</button>" +
        "</div>";
    } else {
      nextStopEl.hidden = true;
    }
    monthsEl.scrollLeft = scrollLeft;
    updateActiveChip();
  }

  function cards() { return $$(".month", monthsEl); }
  function scrollToMonth(i) {
    var card = cards()[i];
    if (!card) return;
    var pad = parseFloat(getComputedStyle(monthsEl).scrollPaddingLeft) || 0;
    monthsEl.scrollTo({ left: card.offsetLeft - pad, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
  function activeIndex() {
    var list = cards();
    var left = monthsEl.getBoundingClientRect().left + (parseFloat(getComputedStyle(monthsEl).scrollPaddingLeft) || 0);
    for (var i = 0; i < list.length; i++) {
      if (list[i].getBoundingClientRect().right > left + 40) return i;
    }
    return 0;
  }
  function updateActiveChip() {
    var i = activeIndex();
    $$(".cal-chip", indexEl).forEach(function (c, j) {
      if (j === i) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
    });
  }
  indexEl.addEventListener("click", function (e) {
    var chip = e.target.closest(".cal-chip");
    if (chip) scrollToMonth(Number(chip.getAttribute("data-i")));
  });
  $$(".cal-arrow").forEach(function (btn) {
    btn.addEventListener("click", function () {
      scrollToMonth(Math.max(0, Math.min(months.length - 1, activeIndex() + Number(btn.getAttribute("data-dir")))));
    });
  });
  nextStopEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".next-event");
    if (!btn) return;
    var key = btn.getAttribute("data-week");
    if (!key) return;
    var i = months.findIndex(function (mo) { return mo.weekends.some(function (w) { return isoDay(w.fri) === key; }); });
    if (i < 0) return;
    setOpen(key);
    monthsEl.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
    scrollToMonth(i);
  });
  var calTicking = false;
  monthsEl.addEventListener("scroll", function () {
    if (!calTicking) { calTicking = true; requestAnimationFrame(function () { updateActiveChip(); calTicking = false; }); }
  }, { passive: true });

  /* ================= Agenda no calendário da pessoa ================= */
  (function followLinks() {
    var feed = "webcal://" + location.host + "/calendar.ics";
    $("#follow-apple").href = feed;
    $("#follow-google").href = "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(feed);
  })();

  /* ================= Formulário de convite ================= */
  var invite = $("#invite");
  var inviteForm = $("#invite-form");
  var inviteWho = null;
  var f = inviteForm.elements;

  function dayRange(a, b) {
    return rangeLabel(a, b) + (lang === "en" ? ", " : " ") + b.getFullYear();
  }
  function inviteDates() {
    var a = f.from.value, b = f.to.value;
    if (!a && !b) return null;
    a = parse(a || b); b = parse(b || isoDay(a));
    return b < a ? { a: b, b: a } : { a: a, b: b };
  }
  // Diz na hora se eles já têm algo marcado nas datas pedidas
  function availability() {
    var d = inviteDates();
    if (!d) return "";
    var busy = events.filter(function (e) { return parse(e.startDate) <= d.b && parse(e.endDate) >= d.a; });
    var wks = [];
    months.forEach(function (mo) { mo.weekends.forEach(function (w) { if (w.fri <= d.b && w.sun >= d.a) wks.push(w); }); });
    var infos = wks.map(weekInfo);
    var nina = infos.filter(function (i) { return i.nina; })[0];
    var both = busy.filter(function (e) { return e.instructor === "both"; })[0];
    var one = both || busy[0];
    if (one) {
      var who = one.instructor === "both" ? "busy" : one.instructor === "nina" ? "busyNina" : "busyMatheus";
      return t("inv." + who, { event: evName(one), dates: rangeYear(one) }) +
        (!both && one.instructor === "matheus" && nina ? " " + t("cal.ninaIn", { where: t("region.in." + nina.nina) }) + "." : "");
    }
    if (infos.some(function (i) { return i.closed; })) return t("inv.closed");
    var region = infos.filter(function (i) { return i.region; })[0];
    if (region) return t("inv.region", { where: t("region.in." + region.region) });
    return wks.length ? t("inv.free") : "";
  }
  function inviteMessage() {
    var val = function (n) { return f[n].value.trim(); };
    var d = inviteDates();
    var wants = $$('input[name="wants"]:checked', inviteForm).map(function (c) { return t("inv.m." + c.value); });
    var rows = [["event", val("event")], ["city", val("city")], ["dates", d ? dayRange(d.a, d.b) : t("inv.m.noDates")],
      ["wants", wants.join(", ")], ["name", val("name")]];
    var out = t(inviteWho === "nina" ? "inv.m.helloNina" : "inv.m.hello") + "\n\n" +
      rows.filter(function (r) { return r[1]; }).map(function (r) { return t("inv.m." + r[0]) + ": " + r[1]; }).join("\n");
    return val("note") ? out + "\n\n" + val("note") : out;
  }
  function updateInvite() {
    $("#invite-avail").textContent = availability();
    var msg = inviteMessage();
    $("#invite-wa").href = waLink(msg);
    $("#invite-mail").href = "mailto:" + S.contact.email + "?subject=" + encodeURIComponent(t("inv.m.subject") + (f.event.value.trim() ? ": " + f.event.value.trim() : "")) +
      "&body=" + encodeURIComponent(msg.replace(/\n/g, "\r\n"));
  }
  function checkField(el) {
    var ok = !!el.value.trim();
    el.setAttribute("aria-invalid", String(!ok));
    $("#" + el.id + "-err").hidden = ok;
    return ok;
  }
  function checkInvite() {
    var bad = [f.event, f.city].filter(function (el) { return !checkField(el); });
    if (bad.length) bad[0].focus();
    return !bad.length;
  }
  function openInvite(range, who) {
    if (menu.classList.contains("is-open")) setMenu(false);
    inviteWho = who || null;
    f.from.min = f.to.min = isoDay(today);
    if (range) { var p = range.split("/"); f.from.value = p[0]; f.to.value = p[1]; }
    $("#invite-title").textContent = t(inviteWho === "nina" ? "inv.titleNina" : "inv.titleBoth");
    updateInvite();
    doc.classList.add("dialog-open");
    invite.showModal();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('[data-wa="wa.invite"], [data-invite]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !invite.showModal) return;
    e.preventDefault();
    openInvite(a.getAttribute("data-invite"), a.getAttribute("data-who"));
  });
  inviteForm.addEventListener("input", function (e) {
    // Último dia nunca antes do primeiro
    if (e.target === f.from) {
      f.to.min = f.from.value || isoDay(today);
      if (f.to.value && f.from.value && f.to.value < f.from.value) f.to.value = f.from.value;
    }
    if (e.target.getAttribute("aria-invalid") === "true") checkField(e.target);
    updateInvite();
  });
  ["#invite-wa", "#invite-mail"].forEach(function (sel) {
    $(sel).addEventListener("click", function (e) {
      updateInvite();
      if (!checkInvite()) { e.preventDefault(); return; }
      setTimeout(function () { invite.close(); }, 400);
    });
  });
  inviteForm.addEventListener("submit", function (e) { e.preventDefault(); $("#invite-wa").click(); });
  $(".invite-close").addEventListener("click", function () { invite.close(); });
  invite.addEventListener("mousedown", function (e) { if (e.target === invite) invite.close(); });
  invite.addEventListener("close", function () { doc.classList.remove("dialog-open"); });

  /* ================= Vídeos ================= */
  var player = $("#player");
  var playlist = $("#playlist");
  var current = 0;
  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  function thumb(id, q) { return "https://i.ytimg.com/vi/" + id + "/" + q + ".jpg"; }

  function renderPlayer(i, autoplay) {
    var v = S.videos[i];
    var frame = autoplay
      ? '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(v.id) + '?autoplay=1&rel=0" title="' + esc(v.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'
      : '<img src="' + thumb(v.id, "maxresdefault") + '" alt="" decoding="async">' +
        '<button class="player-play" type="button" aria-label="' + esc(t("video.playLabel", { title: v.title })) + '"><span>' + PLAY_ICON + esc(t("video.play")) + "</span></button>";
    player.innerHTML =
      '<div class="player-frame">' + frame + "</div>" +
      '<div class="player-caption"><h3>' + esc(v.title) + "</h3><p>" + esc(loc(v.description)) + "</p></div>";
    var img = $(".player-frame img", player);
    if (img) {
      var fallback = function () { if (img.src.indexOf("hqdefault") === -1) img.src = thumb(v.id, "hqdefault"); };
      img.addEventListener("error", fallback);
      img.addEventListener("load", function () { if (img.naturalWidth <= 120) fallback(); });
    }
  }
  function updatePlayerText() {
    var v = S.videos[current];
    var p = $(".player-caption p", player);
    if (p) p.textContent = loc(v.description);
    var btn = $(".player-play", player);
    if (btn) {
      btn.setAttribute("aria-label", t("video.playLabel", { title: v.title }));
      btn.querySelector("span").innerHTML = PLAY_ICON + esc(t("video.play"));
    }
  }
  function renderPlaylist() {
    playlist.innerHTML = S.videos.map(function (v, i) {
      return '<li><button type="button" data-i="' + i + '" aria-current="' + (i === current) + '">' +
        '<img src="' + thumb(v.id, "mqdefault") + '" alt="" loading="lazy" decoding="async">' +
        "<div><strong>" + esc(v.title) + "</strong><span>" + esc(loc(v.description)) + "</span></div>" +
        "</button></li>";
    }).join("");
  }
  function selectVideo(i, autoplay) {
    current = i;
    $$("button", playlist).forEach(function (b, j) { b.setAttribute("aria-current", String(j === i)); });
    renderPlayer(i, autoplay);
  }
  playlist.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var i = Number(btn.getAttribute("data-i"));
    if (i === current && $("iframe", player)) return;
    var swap = function () { selectVideo(i, true); };
    if (document.startViewTransition && !reduceMotion.matches) quiet(document.startViewTransition(swap));
    else swap();
  });
  // "Watch the show" no topo: rola até os vídeos e já toca o primeiro (o show)
  $("#hero-watch").addEventListener("click", function () {
    if (current !== 0 || !$("iframe", player)) selectVideo(0, true);
  });
  player.addEventListener("click", function (e) {
    if (e.target.closest(".player-play")) renderPlayer(current, true);
  });

  /* ================= Troca de idioma ================= */
  function setLang(next, save) {
    lang = next;
    applyStaticText();
    applyWhatsApp();
    toggleLabel.textContent = t(menu.classList.contains("is-open") ? "menu.close" : "menu.open");
    renderProducts();
    renderCalendar();
    renderPlaylist();
    updatePlayerText();
    fitAll();
    syncUrl();
    if (save) { try { localStorage.setItem("lz-lang", next); } catch (e) { /* ignora */ } }
  }
  $$(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = b.getAttribute("data-lang");
      if (next === lang) return;
      var run = function () { setLang(next, true); };
      if (document.startViewTransition && !reduceMotion.matches) quiet(document.startViewTransition(run));
      else run();
    });
  });

  /* ================= Início ================= */
  renderPlaylist();
  renderPlayer(0, false);
  setLang(lang, false);
  measureStory();
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { fitAll(); measureStory(); });

  // Calendário começa no mês atual (ou no primeiro mês da lista)
  var startIndex = months.findIndex(function (mo) {
    return mo.date.getFullYear() === today.getFullYear() && mo.date.getMonth() === today.getMonth();
  });
  if (startIndex > 0) requestAnimationFrame(function () { monthsEl.scrollLeft = cards()[startIndex].offsetLeft - (parseFloat(getComputedStyle(monthsEl).scrollPaddingLeft) || 0); updateActiveChip(); });

})();
