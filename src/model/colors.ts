export type BaseStyle = "lareferencia" | "dspace";

export const HEX = /^#[0-9a-fA-F]{6}$/;

interface ColorDef {
  name: string;
  label: string;
  /** Dónde se usa, con palabras del sitio y no de Bootstrap. */
  hint: string;
  /** Valor del estilo base, o el nombre del color del que lo toma si el usuario no lo cambia. */
  defaults: Record<BaseStyle, string>;
  /** sass: variable de _custom_sass.scss. css: variable de _custom_css.scss. */
  target: "sass" | "css";
  advanced?: boolean;
}

export const COLORS = [
  { name: "primary", label: "Principal", hint: "Botones, paginación y, en el estilo LA Referencia, el fondo del banner.", defaults: { lareferencia: "#3a5182", dspace: "#43515f" }, target: "sass" },
  { name: "secondary", label: "Secundario", hint: "Botones secundarios y contadores.", defaults: { lareferencia: "#04799c", dspace: "#495057" }, target: "sass" },
  { name: "highlight", label: "Acento", hint: "Línea debajo del encabezado.", defaults: { lareferencia: "#04bab8", dspace: "#92c642" }, target: "sass" },
  { name: "link-color", label: "Enlaces", hint: "Enlaces, menú e íconos del encabezado.", defaults: { lareferencia: "#205081", dspace: "#1e6f90" }, target: "sass" },
  { name: "footer-background-color", label: "Pie de página", hint: "Fondo del pie de página.", defaults: { lareferencia: "#43515f", dspace: "primary" }, target: "sass" },
  { name: "lareferencia-home-news-color", label: "Texto del banner", hint: "Título y subtítulo de la portada.", defaults: { lareferencia: "#eaf5f3", dspace: "#ffffff" }, target: "css", advanced: true },
  { name: "info", label: "Etiquetas de tipo", hint: "Etiqueta con el tipo de cada ítem.", defaults: { lareferencia: "#1e6f90", dspace: "#1e6f90" }, target: "sass", advanced: true },
  { name: "success", label: "Éxito", hint: "Mensajes de éxito y etiqueta de acceso abierto. No aparece en la vista previa.", defaults: { lareferencia: "#148c72", dspace: "#92c642" }, target: "sass", advanced: true },
  { name: "ds-breadcrumb-link-color", label: "Ruta de navegación", hint: "Enlaces de la ruta en las páginas internas, por ejemplo en Búsqueda.", defaults: { lareferencia: "link-color", dspace: "#154e66" }, target: "sass", advanced: true },
] as const satisfies readonly ColorDef[];

export type ColorName = (typeof COLORS)[number]["name"];
/** Solo los colores que el usuario cambió: el resto lo define el estilo base. */
export type ColorOverrides = Partial<Record<ColorName, string>>;

/** Sin los códigos a medio escribir. */
export function validColors(colors: ColorOverrides): ColorOverrides {
  return Object.fromEntries(Object.entries(colors).filter(([, v]) => HEX.test(v)));
}

/** Color que se verá: el elegido o el del estilo base. */
export function effectiveColor(name: ColorName, base: BaseStyle, colors: ColorOverrides): string {
  const chosen = validColors(colors)[name];
  if (chosen) return chosen;
  const inherited: string = COLORS.find((c) => c.name === name)!.defaults[base];
  return inherited.startsWith("#") ? inherited : effectiveColor(inherited as ColorName, base, colors);
}

/** Falla ante cualquier valor que no sea #rrggbb: nada sin validar llega al SCSS. */
function declarations(target: ColorDef["target"], colors: ColorOverrides, line: (name: string, value: string) => string): string {
  return COLORS.flatMap(({ name, target: t }) => {
    const value = colors[name];
    if (t !== target || value === undefined) return [];
    if (!HEX.test(value)) throw new Error(`Color inválido para ${name}: ${value}`);
    return [line(name, value)];
  }).join("");
}

/** Contenido de styles/_custom_sass.scss. */
export const customSass = (colors: ColorOverrides) => declarations("sass", colors, (n, v) => `$${n}: ${v};\n`);

/** Contenido de styles/_custom_css.scss. */
export function customCss(colors: ColorOverrides): string {
  const body = declarations("css", colors, (n, v) => `  --${n}: ${v};\n`);
  return body && `:root {\n${body}}\n`;
}
