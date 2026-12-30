// Declaraciones y archivos de las fuentes incluidas. Nunito viene del theme; las otras, de @fontsource-variable.
import { FONTS, type FontId } from "./fonts";
import nunito from "../../vendor/lareferencia-dspace-theme/variants/dspace/styles/_fonts.scss?raw";

// Vite ignora node_modules si el patrón se combina con otros en una misma lista.
const css = import.meta.glob<string>("/node_modules/@fontsource-variable/{open-sans,source-sans-3,noto-serif}/{wght,wght-italic}.css", { query: "?raw", import: "default", eager: true });
const SUBSETS = /-(latin|latin-ext|cyrillic|greek|vietnamese)-wght-/;

/** Reglas @font-face con las rutas que tendrán en el theme (relativas a styles/). */
export function fontFaces(font: FontId | null): string {
  if (!FONTS.find((f) => f.id === font)?.bundled) return "";
  if (font === "nunito") return nunito;
  return Object.entries(css)
    .filter(([p]) => p.includes(`/${font}/`))
    .flatMap(([, text]) => text.match(/@font-face \{[^}]*\}/g) ?? [])
    .filter((rule) => SUBSETS.test(rule))
    .map((rule) => rule.replace(/url\(\.\/files\/([\w.-]+)\)/, "url('../assets/fonts/$1')") + "\n")
    .join("");
}
