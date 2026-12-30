// Captura páginas de un DSpace 10 real, con el theme instalado, y las guarda sin datos reales:
//   google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=<carpeta nueva> about:blank
//   node scripts/capture.mjs --base lareferencia --url http://localhost:4000 --item <uuid> [--page home]... [--shots <carpeta>]
// El sitio necesita al menos cinco comunidades de primer nivel, la primera con tres colecciones, y cinco ítems.
// --item es un ítem con miniatura, un archivo y sin tipo de entidad. Requiere Node.js 22.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({ options: { base: { type: "string" }, url: { type: "string" }, chrome: { type: "string", default: "http://127.0.0.1:9333" }, shots: { type: "string" }, item: { type: "string" }, page: { type: "string", multiple: true } } });
if (!["lareferencia", "dspace"].includes(args.base) || !args.url || !args.item) throw new Error("Uso: node scripts/capture.mjs --base <lareferencia|dspace> --url <DSpace> --item <uuid>");
const out = join(dirname(fileURLToPath(import.meta.url)), "../src/preview/captured");
const VIEWS = { desktop: 1280, mobile: 390 };
// ready se evalúa en la página: indica que ya está todo el contenido.
const PAGES = {
  home: { path: "home", ready: () => document.querySelectorAll("ds-recent-item-list ds-item-search-result-list-element").length >= 5 && document.querySelectorAll("ds-community-list-element").length >= 5 },
  search: { path: "search?spc.rpp=5", ready: () => document.querySelectorAll("ds-search-results ds-item-search-result-list-element").length >= 5 && document.querySelectorAll("ds-search-facet-option").length >= 5 },
  item: { path: `items/${args.item}`, ready: () => document.querySelector("ds-item-page-file-section a") && document.querySelector("ds-item-page-collections a") && document.querySelectorAll(".breadcrumb-item").length >= 4 },
  communities: { path: "community-list", ready: () => document.querySelectorAll(".expandable-node").length >= 5, open: () => document.querySelector(".expandable-node button").click(), opened: () => document.querySelectorAll("cdk-tree-node").length >= 8 },
  login: { path: "login", ready: () => document.querySelector("ds-log-in input") },
};
const pages = args.page ?? Object.keys(PAGES);
for (const p of pages) if (!PAGES[p]) throw new Error(`Página desconocida: ${p}`);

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
const COLLECTIONS = [["Artículos", 46], ["Datos de investigación", 17], ["Tesis de grado", 38], ["Tesis de posgrado", 27]];
/** Lo que muestra la página del ítem y no aparece en los listados. */
const ITEM_DETAILS = {
  "dc.subject": ["datos de investigación", "preservación digital", "repositorios institucionales"],
  "dc.identifier.citation": "Pérez, A. (2025). Gestión de datos de investigación en repositorios institucionales. Editorial Universitaria.",
  "dc.identifier.uri": "hdl:20.500.00000/123",
  "dc.type": "Artículo",
};
const FILE = { name: "gestion-de-datos.pdf", sizeBytes: 1_482_000 };
const FACETS = {
  author: [["Gómez, Luis", 18], ["Pérez, Ana", 14], ["Rodríguez, Elena", 11], ["Silva, Marta", 9], ["Fernández, Diego", 6]],
  subject: [["educación", 21], ["medio ambiente", 16], ["repositorios institucionales", 12], ["salud pública", 9], ["historia", 7]],
  dateIssued: [["2020 - 2025", 31], ["2010 - 2019", 17]],
  has_content_in_original_bundle: [["true", 40], ["false", 8]],
};
const md = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, [v].flat().map((value, place) => ({ value, language: null, authority: null, confidence: -1, place }))]));

