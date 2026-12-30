import { effectiveColor, type BaseStyle, type ColorName, type ColorOverrides } from "./colors";

/** Mínimo de WCAG 2.2 AA para texto normal. */
export const MIN_CONTRAST = 4.5;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

interface Pair { name: ColorName; against: string; other: ColorName | `#${string}`; bases?: BaseStyle[] }
// Combinaciones de texto y fondo que usa el theme. En DSpace el banner es una foto: su contraste no se puede calcular.
const PAIRS: Pair[] = [
  { name: "primary", against: "el texto blanco de los botones", other: "#ffffff" },
  { name: "secondary", against: "el texto blanco de los contadores", other: "#ffffff" },
  { name: "link-color", against: "el fondo blanco de la página", other: "#ffffff" },
  { name: "footer-background-color", against: "el texto blanco del pie", other: "#ffffff" },
  { name: "lareferencia-home-news-color", against: "el fondo del banner (color principal)", other: "primary", bases: ["lareferencia"] },
  { name: "info", against: "el texto blanco de la etiqueta", other: "#ffffff" },
  { name: "success", against: "el texto blanco de la etiqueta", other: "#ffffff" },
  { name: "ds-breadcrumb-link-color", against: "el fondo gris de la ruta", other: "#e9ecef" },
];

export interface ContrastWarning { ratio: number; against: string }

/** Avisos de los colores que se ven distintos del estilo base: los propios del estilo no se cuestionan. */
export function contrastWarnings(base: BaseStyle, colors: ColorOverrides): Partial<Record<ColorName, ContrastWarning>> {
  const out: Partial<Record<ColorName, ContrastWarning>> = {};
  for (const { name, against, other, bases } of PAIRS) {
    if (bases && !bases.includes(base)) continue;
    const at = (c: ColorOverrides) => [effectiveColor(name, base, c), other.startsWith("#") ? other : effectiveColor(other as ColorName, base, c)] as const;
    const now = at(colors);
    if (now.join() === at({}).join()) continue;
    const ratio = contrast(...now);
    if (ratio < MIN_CONTRAST) out[name] = { ratio, against };
  }
  return out;
}
