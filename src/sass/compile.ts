import { Logger, compileString } from "sass";
import { customCss, customSass, type BaseStyle, type ColorOverrides } from "../model/colors";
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

export function compileTheme(base: BaseStyle, colors: ColorOverrides): string {
  const files = baseFiles(base);
  files.set(`${THEME_DIR}styles/_custom_sass.scss`, customSass(colors));
  files.set(`${THEME_DIR}styles/_custom_css.scss`, customCss(colors));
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
