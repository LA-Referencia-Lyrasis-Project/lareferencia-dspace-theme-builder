import type { BaseStyle } from "./colors";

export const LANGS = [
  { id: "es", label: "Español" },
  { id: "en", label: "Inglés" },
  { id: "pt-BR", label: "Portugués (Brasil)" },
  { id: "pt-PT", label: "Portugués (Portugal)" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];

export const TEXTS = [
  { key: "lareferencia.home-news.title", label: "Título del banner", bases: ["lareferencia", "dspace"] },
  { key: "lareferencia.home-news.subtitle", label: "Subtítulo del banner", bases: ["lareferencia", "dspace"] },
  { key: "lareferencia.header.logo-alt", label: "Texto alternativo del logo", bases: ["lareferencia", "dspace"] },
  // El pie del estilo DSpace no tiene enlace propio.
  { key: "lareferencia.footer.link-text", label: "Texto del enlace del pie", bases: ["lareferencia"] },
] as const satisfies readonly { key: string; label: string; bases: readonly BaseStyle[] }[];
export type TextKey = (typeof TEXTS)[number]["key"];

/** Solo los textos que el usuario cambió. */
export type TextOverrides = Partial<Record<Lang, Partial<Record<TextKey, string>>>>;

export const MAX_TEXT = 300;
export const isText = (v: unknown): v is string =>
  typeof v === "string" && v.trim() !== "" && v.length <= MAX_TEXT && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(v);

const catalogs = import.meta.glob<string>(
  ["/vendor/lareferencia-dspace-theme/assets/i18n/*.json5", "/vendor/lareferencia-dspace-theme/variants/dspace/assets/i18n/*.json5"],
  { query: "?raw", import: "default", eager: true },
);

/** Catálogo del estilo base. Son .json5, pero el theme los escribe como JSON (lo comprueba un test). */
export function baseTexts(base: BaseStyle, lang: Lang): Record<string, string> {
  return JSON.parse(catalogs[`/vendor/lareferencia-dspace-theme/${base === "dspace" ? "variants/dspace/" : ""}assets/i18n/${lang}.json5`]);
}

/** Conserva solo idiomas y claves conocidos, con textos válidos y sin espacios en los bordes. */
export function validTexts(raw: unknown): TextOverrides {
  const own = (o: unknown, k: string) => (o && typeof o === "object" && Object.hasOwn(o, k) ? (o as Record<string, unknown>)[k] : undefined);
  const out: TextOverrides = {};
  for (const { id } of LANGS) {
    const entries = TEXTS.flatMap(({ key }) => {
      const v = own(own(raw, id), key);
      return isText(v) ? [[key, v.trim()]] : [];
    });
    if (entries.length) out[id] = Object.fromEntries(entries);
  }
  return out;
}

export const effectiveText = (base: BaseStyle, lang: Lang, key: TextKey, texts: TextOverrides) =>
  validTexts(texts)[lang]?.[key] ?? baseTexts(base, lang)[key];

/** Idiomas que siguen con el texto original cuando ese texto ya se cambió en otro. */
export function missingLangs(key: TextKey, texts: TextOverrides): Lang[] {
  const valid = validTexts(texts);
  const missing = LANGS.map((l) => l.id).filter((l) => valid[l]?.[key] === undefined);
  return missing.length === LANGS.length ? [] : missing;
}

/** undefined quita el cambio y vuelve al original. */
export function withText(texts: TextOverrides, lang: Lang, key: TextKey, value: string | undefined): TextOverrides {
  const { [lang]: current = {}, ...others } = texts;
  const { [key]: _, ...rest } = current;
  const next = value === undefined ? rest : { ...rest, [key]: value };
  return Object.keys(next).length ? { ...others, [lang]: next } : others;
}

export const FOOTER_URL = "https://www.lareferencia.info/";
/** Ruta del sitio o dirección http(s). Sin comillas, espacios ni barras invertidas: se escribe en custom/theme-config.ts. */
export const isLink = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 500 && /^(https?:\/\/[^/]|\/(?!\/))[^\s'"`\\<>]*$/i.test(v) && URL.canParse(v, "https://ejemplo.org");
