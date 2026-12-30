import { COLORS, HEX, type BaseStyle, type ColorOverrides } from "./colors";
import { checkImage, type ImageSlot, type ThemeImage } from "./images";

/** Todo lo que el usuario eligió. */
export interface Project {
  base: BaseStyle;
  colors: ColorOverrides;
  logo: ThemeImage | null;
  favicon: ThemeImage | null;
}

export const emptyProject = (): Project => ({ base: "lareferencia", colors: {}, logo: null, favicon: null });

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
