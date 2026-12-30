import type { BaseStyle } from "./colors";
import type { ThemeImage } from "./images";

/** Alto del logo en píxeles. El ancho sale de sus proporciones. */
export const LOGO_MIN = 16;
export const LOGO_MAX = 120;
/** 22rem: ancho máximo del logo en el header del theme. */
const MAX_WIDTH = 352;
/** Medidas de los logos de los estilos base, las mismas de su custom/theme-config.ts. */
export const BASE_LOGO: Record<BaseStyle, { width: number; height: number }> = {
  lareferencia: { width: 434, height: 91 },
  dspace: { width: 232, height: 167 },
};

export const isLogoHeight = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= LOGO_MIN && (v as number) <= LOGO_MAX;

interface Choice { base: BaseStyle; logo: ThemeImage | null; logoHeight: number | null }

const ratio = ({ base, logo }: Choice) => { const { width, height } = logo ?? BASE_LOGO[base]; return width / height; };

/** A partir de este alto el logo ya no crece, porque llegó al ancho máximo. */
export const maxLogoHeight = (c: Choice) => Math.min(LOGO_MAX, Math.max(LOGO_MIN + 8, Math.floor(MAX_WIDTH / ratio(c))));

/** Alto elegido, ajustado al logo actual. null: el del estilo base. */
export const chosenLogoHeight = (c: Choice) => (isLogoHeight(c.logoHeight) ? Math.min(c.logoHeight, maxLogoHeight(c)) : null);

/** Alto que tiene en escritorio si no se elige otro. */
export const defaultLogoHeight = (c: Choice) => (c.base === "dspace" ? 40 : Math.round(Math.min(48, 176 / ratio(c))));

export const LOGO_HEIGHT_VARIABLE = "--lareferencia-logo-height";
/** Lo que se agrega a styles/_custom_css.scss. */
export function logoHeightCss(c: Choice): string {
  const height = chosenLogoHeight(c);
  return height === null ? "" : `:root {\n  ${LOGO_HEIGHT_VARIABLE}: ${height}px;\n}\n`;
}
