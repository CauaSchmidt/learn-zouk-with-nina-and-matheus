/*
  PARTE DO SITE QUE RODA NO SERVIDOR (Cloudflare Pages)
  ------------------------------------------------------------
  /agenda.js      agenda salva no painel, lida pelo site
  /calendar.ics   a mesma agenda, para assinar no Google Calendar, iPhone etc.
  /api/...        usado pelo painel (/painel/): entrar, sair, ler e salvar

  Precisa, no projeto da Cloudflare (Settings):
    - banco D1 ligado com o nome  DB
    - segredo  PAINEL_SENHA  (12 caracteres ou mais)
  Sem o banco, o site continua funcionando com a agenda do data.js.
  O _routes.json limita este arquivo aos endereços acima; o resto do site nem passa por aqui.
*/
const COOKIE = "lz_painel";
const SESSION_DAYS = 90;
const MIN_PASSWORD = 12;
const MAX_TRIES = 8; // tentativas erradas por conexão a cada 15 minutos
const enc = new TextEncoder();

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    try {
      if (path === "/agenda.js") return await agendaScript(env);
      if (path === "/calendar.ics") return await calendarFeed(request, env);
      if (path.startsWith("/api/")) return await api(path, request, env);
    } catch (err) {
      console.error(path, err && err.stack || err);
      if (path === "/agenda.js") return script("/* agenda do data.js */");
      return json({ erro: "servidor" }, 500);
    }
    return env.ASSETS.fetch(request);
  }
};

/* ================= Site ================= */
function script(body, cache) {
  return new Response(body, { headers: {
    "Content-Type": "text/javascript; charset=utf-8",
    "Cache-Control": cache || "no-cache",
    "X-Content-Type-Options": "nosniff"
  } });
}
async function agendaScript(env) {
  const saved = await readSaved(env);
  if (!saved) return script("/* agenda do data.js */", "public, max-age=60");
  return script("window.AGENDA = " + JSON.stringify(saved.data) + ";", "public, max-age=60");
}

async function calendarFeed(request, env) {
  let data = null;
  try { const saved = await readSaved(env); data = saved && saved.data; } catch (e) { console.error("calendar", e); }
  if (!data) data = await seed(request, env);
  const since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  return new Response(buildIcs(data.events.filter((e) => e.endDate >= since)), { headers: {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": 'inline; filename="nina-and-matheus.ics"',
    "Cache-Control": "public, max-age=900"
  } });
}
function buildIcs(events) {
  const day = (s) => s.replace(/-/g, "");
  const after = (s) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return day(d.toISOString().slice(0, 10)); };
  const text = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const who = { both: "Nina & Matheus", nina: "Nina", matheus: "Matheus" };
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nina & Matheus//Tour calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Nina & Matheus", "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"];
  for (const e of events) {
    const name = typeof e.name === "string" ? e.name : e.name.en;
    const url = e.link || e.instagram || "https://learnzouk.com/#calendar";
    lines.push("BEGIN:VEVENT",
      "UID:" + e.startDate + "-" + slug(name) + "@learnzouk.com",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + day(e.startDate),
      "DTEND;VALUE=DATE:" + after(e.endDate),
      "SUMMARY:" + text(name.includes(who[e.instructor]) ? name : name + " (" + who[e.instructor] + ")"));
    if (e.location) lines.push("LOCATION:" + text(e.location));
    lines.push("URL:" + url, "DESCRIPTION:" + text(url), "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
function slug(s) { return s.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "event"; }
// O formato pede linhas de até 75 bytes
function fold(line) {
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
}

/* ================= Banco ================= */
async function seed(request, env) {
  const res = await env.ASSETS.fetch(new Request(new URL("/agenda-inicial.json", request.url)));
  if (!res.ok) throw new Error("agenda-inicial.json: " + res.status);
  return clean(await res.json());
}
async function readSaved(env) {
  if (!env.DB) return null;
  let row;
  try { row = await env.DB.prepare("SELECT id, dados FROM agenda ORDER BY id DESC LIMIT 1").first(); }
  catch (e) { if (/no such table/i.test(String(e && e.message))) return null; throw e; }
  return row ? { rev: row.id, data: JSON.parse(row.dados) } : null;
}
async function ensureTables(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS agenda (id INTEGER PRIMARY KEY AUTOINCREMENT, salvo_em TEXT NOT NULL, dados TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS tentativas (quem TEXT NOT NULL, em INTEGER NOT NULL)")
  ]);
}

/* ================= Painel ================= */
function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
  }, headers) });
}
async function api(path, request, env) {
  if (!env.DB || !env.PAINEL_SENHA || env.PAINEL_SENHA.length < MIN_PASSWORD) return json({ erro: "configurar" }, 503);
  const url = new URL(request.url);
  const method = request.method;
  // Só o próprio site pode mandar mudanças
  if (method !== "GET") {
    if (request.headers.get("Origin") !== url.origin || !/^application\/json/.test(request.headers.get("Content-Type") || "")) return json({ erro: "origem" }, 403);
    if (Number(request.headers.get("Content-Length") || 0) > 300000) return json({ erro: "tamanho" }, 413);
  }
  const secure = url.protocol === "https:" ? "; Secure" : "";

  if (path === "/api/entrar" && method === "POST") {
    await ensureTables(env);
    const quem = (await hmac("conexao", request.headers.get("CF-Connecting-IP") || "local")).slice(0, 24);
    const now = Date.now();
    await env.DB.prepare("DELETE FROM tentativas WHERE em < ?").bind(now - 15 * 60e3).run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM tentativas WHERE quem = ?").bind(quem).first();
    if (n.n >= MAX_TRIES) return json({ erro: "espere" }, 429);
    const body = await request.json().catch(() => ({}));
    if (!same(await hmac("senha", String(body.senha || "")), await hmac("senha", env.PAINEL_SENHA))) {
      await env.DB.prepare("INSERT INTO tentativas (quem, em) VALUES (?, ?)").bind(quem, now).run();
      return json({ erro: "senha" }, 401);
    }
    const exp = String(now + SESSION_DAYS * 864e5);
    const token = exp + "." + await hmac(sessionKey(env), exp);
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}` });
  }
  if (path === "/api/sair" && method === "POST") {
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0${secure}` });
  }

  if (!(await logged(request, env))) return json({ erro: "entrar" }, 401);

  if (path === "/api/agenda" && method === "GET") {
    const saved = await readSaved(env);
    return json(saved || { rev: 0, data: await seed(request, env) });
  }
  if (path === "/api/agenda" && method === "PUT") {
    const body = await request.json().catch(() => null);
    let data;
    try { data = clean(body && body.data); } catch (e) { return json({ erro: "dados", detalhe: e.message }, 400); }
    await ensureTables(env);
    // Só salva se ninguém salvou outra coisa enquanto isso. Cada versão fica guardada no banco.
    const res = await env.DB.prepare("INSERT INTO agenda (salvo_em, dados) SELECT ?, ? WHERE (SELECT COALESCE(MAX(id), 0) FROM agenda) = ?")
      .bind(new Date().toISOString(), JSON.stringify(data), Number(body.rev) || 0).run();
    if (!res.meta.changes) return json({ erro: "mudou" }, 409);
    return json({ rev: res.meta.last_row_id, data });
  }
  return json({ erro: "endereco" }, 404);
}

