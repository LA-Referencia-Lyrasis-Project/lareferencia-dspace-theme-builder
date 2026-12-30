// Archivos del theme y fuentes que usan las páginas capturadas y el CSS compilado.
import type { BaseStyle } from "../model/colors";
import { fontUrls } from "../model/fontUrls";

const THEME = "/vendor/lareferencia-dspace-theme/";
const VARIANT = THEME + "variants/dspace/";
const IN_DSPACE = "assets/lareferencia-dspace-theme/";

const files = import.meta.glob<string>(
  [
    "/vendor/lareferencia-dspace-theme/assets/images/**/*.*",
    "/vendor/lareferencia-dspace-theme/variants/dspace/assets/images/**/*.*",
    "/vendor/lareferencia-dspace-theme/variants/dspace/assets/fonts/*.woff2",
    "/vendor/dspace-angular/src/assets/images/*.svg",
    "/vendor/dspace-angular/libs/@fortawesome/fontawesome-free/webfonts/*.woff2",
  ],
  { query: "?url", import: "default", eager: true },
);
const absolute = (url: string) => new URL(url, document.baseURI).href;
const fonts = new Map(Object.entries({ ...files, ...fontUrls }).filter(([path]) => path.endsWith(".woff2")).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1), url]));

/** Logo y favicon del estilo base. */
export function baseImages(base: BaseStyle): { logo: string; favicon: string } {
  const dir = `${base === "dspace" ? VARIANT : THEME}assets/images/`;
  return { logo: files[`${dir}logo.${base === "dspace" ? "svg" : "png"}`], favicon: files[`${dir}favicons/favicon.ico`] };
}

/** Reemplaza las rutas de imágenes de DSpace por las del builder. */
export function withImages(html: string, base: BaseStyle): string {
  return html.replace(/(?<=["\s,])assets\/[\w./-]+/g, (path) => {
    const file = path.startsWith(IN_DSPACE) ? path.slice(IN_DSPACE.length) : null;
    const url = file === null ? files[`/vendor/dspace-angular/src/${path}`] : (base === "dspace" ? files[`${VARIANT}assets/${file}`] : undefined) ?? files[`${THEME}assets/${file}`];
    if (!url) console.warn(`Vista previa: falta ${path}`);
    return url ? absolute(url) : "data:,";
  });
}

/** Las hojas construidas no tienen URL propia: las fuentes van con ruta absoluta y lo que las páginas no usan se quita. */
export function withFonts(css: string): string {
  return css
    // Alternativa .ttf de Font Awesome para navegadores sin woff2.
    .replace(/,\s*url\([^)]*\.ttf[^)]*\)\s*format\([^)]*\)/g, "")
    .replace(/url\(\s*(["']?)(?!data:)([^"')]+)\1\s*\)/g, (_, _quote, path: string) => {
      const url = fonts.get(path.slice(path.lastIndexOf("/") + 1));
      return url ? `url("${absolute(url)}")` : "none";
    });
}
