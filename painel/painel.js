/* Painel da agenda: lê e salva pela /api/ (ver _worker.js) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var QUEM = { both: "Nina e Matheus", nina: "Nina", matheus: "Matheus" };
  var ONDE = { eu: "na Europa", us: "nos EUA", br: "no Brasil" };

  var rev = 0, data = null, salvando = false;
  var fdsAberto = null, evAberto = null;

  /* ---------- Datas ---------- */
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dia(s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); }
  function mais(s, n) { var d = dia(s); d.setDate(d.getDate() + n); return iso(d); }
  function mes(d) { return new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(d); }
  function curto(d) { return new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d).replace(".", ""); }
  function faixa(a, b) {
    a = dia(a); b = dia(b);
    if (iso(a) === iso(b)) return a.getDate() + " " + curto(a);
    return a.getMonth() === b.getMonth() ? a.getDate() + "–" + b.getDate() + " " + curto(b) : a.getDate() + " " + curto(a) + "–" + b.getDate() + " " + curto(b);
  }
  function nome(e) { return typeof e.name === "string" ? e.name : e.name.pt || e.name.en; }
  function maiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function hoje() { return iso(new Date()); }
  function noFds(sex) { var dom = mais(sex, 2); return data.events.filter(function (e) { return e.startDate <= dom && e.endDate >= sex; }); }
  function pegaFds(a, b) {
    for (var d = a; d <= b; d = mais(d, 1)) { var s = dia(d).getDay(); if (s === 5 || s === 6 || s === 0) return true; }
    return false;
  }

  /* ---------- Servidor ---------- */
  function chamar(metodo, caminho, corpo) {
    return fetch("/api/" + caminho, {
      method: metodo, credentials: "same-origin", cache: "no-store",
      headers: corpo ? { "Content-Type": "application/json" } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        var e = new Error(j.erro || "servidor"); e.detalhe = j.detalhe; throw e;
      });
    });
  }
  var ERROS = {
    senha: "Senha errada.",
    espere: "Muitas tentativas. Espere 15 minutos e tente de novo.",
    configurar: "O painel ainda não foi ligado na Cloudflare.",
    mudou: "A agenda foi mudada em outro aparelho. Já carreguei a versão nova; faça a mudança de novo.",
    entrar: "Entre de novo para salvar."
  };
  function textoErro(e) { return ERROS[e.message] || (e.detalhe ? "Não salvou: " + e.detalhe + "." : "Não deu certo. Confira a internet e tente de novo."); }

  function mostrarLogin() { $("#app").hidden = true; $("#login").hidden = false; $("#senha").focus(); }
  function carregar() {
    return chamar("GET", "agenda").then(function (r) {
      rev = r.rev; data = r.data;
      $("#login").hidden = true; $("#app").hidden = false;
      desenhar();
    });
  }
  // Salva a agenda inteira; se der errado, a tela volta ao que está no servidor
  function salvar(nova, aviso, semDesfazer) {
    if (salvando) return Promise.reject(new Error("espere"));
    var antes = data;
    salvando = true; document.body.classList.add("is-salvando");
    return chamar("PUT", "agenda", { rev: rev, data: nova }).then(function (r) {
      rev = r.rev; data = r.data;
      desenhar();
      toast(aviso + " Aparece no site em até 1 minuto.", semDesfazer ? null : function () { salvar(antes, "Desfeito.", true).catch(function () {}); });
    }).catch(function (e) {
      toast(textoErro(e), null, true);
      if (e.message === "mudou") { fecharTudo(); carregar(); }
      if (e.message === "entrar") { fecharTudo(); mostrarLogin(); }
      throw e;
    }).finally(function () { salvando = false; document.body.classList.remove("is-salvando"); });
  }
  function copia() { return JSON.parse(JSON.stringify(data)); }

  var relogio;
  function toast(texto, desfazer, erro) {
    var t = $("#toast"), b = $("button", t);
    // Dentro de uma janela aberta, o aviso precisa estar nela para aparecer
    ($("dialog[open]") || document.body).appendChild(t);
    $("span", t).textContent = texto;
    t.classList.toggle("is-erro", !!erro);
    b.hidden = !desfazer; b.onclick = function () { t.hidden = true; desfazer(); };
    t.hidden = false;
    clearTimeout(relogio);
    relogio = setTimeout(function () { t.hidden = true; }, desfazer || erro ? 9000 : 4500);
  }
  function fecharTudo() { $$("dialog[open]").forEach(function (d) { d.close(); }); }

  /* ---------- Lista ---------- */
  function desenhar() {
    var h = hoje(), ini = dia(h.slice(0, 7)), fim = dia(data.calendar.to), html = "";
    for (var m = new Date(ini); m <= fim; m.setMonth(m.getMonth() + 1)) {
      var itens = [], chave = iso(m).slice(0, 7);
      for (var d = new Date(m); d.getMonth() === m.getMonth(); d.setDate(d.getDate() + 1)) {
        if (d.getDay() !== 5) continue;
        var sex = iso(d);
        if (mais(sex, 2) >= h) itens.push({ quando: sex, html: linha(sex) });
      }
      // Evento só em dias de semana não cai em nenhum fim de semana
      data.events.forEach(function (e, i) {
        if (e.startDate.slice(0, 7) === chave && e.endDate >= h && !pegaFds(e.startDate, e.endDate)) {
          itens.push({ quando: e.startDate, html: item("is-event", 'data-ev="' + i + '"', faixa(e.startDate, e.endDate), titulo([e])) });
        }
      });
      if (!itens.length) continue;
      itens.sort(function (a, b) { return a.quando < b.quando ? -1 : 1; });
      html += '<section class="p-mes"><h2>' + esc(maiuscula(mes(m))) + " <small>" + m.getFullYear() + '</small></h2><ul class="p-lista">' +
        itens.map(function (x) { return x.html; }).join("") + "</ul></section>";
    }
    $("#meses").innerHTML = html;

    var ops = "", o = dia(h.slice(0, 7));
    for (var k = 0; k < 30; k++) {
      var v = iso(o).slice(0, 7);
      ops += '<option value="' + v + '">' + maiuscula(mes(o)) + " de " + o.getFullYear() + "</option>";
      o.setMonth(o.getMonth() + 1);
    }
    $("#ate").innerHTML = ops;
    $("#ate").value = data.calendar.to;
  }
  function item(classe, attrs, quando, miolo) {
    return '<li class="wk ' + classe + '"><button type="button" class="wk-row" ' + attrs + '><span class="wk-date">' + esc(quando) + '</span><span class="wk-main">' + miolo + "</span></button></li>";
  }
  function titulo(evs) {
    return evs.map(function (e) {
      return '<span class="wk-title">' + esc(nome(e)) + '</span><span class="wk-sub">' + esc((e.location ? e.location + " · " : "") + QUEM[e.instructor]) + "</span>";
    }).join('<span class="wk-sep"></span>');
  }
  function linha(sex) {
    var evs = noFds(sex), w = data.weekends[sex] || {}, classe, miolo;
    if (evs.length) {
      classe = "is-event";
      miolo = titulo(evs) + (w.nina ? '<span class="wk-nina-note">Nina disponível ' + ONDE[w.nina] + "</span>" : "");
    } else {
      classe = w.closed ? "is-closed" : w.region ? "is-region" : "is-free";
      miolo = '<span class="wk-title">' + (w.closed ? "Indisponíveis" : w.region ? "Livres " + ONDE[w.region] : "Livres") + "</span>" +
        (w.weekdaysFrom ? '<span class="wk-sub">Também durante a semana, desde ' + esc(faixa(w.weekdaysFrom, w.weekdaysFrom)) + "</span>" : "");
    }
    return item(classe, 'data-fds="' + sex + '"', faixa(sex, mais(sex, 2)), miolo);
  }
  $("#meses").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.fds) abrirFds(b.dataset.fds); else abrirEvento(Number(b.dataset.ev));
  });
  $("#ate").addEventListener("change", function () {
    var n = copia(), v = this.value;
    n.calendar.to = v;
    if (n.calendar.from > v) n.calendar.from = v;
    salvar(n, "Salvo.").catch(function () { if (data) $("#ate").value = data.calendar.to; });
  });

  /* ---------- Fim de semana ---------- */
  function marcado(form, n) { var r = $('input[name="' + n + '"]:checked', form); return r ? r.value : ""; }
  function marcar(form, n, v) { $$('input[name="' + n + '"]', form).forEach(function (r) { r.checked = r.value === v; }); }
  var dFds = $("#d-fds"), fFds = $("form", dFds);
  function abrirFds(sex) {
    fdsAberto = sex;
    var evs = noFds(sex), w = data.weekends[sex] || {};
    var soMatheus = evs.length && evs.every(function (e) { return e.instructor === "matheus"; });
    $("#fds-t").textContent = faixa(sex, mais(sex, 2)) + " " + mais(sex, 2).slice(0, 4);
    $("#fds-eventos").innerHTML = evs.map(function (e) {
      return '<button type="button" class="p-evento" data-ev="' + data.events.indexOf(e) + '"><span><strong>' + esc(nome(e)) + "</strong>" +
        esc(faixa(e.startDate, e.endDate) + " · " + QUEM[e.instructor]) + "</span><em>Mudar</em></button>";
    }).join("");
    $("#fds-estado").hidden = !!evs.length;
    $("#fds-nina").hidden = !soMatheus;
    $("#fds-salvar").hidden = !!evs.length && !soMatheus;
    marcar(fFds, "estado", w.closed ? "closed" : w.region || "free");
    marcar(fFds, "nina", w.nina || "");
    $("#fds-desde").value = w.weekdaysFrom || "";
    $("#fds-desde").max = sex;
    semanaVisivel();
    dFds.showModal();
  }
  function semanaVisivel() { $("#fds-semana").hidden = $("#fds-estado").hidden || !ONDE[marcado(fFds, "estado")]; }
  fFds.addEventListener("change", semanaVisivel);
  fFds.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var n = copia(), w = n.weekends[fdsAberto] || {};
    if (!$("#fds-estado").hidden) {
      var e = marcado(fFds, "estado");
      w = e === "closed" ? { closed: true } : ONDE[e] ? { region: e } : {};
      if (w.region && $("#fds-desde").value) w.weekdaysFrom = $("#fds-desde").value;
    }
    if (!$("#fds-nina").hidden) { delete w.nina; if (marcado(fFds, "nina")) w.nina = marcado(fFds, "nina"); }
    if (Object.keys(w).length) n.weekends[fdsAberto] = w; else delete n.weekends[fdsAberto];
    salvar(n, "Salvo.").then(function () { fecharComAviso(dFds); }, function () {});
  });
  $("#fds-eventos").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) { dFds.close(); abrirEvento(Number(b.dataset.ev)); }
  });
  $("#fds-novo").addEventListener("click", function () { dFds.close(); abrirEvento(-1, fdsAberto); });

  /* ---------- Evento ---------- */
  var dEv = $("#d-ev"), fEv = $("form", dEv), apagar = $("#ev-apagar");
  function abrirEvento(i, sex) {
    evAberto = i;
    var e = i >= 0 ? data.events[i] : { name: "", location: "", startDate: sex || "", endDate: sex ? mais(sex, 2) : "", instructor: "both", isLocation: false };
    $("#ev-t").textContent = i >= 0 ? "Mudar evento" : "Novo evento";
    $("#ev-nome").value = nome(e);
    $("#ev-local").value = e.location || "";
    $("#ev-de").value = e.startDate; $("#ev-ate").value = e.endDate;
    $("#ev-ate").min = e.startDate;
    $("#ev-ig").value = e.instagram || ""; $("#ev-site").value = e.link || "";
    marcar(fEv, "quem", e.instructor); marcar(fEv, "tipo", e.isLocation ? "aulas" : "festival");
    $("#ev-err").hidden = true;
    apagar.hidden = i < 0; certeza(false);
    avisoDatas();
    dEv.showModal();
    if (i < 0) $("#ev-nome").focus();
  }
  function certeza(on) { apagar.classList.toggle("is-certeza", on); apagar.textContent = on ? "Apagar mesmo?" : "Apagar evento"; }
  function avisoDatas() {
    var a = $("#ev-de").value, b = $("#ev-ate").value, txt = "";
    if (a && b && a <= b) {
      var outro = data.events.filter(function (e, i) { return i !== evAberto && e.startDate <= b && e.endDate >= a; })[0];
      if (outro) txt = "Já tem um evento nessas datas: " + nome(outro) + " (" + faixa(outro.startDate, outro.endDate) + ").";
      else if (!pegaFds(a, b)) txt = "Só em dias de semana: aparece em “Próxima parada”, mas não na grade de fins de semana.";
      else if (b.slice(0, 7) > data.calendar.to) txt = "O site mostra a agenda só até " + mes(dia(data.calendar.to)) + " de " + data.calendar.to.slice(0, 4) + ". Mude isso no fim da lista.";
    }
    $("#ev-aviso").textContent = txt;
  }
  fEv.addEventListener("input", function (e) {
    if (e.target.id === "ev-de") {
      $("#ev-ate").min = e.target.value;
      if (e.target.value && (!$("#ev-ate").value || $("#ev-ate").value < e.target.value)) $("#ev-ate").value = e.target.value;
    }
    avisoDatas();
  });
  function linkSite(s) { s = s.trim(); return !s || /^https?:\/\//i.test(s) ? s : "https://" + s; }
  function linkIg(s) {
    s = s.trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (/instagram\.com\//i.test(s)) return "https://" + s;
    return "https://www.instagram.com/" + s.replace(/^@/, "") + "/";
  }
  function problema(texto, campo) { $("#ev-err").textContent = texto; $("#ev-err").hidden = false; campo.focus(); }
  fEv.addEventListener("submit", function (ev) {
    ev.preventDefault();
    $("#ev-err").hidden = true;
    var n = copia(), novo = evAberto >= 0 ? n.events[evAberto] : {};
    var nm = $("#ev-nome").value.trim(), a = $("#ev-de").value, b = $("#ev-ate").value;
    if (!nm) return problema("Escreva o nome do evento.", $("#ev-nome"));
    if (!a) return problema("Escolha o primeiro dia.", $("#ev-de"));
    if (!b || b < a) return problema("O último dia precisa ser igual ou depois do primeiro.", $("#ev-ate"));
    var ig = linkIg($("#ev-ig").value), site = linkSite($("#ev-site").value);
    if (/\s/.test(ig)) return problema("Confira o Instagram: use o @ ou o link.", $("#ev-ig"));
    if (site && !/^https?:\/\/[^\s\/]+\.[^\s]+$/i.test(site)) return problema("Confira o endereço do site.", $("#ev-site"));
    // Nome com tradução (en/pt/es) só muda se a pessoa mexer nele
    if (!novo.name || nm !== nome(novo)) novo.name = nm;
    novo.location = $("#ev-local").value.trim();
    novo.startDate = a; novo.endDate = b;
    novo.instructor = marcado(fEv, "quem") || "both";
    novo.isLocation = marcado(fEv, "tipo") === "aulas";
    novo.instagram = ig; novo.link = site;
    if (evAberto < 0) n.events.push(novo);
    salvar(n, "Evento salvo.").then(function () { fecharComAviso(dEv); }, function () {});
  });
  apagar.addEventListener("click", function () {
    if (!apagar.classList.contains("is-certeza")) return certeza(true);
    var n = copia();
    n.events.splice(evAberto, 1);
    salvar(n, "Evento apagado.").then(function () { fecharComAviso(dEv); }, function () { certeza(false); });
  });
  apagar.addEventListener("blur", function () { if (!salvando) certeza(false); });
  $("#novo").addEventListener("click", function () { abrirEvento(-1); });

  // O aviso sai da janela antes de ela fechar, para continuar na tela
  function fecharComAviso(d) { document.body.appendChild($("#toast")); d.close(); }
  $$("dialog").forEach(function (d) {
    $(".invite-close", d).addEventListener("click", function () { d.close(); });
    d.addEventListener("close", function () { if (d.contains($("#toast"))) document.body.appendChild($("#toast")); });
  });

  /* ---------- Entrar e sair ---------- */
  $("#login-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var err = $("#login-err"), b = $("button", this);
    err.hidden = true; b.disabled = true;
    chamar("POST", "entrar", { senha: $("#senha").value }).then(function () { $("#senha").value = ""; return carregar(); })
      .catch(function (e) { err.textContent = textoErro(e); err.hidden = false; })
      .finally(function () { b.disabled = false; });
  });
  $("#sair").addEventListener("click", function () { chamar("POST", "sair", {}).then(function () { data = null; mostrarLogin(); }).catch(function (e) { toast(textoErro(e), null, true); }); });

  // Voltou para a aba: mostra a versão mais nova (pode ter mudado em outro celular)
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && data && !salvando && !$("dialog[open]")) carregar().catch(function (e) { if (e.message === "entrar") mostrarLogin(); });
  });
  carregar().catch(function (e) {
    mostrarLogin();
    if (e.message !== "entrar") { $("#login-err").textContent = textoErro(e); $("#login-err").hidden = false; }
  });
})();
