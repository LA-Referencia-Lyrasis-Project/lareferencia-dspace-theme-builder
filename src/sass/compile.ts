import { Logger, compileString } from "sass";
import type { BaseStyle, ColorOverrides } from "../model/colors";
import type { FontId } from "../model/fonts";
import { customStyles } from "../model/styles";
import { THEME_DIR, baseFiles, type Files } from "./files";

const SCHEME = "theme:/";

/** Resuelve parciales, extensiones y el prefijo ~ de webpack, igual que la compilación de DSpace. */
export function resolve(files: Files, path: string): string | null {
  const slash = path.lastIndexOf("/") + 1;
  const dir = path.slice(0, slash), name = path.slice(slash);
  const names = /\.(scss|css)$/.test(name) ? [name] : [`${name}.scss`, `${name}.css`];
  for (const n of names) for (const candidate of [dir + n, `${dir}_${n}`]) if (files.has(candidate)) return candidate;
  return null;
}

export function compileTheme(base: BaseStyle, colors: ColorOverrides, font: FontId | null = null): string {
  const files = baseFiles(base);
  const styles = customStyles(base, colors, font);
  files.set(`${THEME_DIR}styles/_custom_sass.scss`, styles.sass);
  files.set(`${THEME_DIR}styles/_custom_css.scss`, styles.css);
  const entry = `${THEME_DIR}styles/theme.scss`;
  const importer = {
    canonicalize(url: string) {
      const path = url.startsWith("~") ? url.slice(1) : url.startsWith(SCHEME) ? new URL(url).pathname.slice(1) : null;
      const found = path && resolve(files, path);
      return found ? new URL(SCHEME + found) : null;
    },
    load(url: URL) {
      const path = url.pathname.slice(1);
      return { contents: files.get(path)!, syntax: path.endsWith(".css") ? "css" as const : "scss" as const };
    },
  };
  return compileString(files.get(entry)!, {
    url: new URL(SCHEME + entry), importer, importers: [importer], style: "compressed", logger: Logger.silent,
  }).css;
}
