// Captura la portada de un DSpace 10 real, con el theme instalado, y la guarda sin datos reales:
//   google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=<carpeta nueva> about:blank
//   node scripts/capture.mjs --base lareferencia --url http://localhost:4000 [--shots <carpeta>]
// El sitio necesita al menos cinco comunidades de primer nivel y cinco ítems con miniatura. Requiere Node.js 22.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({ options: { base: { type: "string" }, url: { type: "string" }, chrome: { type: "string", default: "http://127.0.0.1:9333" }, shots: { type: "string" } } });
if (!["lareferencia", "dspace"].includes(args.base) || !args.url) throw new Error("Uso: node scripts/capture.mjs --base <lareferencia|dspace> --url <DSpace>");
const out = join(dirname(fileURLToPath(import.meta.url)), "../src/preview/captured");
const VIEWS = { desktop: 1280, mobile: 390 };

// ───── Datos ficticios ─────
const COMMUNITIES = [
  ["Facultad de Ciencias Exactas", "Tesis, artículos y datos de investigación de los departamentos de la facultad.", 128],
  ["Facultad de Humanidades", "Producción académica en historia, letras, filosofía y educación.", 96],
  ["Facultad de Ingeniería", "Informes técnicos, proyectos finales y publicaciones.", 74],
  ["Instituto de Salud Pública", "Investigaciones y materiales de divulgación.", 41],
  ["Revistas institucionales", "Colecciones completas de las revistas editadas por la universidad.", 212],
];
const ITEMS = [
  ["Gestión de datos de investigación en repositorios institucionales", ["Pérez, Ana"], "2025", "Editorial Universitaria", "Este trabajo describe un flujo para depositar, describir y preservar conjuntos de datos en un repositorio institucional. Se analizan las decisiones tomadas por tres equipos de investigación, las dificultades para documentar los archivos y los criterios usados para asignar licencias. Se propone una guía breve para acompañar a los autores durante el depósito."],
  ["Calidad del agua en cuencas rurales: un estudio comparado", ["Gómez, Luis", "Silva, Marta"], "2024-08-15", "Revista de Ciencias Ambientales", "Se comparan muestras tomadas durante dos años en cuatro cuencas rurales. Los resultados muestran variaciones estacionales y diferencias asociadas al uso del suelo. El artículo discute las limitaciones del muestreo y plantea recomendaciones para un programa de monitoreo sostenido con participación de las comunidades locales y de los organismos responsables."],
  ["Lectura y escritura en el primer año universitario", ["Rodríguez, Elena"], "2023-11-02", "Facultad de Humanidades", "Tesis de maestría sobre las prácticas de lectura y escritura de estudiantes ingresantes."],
  ["Modelos de bajo costo para la detección temprana de plagas", ["Fernández, Diego", "Costa, Júlia"], "2023", "Facultad de Ingeniería", "Se presenta un prototipo de sensor y un modelo de clasificación evaluado en cultivos de pequeña escala. El sistema funciona sin conexión permanente y puede repararse con componentes disponibles localmente. Se publican los datos, el código y los planos para facilitar su reutilización por otros grupos y productores."],
  ["Archivos orales y memoria barrial", ["Martínez, Sofía"], "2022-05-20", "Instituto de Historia", "Catálogo comentado de entrevistas realizadas en seis barrios de la ciudad."],
];
const PAGE = { size: 5, totalElements: 8, totalPages: 2, number: 0 };
const md = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, [v].flat().map((value, place) => ({ value, language: null, authority: null, confidence: -1, place }))]));

function fakeCommunities(json) {
  const list = json._embedded?.communities;
  if (!(list?.length >= 5)) throw new Error("El sitio necesita cinco comunidades de primer nivel.");
  json._embedded.communities = list.slice(0, 5).map((c, i) => {
    const [name, about, count] = COMMUNITIES[i];
    return { ...c, name, archivedItemsCount: count, metadata: md({ "dc.title": name, "dc.description.abstract": about }) };
  });
  json.page = PAGE;
}
function fakeItems(json) {
  const list = json._embedded?.searchResult?._embedded?.objects;
  if (!list?.length || list[0]._embedded?.indexableObject?.type !== "item") return false;
  if (list.length < 5) throw new Error("El sitio necesita cinco ítems.");
  json._embedded.searchResult._embedded.objects = list.slice(0, 5).map((o, i) => {
    const [title, authors, date, publisher, abstract] = ITEMS[i];
    const item = o._embedded.indexableObject;
    const type = item.metadata["dspace.entity.type"]?.[0].value;
    Object.assign(item, { name: title, metadata: md({ "dc.title": title, "dc.contributor.author": authors, "dc.date.issued": date, "dc.publisher": publisher, "dc.description.abstract": abstract, ...(type && { "dspace.entity.type": type }) }) });
    return { ...o, hitHighlights: {} };
  });
  return true;
}
const cover = (i) => {
  const [bg, fg] = [["#e3e8ee", "#8796a8"], ["#e6ece4", "#8ea087"], ["#eee7e0", "#a8957f"], ["#e8e4ee", "#9488a8"], ["#e2ecec", "#7fa3a3"]][i];
  const lines = [70, 92, 114].map((y, k) => `<rect x="30" y="${y}" width="${[150, 180, 110][k]}" height="10" fill="${fg}"/>`).join("");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320"><rect width="240" height="320" fill="${bg}"/>${lines}<circle cx="${70 + i * 25}" cy="215" r="${38 + i * 4}" fill="${fg}" opacity=".5"/></svg>`)}`;
};

