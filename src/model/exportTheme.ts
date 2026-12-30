// Arma el ZIP: la base elegida más lo que cambió el usuario. Se carga recién al descargar.
import sources from "../../vendor/sources.json";
import { customCss, customSass, validColors, type BaseStyle } from "./colors";
import { PROJECT_FILE, PROJECT_FORMAT, PROJECT_VERSION, THEME_FOLDER, imagePath, type Project } from "./project";
import readme from "./LEEME.txt?raw";
import { makeZip, type ZipEntry } from "./zip";

const THEME = "/vendor/lareferencia-dspace-theme/";
const VARIANT = `${THEME}variants/dspace/`;

const texts = import.meta.glob<string>(
  ["/vendor/lareferencia-dspace-theme/**/*.{ts,html,scss,json5,cjs,sh,txt}", "/vendor/lareferencia-dspace-theme/LICENSE-DSpace"],
  { query: "?raw", import: "default", eager: true },
);
const binaries = import.meta.glob<string>("/vendor/lareferencia-dspace-theme/**/*.{png,jpg,webp,svg,ico,woff2}", { query: "?url", import: "default", eager: true });

type ReadBinary = (url: string) => Promise<Uint8Array>;
const download: ReadBinary = async (url) => {
  const r = await fetch(new URL(url, document.baseURI));
  if (!r.ok) throw new Error(`No se pudo leer ${url} (${r.status}).`);
  return new Uint8Array(await r.arrayBuffer());
};

/** Archivos del estilo base, con la variante de DSpace ya copiada encima. Sin variants/ ni los README del repo. */
function baseEntries<T>(base: BaseStyle, files: Record<string, T>): Map<string, T> {
  const all = Object.entries(files);
  const out = new Map(all.filter(([p]) => !p.startsWith(`${THEME}variants/`)).map(([p, f]) => [p.slice(THEME.length), f]));
  if (base === "dspace") for (const [p, f] of all) if (p.startsWith(VARIANT)) out.set(p.slice(VARIANT.length), f);
  return out;
}

function replaceOnce(text: string, pattern: RegExp, value: string): string {
  if (text.match(new RegExp(pattern, "g"))?.length !== 1) throw new Error("custom/theme-config.ts no tiene el formato esperado.");
  return text.replace(pattern, (_, before: string) => before + value);
}

export async function themeEntries(project: Project, readBinary: ReadBinary = download): Promise<ZipEntry[]> {
  const { base, logo, favicon } = project;
  const colors = validColors(project.colors);
  const text = baseEntries(base, texts), urls = baseEntries(base, binaries);

  text.set("styles/_custom_sass.scss", text.get("styles/_custom_sass.scss")! + customSass(colors));
  text.set("styles/_custom_css.scss", text.get("styles/_custom_css.scss")! + customCss(colors));

  const images = new Map<string, Uint8Array>();
  if (logo) {
    const path = imagePath("logo", logo.kind);
    for (const p of [...urls.keys()]) if (/^assets\/images\/logo\.\w+$/.test(p)) urls.delete(p);
    images.set(path, logo.data);
    let config = text.get("custom/theme-config.ts")!;
    config = replaceOnce(config, /(\bsrc: )'[^']*'/, `'assets/${THEME_FOLDER}/${path.slice("assets/".length)}'`);
    config = replaceOnce(config, /(\bwidth: )[\d.]+/, String(logo.width));
    config = replaceOnce(config, /(\bheight: )[\d.]+/, String(logo.height));
    text.set("custom/theme-config.ts", config);
  }
  if (favicon) {
    // El instalador registra todos los favicon.* que encuentra: solo puede quedar el elegido.
    for (const p of [...urls.keys()]) if (p.startsWith("assets/images/favicons/")) urls.delete(p);
    images.set(imagePath("favicon", favicon.kind), favicon.data);
  }

  const enc = new TextEncoder();
  const files = new Map<string, Uint8Array>([...text].map(([p, t]) => [p, enc.encode(t)] as const));
  await Promise.all([...urls].map(async ([p, url]) => { files.set(p, await readBinary(url)); }));
  for (const [p, data] of images) files.set(p, data);

  const file = {
    format: PROJECT_FORMAT, version: PROJECT_VERSION, dspace: "10", themeCommit: sources["lareferencia-dspace-theme"].commit,
    base, colors, logo: logo?.kind ?? null, favicon: favicon?.kind ?? null,
  };
  return [
    { name: "LEEME.txt", data: enc.encode(readme) },
    { name: PROJECT_FILE, data: enc.encode(JSON.stringify(file, null, 2) + "\n") },
    ...[...files].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, data]) => ({ name: `${THEME_FOLDER}/${p}`, data, executable: p === "install.sh" })),
  ];
}

export const themeZip = async (project: Project) => makeZip(await themeEntries(project));
