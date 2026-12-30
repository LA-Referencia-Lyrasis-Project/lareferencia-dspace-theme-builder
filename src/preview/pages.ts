import type { BaseStyle } from "../model/colors";

export type View = "desktop" | "mobile";
export const VIEW_WIDTH: Record<View, number> = { desktop: 1280, mobile: 390 };

export type PageName = "home" | "search" | "item" | "communities" | "login";
export const PAGES: { id: PageName; label: string }[] = [
  { id: "home", label: "Portada" },
  { id: "search", label: "Búsqueda" },
  { id: "item", label: "Ítem" },
  { id: "communities", label: "Comunidades" },
  { id: "login", label: "Ingreso" },
];

export interface Page { base: BaseStyle; view: View; html: string; css: string }

// Generadas por scripts/capture.mjs.
const captured = import.meta.glob<string>("./captured/*", { query: "?raw", import: "default" });

export async function loadPage(base: BaseStyle, name: PageName, view: View): Promise<Page> {
  const [html, css] = await Promise.all([captured[`./captured/${base}-${name}-${view}.html`](), captured[`./captured/${base}.css`]()]);
  return { base, view, html, css };
}