// ───── Chrome ─────
const tab = (await (await fetch(`${args.chrome}/json`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error("No se pudo conectar con Chrome.")); });
let lastId = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((ok, fail) => { pending.set(++lastId, { ok, fail, method }); ws.send(JSON.stringify({ id: lastId, method, params })); });
const replaced = { communities: false, items: false };
let failure = null;
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.fail(new Error(`${p.method}: ${m.error.message}`)) : p.ok(m.result); return; }
  if (m.method === "Fetch.requestPaused") intercept(m.params).catch((e) => { failure ??= e; });
};
async function intercept({ requestId, request, responseStatusCode, responseHeaders }) {
  const isCommunities = request.url.includes("/core/communities/search/top");
  if (request.method === "GET" && responseStatusCode === 200) {
    const { body, base64Encoded } = await send("Fetch.getResponseBody", { requestId });
    const json = JSON.parse(base64Encoded ? Buffer.from(body, "base64").toString("utf8") : body);
    if (isCommunities) { fakeCommunities(json); replaced.communities = true; }
    else if (fakeItems(json)) replaced.items = true;
    const headers = responseHeaders.filter((h) => !/^content-(length|encoding)$/i.test(h.name));
    await send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(JSON.stringify(json)).toString("base64") });
  } else await send("Fetch.continueRequest", { requestId });
}
async function evaluate(fn, ...params) {
  const r = await send("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(params)})`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}

// ───── En la página ─────
async function waitReady() {
  const ready = () => document.querySelectorAll("ds-recent-item-list ds-item-search-result-list-element").length >= 5 && document.querySelectorAll("ds-community-list-element").length >= 5 && document.querySelector("footer");
  for (let i = 0; i < 400 && !ready(); i++) await new Promise((r) => setTimeout(r, 50));
  if (!ready()) throw new Error("La portada no terminó de cargar.");
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 1200)); // animaciones y recortes de texto
}
function prepare(covers) {
  document.querySelectorAll("#orejime, #dspace-a2a, ds-notifications-board, ds-live-region, script, noscript").forEach((e) => e.remove());
  document.querySelectorAll("#language-menu-list, #loginDropdownMenu").forEach((e) => e.replaceChildren());
  document.querySelectorAll("ds-recent-item-list ds-thumbnail").forEach((t, i) => {
    const img = t.querySelector("img");
    if (!img) throw new Error("Falta la miniatura de un ítem.");
    img.src = covers[i];
  });
}
function serialize(site) {
  const sheets = [...document.styleSheets];
  const theme = sheets.findIndex((s) => s.ownerNode.classList?.contains("theme-css"));
  if (theme < 0) throw new Error("No se encontró la hoja del theme.");
  const css = sheets.slice(theme + 1).filter((s) => s.ownerNode.tagName === "STYLE").map((s) => [...s.cssRules].map((r) => r.cssText).join("\n"));
  const body = document.body.cloneNode(true);
  const comments = document.createTreeWalker(body, NodeFilter.SHOW_COMMENT), dead = [];
  while (comments.nextNode()) dead.push(comments.currentNode);
  dead.forEach((c) => c.remove());
  const keep = /^(_ng|aria-|data-bs-)|^(id|class|role|type|src|srcset|alt|width|height|href|placeholder|title|lang|value|tabindex|disabled|data-style)$/;
  for (const e of body.querySelectorAll("*")) {
    // La CSP del builder bloquea los atributos style: la vista previa los aplica desde data-style.
    if (e.getAttribute("style")) e.dataset.style = e.getAttribute("style");
    if (e.hasAttribute("href")) e.setAttribute("href", "#");
    const classes = [...e.classList].filter((c) => !/^ng-/.test(c)).join(" ");
    classes ? e.setAttribute("class", classes) : e.removeAttribute("class");
    for (const { name } of [...e.attributes]) if (!keep.test(name)) e.removeAttribute(name);
  }
  const html = body.innerHTML.replace(/=""/g, "").replace(/[ \t]*\n\s*/g, "\n").trim() + "\n";
  if (html.includes(site) || /https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:[^"]*/g, ""))) throw new Error("Quedó una URL del sitio en la captura.");
  return { html, css };
}

await send("Page.enable");
await send("Fetch.enable", { patterns: ["*/core/communities/search/top*", "*/discover/search/objects*"].map((urlPattern) => ({ urlPattern, requestStage: "Response" })) });
await send("Network.setCookie", { name: "dsLanguage", value: "es", url: args.url });
mkdirSync(out, { recursive: true });
const css = new Set();
for (const [view, width] of Object.entries(VIEWS)) {
  Object.assign(replaced, { communities: false, items: false });
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: new URL("home", args.url.replace(/\/?$/, "/")).href });
  await evaluate(waitReady);
  if (failure) throw failure;
  if (!replaced.communities || !replaced.items) throw new Error("No se reemplazaron todos los datos: no se guarda la captura.");
  await evaluate(prepare, ITEMS.map((_, i) => cover(i)));
  if (args.shots) {
    const height = await evaluate(() => document.documentElement.scrollHeight);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await new Promise((r) => setTimeout(r, 300));
    writeFileSync(join(args.shots, `real-${args.base}-${view}.png`), Buffer.from((await send("Page.captureScreenshot")).data, "base64"));
  }
  const page = await evaluate(serialize, new URL(args.url).host);
  page.css.forEach((s) => css.add(s));
  writeFileSync(join(out, `${args.base}-${view}.html`), page.html);
  console.log(`${args.base} ${view}: ${Math.round(page.html.length / 1024)} KB`);
}
writeFileSync(join(out, `${args.base}.css`), [...css].join("\n") + "\n");
await send("Fetch.disable");
ws.close();