const real = new Set();
/** Anota los textos reales que se reemplazan, para comprobar después que ninguno llegó a la captura. */
function note(o) {
  for (const v of [o.name, o.label, ...Object.values(o.metadata ?? {}).flat().map((m) => m.value)]) if (typeof v === "string" && v.trim().length > 7) real.add(v.trim());
}
const order = { community: [], collection: [] };
const place = (type, uuid) => { if (!order[type].includes(uuid)) order[type].push(uuid); return order[type].indexOf(uuid); };

/** Reemplaza nombre y metadatos de un objeto de DSpace. index: su lugar en la lista ficticia. */
function fakeObject(o, index) {
  note(o);
  if (o.type === "item") {
    const [title, authors, date, publisher, abstract] = ITEMS[index % ITEMS.length];
    Object.assign(o, { name: title, entityType: index === 0 && o.uuid !== args.item ? "Publication" : null, metadata: md({ "dc.title": title, "dc.contributor.author": authors, "dc.date.issued": date, "dc.publisher": publisher, "dc.description.abstract": abstract, ...(o.uuid === args.item && ITEM_DETAILS), ...(index === 0 && o.uuid !== args.item && { "dspace.entity.type": "Publication" }) }) });
  } else if (o.type === "community") {
    const [name, about, count] = COMMUNITIES[index % COMMUNITIES.length];
    Object.assign(o, { name, archivedItemsCount: count, metadata: md({ "dc.title": name, "dc.description.abstract": about }) });
  } else if (o.type === "collection") {
    const [name, count] = COLLECTIONS[index % COLLECTIONS.length];
    Object.assign(o, { name, archivedItemsCount: count, metadata: md({ "dc.title": name }) });
  } else if (o.type === "bitstream") Object.assign(o, { ...FILE, metadata: md({ "dc.title": FILE.name }) });
}
function fakeAll(o) {
  if (Array.isArray(o)) return o.forEach(fakeAll);
  if (!o || typeof o !== "object") return;
  if (o.type === "item") fakeObject(o, 0);
  else if (o.type === "community" || o.type === "collection") fakeObject(o, place(o.type, o.uuid));
  else if (o.type === "bitstream") fakeObject(o);
  else if (o.type === "site") { note(o); Object.assign(o, { name: "Repositorio", metadata: {} }); }
  for (const v of Object.values(o)) fakeAll(v);
}

/** Opciones que un DSpace recién instalado no muestra a los visitantes. */
const HIDDEN_FEATURES = /feature=(canSendFeedback|canViewUsageStatistics|coarNotifyEnabled|canSeeQA)\b/;

