import type { BaseStyle } from "./colors";

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Las incluidas se sirven desde el propio sitio; las demás ya están en casi todos los equipos. */
export const FONTS = [
  { id: "nunito", label: "Nunito", stack: `"Nunito", ${SANS}`, bundled: true },
  { id: "open-sans", label: "Open Sans", stack: `"Open Sans Variable", ${SANS}`, bundled: true },
  { id: "source-sans-3", label: "Source Sans 3", stack: `"Source Sans 3 Variable", ${SANS}`, bundled: true },
  { id: "noto-serif", label: "Noto Serif", stack: '"Noto Serif Variable", Georgia, "Times New Roman", serif', bundled: true },
  { id: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif", bundled: false },
  { id: "verdana", label: "Verdana", stack: "Verdana, Geneva, sans-serif", bundled: false },
  { id: "georgia", label: "Georgia", stack: 'Georgia, "Times New Roman", serif', bundled: false },
] as const;

export type FontId = (typeof FONTS)[number]["id"];
export const isFont = (v: unknown): v is FontId => FONTS.some((f) => f.id === v);

export const ORIGINAL_FONT: Record<BaseStyle, string> = { lareferencia: "la del sistema de cada visitante", dspace: "Nunito" };

/** null: la original. Nunito ya es la original del estilo DSpace y no hay que agregarla otra vez. */
export const effectiveFont = (base: BaseStyle, font: FontId | null) => (base === "dspace" && font === "nunito" ? null : font);
