import { COLORS, HEX, type BaseStyle, type ColorOverrides } from "./colors";
import { EXT, checkImage, type ImageKind, type ImageSlot, type ThemeImage } from "./images";

/** Todo lo que el usuario eligió. */
export interface Project {
  base: BaseStyle;
  colors: ColorOverrides;
  logo: ThemeImage | null;
  favicon: ThemeImage | null;
}

export const emptyProject = (): Project => ({ base: "lareferencia", colors: {}, logo: null, favicon: null });

/** Nombre de la carpeta del theme: está fijo en su instalador y en las rutas de sus recursos. */
export const THEME_FOLDER = "lareferencia-dspace-theme";
export const PROJECT_FILE = "theme-project.json";
export const PROJECT_FORMAT = "lareferencia-theme-project";
export const PROJECT_VERSION = 1;
/** Ruta de la imagen dentro del theme. */
export const imagePath = (slot: ImageSlot, kind: ImageKind) => slot === "logo" ? `assets/images/logo.${EXT[kind]}` : `assets/images/favicons/favicon.${EXT[kind]}`;

export const isEmpty = (p: Project) => p.base === "lareferencia" && !Object.keys(p.colors).length && !p.logo && !p.favicon;

/** Reconstruye un proyecto leído de afuera (navegador o ZIP): conserva solo lo que pasa la validación. */
export function parseProject(raw: unknown): Project {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const colors = (r.colors && typeof r.colors === "object" ? r.colors : {}) as Record<string, unknown>;
  const image = (slot: ImageSlot): ThemeImage | null => {
    const data = (r[slot] as { data?: unknown } | null | undefined)?.data;
    if (!(data instanceof Uint8Array)) return null;
    try { return { ...checkImage(data, slot), data }; } catch { return null; }
  };
  return {
    base: r.base === "dspace" ? "dspace" : "lareferencia",
    colors: Object.fromEntries(COLORS.flatMap(({ name }) => {
      const v = Object.hasOwn(colors, name) ? colors[name] : undefined;
      return typeof v === "string" && HEX.test(v) ? [[name, v]] : [];
    })),
    logo: image("logo"),
    favicon: image("favicon"),
  };
}
