/*
  MONTA O PACOTE PARA PUBLICAR:  node montar.mjs [versão] [pasta de saída]
  1. Copia as fotos em alta para press/photos e refaz o zip do material para eventos.
  2. Troca o ?v= dos arquivos pela versão informada (ex.: 20270102-1).
  3. Junta tudo na pasta de saída (padrão: ../publicar) e cria ../publicar.zip para enviar na Cloudflare.
*/
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const site = path.dirname(fileURLToPath(import.meta.url));
const version = process.argv[2];
const out = path.resolve(process.argv[3] || path.join(site, "..", "publicar"));
const tar = process.platform === "win32" ? "C:\\Windows\\System32\\tar.exe" : "tar";
const at = (...p) => path.join(site, ...p);
const load = (file, name) => { const box = { window: {} }; vm.runInNewContext(fs.readFileSync(at(file), "utf8"), box); return box.window[name]; };
const fresh = (dir) => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); };

/* ---------- Material para eventos ---------- */
const press = load("press/textos.js", "PRESS");
const tmp = fs.mkdtempSync(path.join(site, "..", ".material-"));
for (const d of ["photos", "logo"]) fs.mkdirSync(path.join(tmp, d));
for (const p of press.photos) {
  fs.copyFileSync(at("img/originais", p.src + ".jpg"), at("press/photos", p.file + ".jpg"));
  fs.copyFileSync(at("img/originais", p.src + ".jpg"), path.join(tmp, "photos", p.file + ".jpg"));
}
for (const f of fs.readdirSync(at("press/logo"))) fs.copyFileSync(at("press/logo", f), path.join(tmp, "logo", f));
for (const l of ["en", "pt", "es"]) {
  const u = press.ui[l];
  fs.writeFileSync(path.join(tmp, `bios-${l}.txt`), "\ufeff" + (press.bios.map((b) => `${b.name.toUpperCase()}\n\n${u.short}:\n${b.short[l]}\n\n${u.long}:\n${b.long[l]}`).join("\n\n\n") +
    `\n\n\n${u.tags}: ${press.tags.map((t) => t.at).join("  ")}\n`).replace(/\n/g, "\r\n"));
}
const kit = at("press/nina-and-matheus-press-kit.zip");
fs.rmSync(kit, { force: true });
execFileSync(tar, ["-a", "-cf", kit, "photos", "logo", "bios-en.txt", "bios-pt.txt", "bios-es.txt"], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });
const mb = Math.max(1, Math.round(fs.statSync(kit).size / 1048576));
fs.writeFileSync(at("press/textos.js"), fs.readFileSync(at("press/textos.js"), "utf8").replace(/zipMb: \d+/, "zipMb: " + mb));

/* ---------- Versão ---------- */
if (version) {
  if (!/^\d{8}-\d+$/.test(version)) throw new Error("Versão no formato AAAAMMDD-N");
  for (const f of ["index.html", "press/index.html", "painel/index.html"]) {
    fs.writeFileSync(at(f), fs.readFileSync(at(f), "utf8").replace(/\?v=[\d-]+/g, "?v=" + version));
  }
}

/* ---------- Pacote ---------- */
// Só limpa a pasta de saída se ela for mesmo um pacote antigo deste script
if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(path.join(out, "_worker.js"))) throw new Error("A pasta de saída já tem outras coisas: " + out);
fresh(out);
const files = ["_headers", "_redirects", "_routes.json", "_worker.js", "404.html", "index.html", "styles.css", "main.js", "data.js", "i18n.js", "sw.js", "robots.txt", "sitemap.xml"];
const dirs = ["img", "fonts", "press", "painel"];
for (const f of files) fs.copyFileSync(at(f), path.join(out, f));
for (const d of dirs) fs.cpSync(at(d), path.join(out, d), { recursive: true, filter: (s) => path.basename(s) !== "originais" });
for (const l of ["pt", "es"]) { fs.mkdirSync(path.join(out, l)); fs.copyFileSync(at("index.html"), path.join(out, l, "index.html")); }
// Agenda usada enquanto ninguém salvou nada no painel
const S = load("data.js", "SITE");
fs.writeFileSync(path.join(out, "agenda-inicial.json"), JSON.stringify({ events: S.events, weekends: S.weekends, calendar: S.calendar }));
const zip = out + ".zip";
fs.rmSync(zip, { force: true });
execFileSync(tar, ["-a", "-cf", zip, ...fs.readdirSync(out)], { cwd: out });
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`Pronto: ${count(out)} arquivos, ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB → ${zip}\nMaterial para eventos: ${mb} MB`);
