// Sistema de archivos virtual con las rutas que tendría el theme instalado en DSpace Angular.
// La lista incluye solo SCSS y el CSS de noUiSlider.
const ROOT = "/vendor/dspace-angular/";
const THEME = "/vendor/lareferencia-dspace-theme/";
const VARIANT = THEME + "variants/dspace/";
export const THEME_DIR = "src/themes/lareferencia-dspace-theme/";

const raw = import.meta.glob<string>(
  ["/vendor/dspace-angular/**/*.{scss,css}", "/vendor/lareferencia-dspace-theme/styles/*.scss", "/vendor/lareferencia-dspace-theme/variants/dspace/styles/*.scss"],
  { query: "?raw", import: "default", eager: true },
);

export type Files = ReadonlyMap<string, string>;

export function baseFiles(base: "lareferencia" | "dspace"): Map<string, string> {
  const files = new Map<string, string>();
  const variant: [string, string][] = [];
  for (const [path, text] of Object.entries(raw)) {
    if (path.startsWith(VARIANT)) variant.push([THEME_DIR + path.slice(VARIANT.length), text]);
    else if (path.startsWith(THEME)) files.set(THEME_DIR + path.slice(THEME.length), text);
    else files.set(path.slice(ROOT.length).replace(/^libs\//, "node_modules/"), text);
  }
  if (base === "dspace") for (const [path, text] of variant) files.set(path, text);
  return files;
}