// Trocar a senha desconecta todo mundo
function sessionKey(env) { return "sessao|" + env.PAINEL_SENHA; }
async function logged(request, env) {
  const m = new RegExp("(?:^|;\\s*)" + COOKIE + "=(\\d+)\\.([0-9a-f]+)").exec(request.headers.get("Cookie") || "");
  return !!m && Number(m[1]) > Date.now() && same(m[2], await hmac(sessionKey(env), m[1]));
}
async function hmac(key, text) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ================= Conferência dos dados =================
   Tudo que entra no banco passa por aqui: só campos conhecidos, datas de verdade e links http(s). */
function clean(d) {
  if (!d || !Array.isArray(d.events) || d.events.length > 1000) throw new Error("agenda vazia ou grande demais");
  const day = (s) => {
    if (typeof s !== "string" || !/^20\d\d-\d\d-\d\d$/.test(s) || isNaN(Date.parse(s)) || new Date(s + "T00:00:00Z").toISOString().slice(0, 10) !== s) throw new Error("data inválida");
    return s;
  };
  const str = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
  const link = (s) => {
    s = str(s, 500);
    if (!s) return "";
    let u;
    try { u = new URL(s); } catch (e) { throw new Error("link inválido"); }
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("link inválido");
    return u.href;
  };
  const events = d.events.map((e) => {
    const out = { startDate: day(e.startDate), endDate: day(e.endDate) };
    if (out.endDate < out.startDate) throw new Error("o último dia vem antes do primeiro");
    out.name = e.name && typeof e.name === "object" ? { en: str(e.name.en, 120), pt: str(e.name.pt, 120), es: str(e.name.es, 120) } : str(e.name, 120);
    if (!(out.name.en || (typeof out.name === "string" && out.name))) throw new Error("evento sem nome");
    out.location = str(e.location, 120);
    if (e.short) out.short = str(e.short, 40);
    out.isLocation = e.isLocation === true;
    const a = link(e.link), b = link(e.instagram);
    if (a) out.link = a;
    if (b) out.instagram = b;
    out.instructor = ["nina", "matheus"].includes(e.instructor) ? e.instructor : "both";
    return out;
  }).sort((a, b) => a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0);
  const region = (r) => { if (!["eu", "us", "br"].includes(r)) throw new Error("região inválida"); return r; };
  const weekends = {};
  for (const key of Object.keys(d.weekends || {}).sort()) {
    if (new Date(day(key) + "T00:00:00Z").getUTCDay() !== 5) throw new Error("fim de semana inválido");
    const w = d.weekends[key], out = {};
    if (w.closed) out.closed = true;
    else if (w.region) { out.region = region(w.region); if (w.weekdaysFrom) out.weekdaysFrom = day(w.weekdaysFrom); }
    if (w.nina) out.nina = region(w.nina);
    if (Object.keys(out).length) weekends[key] = out;
  }
  const month = (s) => { if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(s)) throw new Error("mês inválido"); return s; };
  const calendar = { from: month(d.calendar && d.calendar.from), to: month(d.calendar && d.calendar.to) };
  if (calendar.to < calendar.from) throw new Error("mês inválido");
  return { events, weekends, calendar };
}