function fake(url, json) {
  if (HIDDEN_FEATURES.test(url)) { delete json._embedded; json.page = { ...json.page, totalElements: 0, totalPages: 0 }; return; }
  if (url.includes("/core/communities/search/top")) {
    const list = json._embedded?.communities;
    if (!(list?.length >= 5)) throw new Error("El sitio necesita cinco comunidades de primer nivel.");
    json._embedded.communities = list.slice(0, 5);
    order.community = json._embedded.communities.map((c) => c.uuid);
    json.page = url.includes("size=5") ? PAGE : { size: 20, totalElements: 5, totalPages: 1, number: 0 };
  }
  if (/\/communities\/[^/]+\/collections/.test(url)) return (json._embedded?.collections ?? []).forEach(fakeObject);
  const found = json._embedded?.searchResult?._embedded?.objects;
  if (found) {
    if (found.length < 5) throw new Error("El sitio necesita cinco resultados.");
    // La búsqueda puede traer objetos de otros tipos o sin miniatura: todos se convierten en ítems con miniatura.
    json._embedded.searchResult._embedded.objects = found.slice(0, 5).map((o, i) => {
      const item = o._embedded.indexableObject;
      note(item);
      item.type = "item";
      item.uniqueType = "core.item";
      fakeObject(item, i);
      item._embedded = { ...item._embedded, thumbnail: thumbnail(item) };
      return { ...o, hitHighlights: {} };
    });
    if (url.includes("page=") && !url.includes("sort=dc.date.accessioned")) json._embedded.searchResult.page = { number: 0, size: 5, totalElements: 48, totalPages: 10 };
    return;
  }
  if (json._embedded?.facets) json._embedded.facets = json._embedded.facets.filter((f) => FACETS[f.name]);
  const values = json._embedded?.values;
  if (values && FACETS[json.name]) {
    values.forEach(note);
    json._embedded.values = FACETS[json.name].map(([label, count]) => ({ ...values[0], label, count }));
    return;
  }
  fakeAll(json);
}
/** Miniatura de un ítem. El contenido lo responde intercept. */
function thumbnail(item) {
  const self = item._links.self.href.replace(/\/items\/.*/, `/bitstreams/${item.uuid}`);
  return { id: item.uuid, uuid: item.uuid, name: "miniatura", metadata: {}, bundleName: "THUMBNAIL", sizeBytes: 1000, sequenceId: 1, type: "bitstream", uniqueType: "core.bitstream", _links: { self: { href: self }, content: { href: `${self}/content` }, bundle: { href: `${self}/bundle` }, format: { href: `${self}/format` }, thumbnail: { href: `${self}/thumbnail` } } };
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
let failure = null;
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.fail(new Error(`${p.method}: ${m.error.message}`)) : p.ok(m.result); return; }
  if (m.method === "Fetch.requestPaused") intercept(m.params).catch((e) => { failure ??= e; });
};
async function intercept({ requestId, request, responseStatusCode, responseHeaders }) {
  const type = responseHeaders?.find((h) => /^content-type$/i.test(h.name))?.value ?? "";
  if (request.method !== "GET" || responseStatusCode !== 200) {
    // Miniaturas inventadas por thumbnail(): el sitio no las tiene.
    if (/\/bitstreams\/[^/]+\/content/.test(request.url)) return svg(requestId);
    return send("Fetch.continueRequest", { requestId });
  }
  if (/\/bitstreams\/[^/]+\/content/.test(request.url)) return svg(requestId);
  if (!/json/.test(type)) return send("Fetch.continueRequest", { requestId });
  const { body, base64Encoded } = await send("Fetch.getResponseBody", { requestId });
  const json = JSON.parse((base64Encoded ? Buffer.from(body, "base64").toString("utf8") : body) || "null");
  if (json) fake(request.url, json);
  const headers = responseHeaders.filter((h) => !/^content-(length|encoding)$/i.test(h.name))
    // Solo el ingreso con contraseña, que es el que trae DSpace.
    .map((h) => (/^www-authenticate$/i.test(h.name) ? { ...h, value: 'password realm="DSpace REST API"' } : h));
  await send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(json ? JSON.stringify(json) : "").toString("base64") });
}
const svg = (requestId) => send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "image/svg+xml" }], body: Buffer.from(decodeURIComponent(cover(0).split(",")[1])).toString("base64") });
async function evaluate(fn, ...params) {
  const r = await send("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(params)})`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}

// ───── En la página ─────
async function waitFor(ready) {
  const loading = () => [...document.querySelectorAll("ds-loading, ds-themed-loading")].find((e) => e.checkVisibility());
  for (let i = 0; i < 600 && !(ready() && document.querySelector("footer") && !loading()); i++) await new Promise((r) => setTimeout(r, 50));
  if (!ready() || loading()) throw new Error(`La página ${location.pathname} no terminó de cargar. ${loading()?.parentElement.outerHTML.slice(0, 300) ?? ""}`);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 1500)); // animaciones y recortes de texto
}
function prepare(covers) {
  document.querySelectorAll("#orejime, #dspace-a2a, ds-notifications-board, ds-live-region, script, noscript").forEach((e) => e.remove());
  document.querySelectorAll("#language-menu-list, #loginDropdownMenu").forEach((e) => e.replaceChildren());
  document.querySelectorAll("main ds-thumbnail, ds-recent-item-list ds-thumbnail").forEach((t, i) => {
    const img = t.querySelector("img");
    if (!img) throw new Error("Falta la miniatura de un ítem.");
    img.src = covers[i];
  });
  // Lo que se eligió es una propiedad: sin el atributo no pasa a la captura.
  for (const s of document.querySelectorAll("select")) [...s.options].forEach((o) => o.toggleAttribute("selected", o.selected));
  // Como texto, el navegador no ofrece completar ni guardar la contraseña en el builder.
  for (const e of document.querySelectorAll("input[type=password]")) e.type = "text";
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
  const keep = /^(_ng|aria-|data-bs-)|^(id|class|role|type|src|srcset|alt|width|height|href|placeholder|title|lang|value|tabindex|disabled|selected|for|data-style)$/;
  for (const e of body.querySelectorAll("*")) {
    // La CSP del builder bloquea los atributos style: la vista previa los aplica desde data-style.
    if (e.getAttribute("style")) e.dataset.style = e.getAttribute("style");
    if (e.hasAttribute("href")) e.setAttribute("href", "#");
    const classes = [...e.classList].filter((c) => !/^ng-/.test(c)).join(" ");
    classes ? e.setAttribute("class", classes) : e.removeAttribute("class");
    for (const { name } of [...e.attributes]) if (!keep.test(name)) e.removeAttribute(name);
  }
  const html = body.innerHTML.replace(/=""/g, "").replace(/[ \t]*\n\s*/g, "\n").trim() + "\n";
  if (/<img[^>]* src="(?!data:|assets\/)/.test(html)) throw new Error("Quedó una imagen que no es del theme ni de DSpace.");
  if (html.includes(site) || /https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:[^"]*/g, ""))) throw new Error("Quedó una URL del sitio en la captura.");
  return { html, css };
}

await send("Page.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/server/api*", requestStage: "Response" }] });
await send("Network.setCookie", { name: "dsLanguage", value: "es", url: args.url });
mkdirSync(out, { recursive: true });
const known = JSON.stringify([COMMUNITIES, ITEMS, COLLECTIONS, FACETS, ITEM_DETAILS, FILE]);
const wait = async (fn) => {
  const r = await send("Runtime.evaluate", { expression: `(${waitFor})(${fn})`, awaitPromise: true });
  if (failure) throw failure;
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
};
const css = new Set();
for (const page of pages) for (const [view, width] of Object.entries(VIEWS)) {
  const { path, ready, open, opened } = PAGES[page];
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: new URL(path, args.url.replace(/\/?$/, "/")).href });
  await wait(ready);
  if (open) { await evaluate(open); await wait(opened); }
  await evaluate(prepare, ITEMS.map((_, i) => cover(i)));
  if (args.shots) {
    const height = await evaluate(() => Math.round(document.querySelector("footer").getBoundingClientRect().bottom + scrollY));
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await new Promise((r) => setTimeout(r, 300));
    writeFileSync(join(args.shots, `real-${args.base}-${page}-${view}.png`), Buffer.from((await send("Page.captureScreenshot")).data, "base64"));
  }
  const result = await evaluate(serialize, new URL(args.url).host);
  const leaked = [...real].filter((t) => result.html.includes(t) && !known.includes(t));
  if (leaked.length) throw new Error(`Quedaron textos reales en ${page}: ${leaked.slice(0, 5).join(" | ")}`);
  result.css.forEach((c) => css.add(c));
  writeFileSync(join(out, `${args.base}-${page}-${view}.html`), result.html);
  console.log(`${args.base} ${page} ${view}: ${Math.round(result.html.length / 1024)} KB`);
}
// Con --page no están los estilos de las demás páginas: no se reemplaza la hoja completa.
// Ordenada: Angular agrega los estilos según van cargando los componentes, y eso cambia en cada captura.
if (!args.page) writeFileSync(join(out, `${args.base}.css`), [...css].sort().join("\n") + "\n");
await send("Fetch.disable");
ws.close();
