export type BaseStyle = "lareferencia" | "dspace";

export const HEX = /^#[0-9a-fA-F]{6}$/;

export const COLORS = [
  { name: "primary", label: "Principal", defaults: { lareferencia: "#3a5182", dspace: "#43515f" } },
  { name: "secondary", label: "Secundario", defaults: { lareferencia: "#04799c", dspace: "#495057" } },
  { name: "highlight", label: "Acento", defaults: { lareferencia: "#04bab8", dspace: "#92c642" } },
  { name: "link-color", label: "Enlaces", defaults: { lareferencia: "#205081", dspace: "#1e6f90" } },
  { name: "footer-background-color", label: "Pie de página", defaults: { lareferencia: "#43515f", dspace: "#43515f" } },
] as const;

export type ColorName = (typeof COLORS)[number]["name"];
/** Solo los colores que el usuario cambió: el resto lo define el estilo base. */
export type ColorOverrides = Partial<Record<ColorName, string>>;

/** Contenido de styles/_custom_sass.scss. Falla ante cualquier valor que no sea #rrggbb: nada sin validar llega al SCSS. */
export function customSass(colors: ColorOverrides): string {
  return COLORS.flatMap(({ name }) => {
    const value = colors[name];
    if (value === undefined) return [];
    if (!HEX.test(value)) throw new Error(`Color inválido para ${name}: ${value}`);
    return [`$${name}: ${value};\n`];
  }).join("");
}
