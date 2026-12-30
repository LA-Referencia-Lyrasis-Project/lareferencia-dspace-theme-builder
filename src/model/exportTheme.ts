// Arma el ZIP: la base elegida más lo que cambió el usuario. Se carga recién al descargar.
import sources from "../../vendor/sources.json";
import type { BaseStyle } from "./colors";
import { effectiveFont } from "./fonts";
import { fontUrls } from "./fontUrls";
import { logoHeightCss } from "./logoSize";
import { PROJECT_FILE, PROJECT_FORMAT, PROJECT_VERSION, THEME_FOLDER, imagePath, validProject, type Project } from "./project";
import readme from "./LEEME.txt?raw";
import { customStyles } from "./styles";
import { LANGS, baseTexts } from "./texts";
import { makeZip, type ZipEntry } from "./zip";

const THEME = "/vendor/lareferencia-dspace-theme/";
const VARIANT = `${THEME}variants/dspace/`;

const sourceTexts = import.meta.glob<string>(
  ["/vendor/lareferencia-dspace-theme/**/*.{ts,html,scss,json5,cjs,sh,txt}", "/vendor/lareferencia-dspace-theme/LICENSE-DSpace"],
  { query: "?raw", import: "default", eager: true },
);
const binaries = import.meta.glob<string>("/vendor/lareferencia-dspace-theme/**/*.{png,jpg,webp,svg,ico,woff2}", { query: "?url", import: "default", eager: true });

const fontLicenses = import.meta.glob<string>("/node_modules/@fontsource-variable/{open-sans,source-sans-3,noto-serif}/LICENSE", { query: "?raw", import: "default", eager: true });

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

export async function themeEntries(edited: Project, readBinary: ReadBinary = download): Promise<ZipEntry[]> {
  const project = validProject(edited);
  const { base, colors, font, texts, footerUrl, logo, favicon } = project;
  const text = baseEntries(base, sourceTexts), urls = baseEntries(base, binaries);

  const styles = customStyles(base, colors, font);
  text.set("styles/_custom_sass.scss", text.get("styles/_custom_sass.scss")! + styles.sass);
  text.set("styles/_custom_css.scss", text.get("styles/_custom_css.scss")! + styles.css + logoHeightCss(project));

  const added = effectiveFont(base, font);
  for (const [, file] of styles.css.matchAll(/assets\/fonts\/([\w.-]+\.woff2)/g)) {
    urls.set(`assets/fonts/${file}`, binaries[`${VARIANT}assets/fonts/${file}`] ?? fontUrls[`/node_modules/@fontsource-variable/${added}/files/${file}`]);
  }
  if (added === "nunito") text.set("assets/fonts/OFL-Nunito.txt", sourceTexts[`${VARIANT}assets/fonts/OFL-Nunito.txt`]);
  else if (added && styles.css.includes("@font-face")) text.set(`assets/fonts/OFL-${added}.txt`, fontLicenses[`/node_modules/@fontsource-variable/${added}/LICENSE`]);

  for (const { id } of LANGS) if (texts[id]) text.set(`assets/i18n/${id}.json5`, JSON.stringify({ ...baseTexts(base, id), ...texts[id] }, null, 2) + "\n");

  if (footerUrl && base === "lareferencia") {
    text.set("custom/theme-config.ts", replaceOnce(text.get("custom/theme-config.ts")!, /(\burl: )'[^']*'/, `'${footerUrl}'`));
  }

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
    base, colors, font, texts, footerUrl, logo: logo?.kind ?? null, logoHeight: project.logoHeight, favicon: favicon?.kind ?? null,
  };
  return [
    { name: "LEEME.txt", data: enc.encode(readme) },
    { name: PROJECT_FILE, data: enc.encode(JSON.stringify(file, null, 2) + "\n") },
    ...[...files].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, data]) => ({ name: `${THEME_FOLDER}/${p}`, data, executable: p === "install.sh" })),
  ];
}

export const themeZip = async (project: Project) => makeZip(await themeEntries(project));
