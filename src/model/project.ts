import { COLORS, HEX, validColors, type BaseStyle, type ColorOverrides } from "./colors";
import { isFont, type FontId } from "./fonts";
import { EXT, checkImage, type ImageKind, type ImageSlot, type ThemeImage } from "./images";
import { isLogoHeight } from "./logoSize";
import { isLink, validTexts, type TextOverrides } from "./texts";

/** Todo lo que el usuario eligió. */
export interface Project {
  base: BaseStyle;
  colors: ColorOverrides;
  /** null: la del estilo base. */
  font: FontId | null;
  texts: TextOverrides;
  /** null: la del estilo base. */
  footerUrl: string | null;
  logo: ThemeImage | null;
  /** En píxeles. null: el del estilo base. */
  logoHeight: number | null;
  favicon: ThemeImage | null;
}

export const emptyProject = (): Project => ({ base: "lareferencia", colors: {}, font: null, texts: {}, footerUrl: null, logo: null, logoHeight: null, favicon: null });

/** Nombre de la carpeta del theme: está fijo en su instalador y en las rutas de sus recursos. */
export const THEME_FOLDER = "lareferencia-dspace-theme";
export const PROJECT_FILE = "theme-project.json";
export const PROJECT_FORMAT = "lareferencia-theme-project";
/** 2: agrega font, texts y footerUrl. 3: agrega logoHeight. Los proyectos anteriores se leen igual. */
export const PROJECT_VERSION = 3;
/** Ruta de la imagen dentro del theme. */
export const imagePath = (slot: ImageSlot, kind: ImageKind) => slot === "logo" ? `assets/images/logo.${EXT[kind]}` : `assets/images/favicons/favicon.${EXT[kind]}`;

export const isEmpty = (p: Project) => p.base === "lareferencia" && !Object.keys(p.colors).length && !p.font && !Object.keys(p.texts).length && p.footerUrl === null && !p.logo && p.logoHeight === null && !p.favicon;

/** Sin lo que quedó a medio escribir. */
export const validProject = (p: Project): Project => ({ ...p, colors: validColors(p.colors), texts: validTexts(p.texts), footerUrl: isLink(p.footerUrl) ? p.footerUrl : null });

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
    font: isFont(r.font) ? r.font : null,
    texts: validTexts(r.texts),
    footerUrl: isLink(r.footerUrl) ? r.footerUrl : null,
    logo: image("logo"),
    logoHeight: isLogoHeight(r.logoHeight) ? r.logoHeight : null,
    favicon: image("favicon"),
  };
}
