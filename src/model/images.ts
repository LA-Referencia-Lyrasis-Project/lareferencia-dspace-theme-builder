// Validación de imágenes por contenido, no por extensión.

export type ImageKind = "png" | "jpeg" | "webp" | "svg";
export type ImageSlot = "logo" | "favicon";

export interface CheckedImage { kind: ImageKind; width: number; height: number }
/** Imagen subida. Las medidas van a custom/theme-config.ts: el header calcula el tamaño del logo con ellas. */
export interface ThemeImage extends CheckedImage { data: Uint8Array }

export const IMAGE_RULES: Record<ImageSlot, { label: string; kinds: ImageKind[]; max: number; square?: boolean; min?: number; hint: string }> = {
  logo: { label: "logo", kinds: ["svg", "png"], max: 512 * 1024, hint: "SVG o PNG, máx. 512 KB." },
  favicon: { label: "favicon", kinds: ["png"], max: 512 * 1024, square: true, min: 48, hint: "PNG cuadrado, mín. 48×48 (ideal 512×512), máx. 512 KB. Si le falta poco para ser cuadrado, se recorta." },
};

export const EXT: Record<ImageKind, string> = { png: "png", jpeg: "jpg", webp: "webp", svg: "svg" };
export const MIME: Record<ImageKind, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };
// SVG servido como asset del sitio: si se abre directo, sus scripts correrían en el dominio de DSpace.
export const SVG_BAD = /<\s*script|<\s*foreignobject|<!entity|\son[a-z]+\s*=|javascript:|\bhref\s*=\s*["'](?!#|data:image\/)/i;

export function detectImage(b: Uint8Array): ImageKind | null {
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (new TextDecoder("latin1").decode(b.subarray(0, 2048)).toLowerCase().includes("<svg")) return "svg";
  return null;
}

/** Medidas de un SVG: viewBox si existe; si no, width y height en px. */
function svgSize(s: string): { width: number; height: number } {
  const tag = s.match(/<svg\b[^>]*>/i)?.[0] ?? "";
  const attr = (name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1].trim();
  const box = attr("viewBox")?.split(/[\s,]+/).map(Number);
  const px = (v?: string) => (v && /^[\d.]+(px)?$/.test(v) ? parseFloat(v) : 0);
  const [width, height] = box?.length === 4 ? [box[2], box[3]] : [px(attr("width")), px(attr("height"))];
  return width > 0 && height > 0 && Number.isFinite(width / height) ? { width, height } : { width: 0, height: 0 };
}

/** Recorte centrado para una imagen casi cuadrada (hasta 5 % de diferencia). null si ya es cuadrada o es rectangular. */
export function squareCrop(width: number, height: number): { x: number; y: number; size: number } | null {
  const size = Math.min(width, height), long = Math.max(width, height);
  if (size === long || (long - size) / long > 0.05) return null;
  return { x: Math.floor((width - size) / 2), y: Math.floor((height - size) / 2), size };
}

/** Tipo y medidas, sin mirar la forma. Lanza Error con un mensaje para el usuario. */
export function readImage(b: Uint8Array, slot: ImageSlot): CheckedImage {
  const rule = IMAGE_RULES[slot];
  if (b.length > rule.max) throw new Error(`Pesa ${Math.round(b.length / 1024)} KB; el máximo para ${rule.label} es ${rule.max / 1024} KB.`);
  const kind = detectImage(b);
  if (!kind || !rule.kinds.includes(kind)) throw new Error(`Formato ${kind ?? "desconocido"} no admitido para ${rule.label}. Admite: ${rule.kinds.join(", ")}.`);
  let width = 0, height = 0;
  if (kind === "png") {
    // Los navegadores muestran un PNG cortado sin avisar: se busca el bloque final (IEND).
    if (b.length < 24 || !new TextDecoder("latin1").decode(b.subarray(24)).includes("IEND")) throw new Error("El PNG está incompleto.");
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    width = v.getUint32(16);
    height = v.getUint32(20);
  }
  if (kind === "svg") {
    let s: string;
    try { s = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { throw new Error("El SVG no está en UTF-8."); }
    if (SVG_BAD.test(s)) throw new Error("El SVG tiene scripts, eventos o enlaces externos: no se admite.");
    ({ width, height } = svgSize(s));
  }
  if (!width || !height) throw new Error("No se pudieron leer las medidas de la imagen.");
  return { kind, width, height };
}

/** Todas las reglas: lo que pasa por aquí puede ir al theme. */
export function checkImage(b: Uint8Array, slot: ImageSlot): CheckedImage {
  const rule = IMAGE_RULES[slot];
  const { kind, width, height } = readImage(b, slot);
  if (rule.square && width !== height) throw new Error(`Debe ser cuadrada (es ${width}×${height}).`);
  if (rule.min && Math.min(width, height) < rule.min) throw new Error(`Mínimo ${rule.min}×${rule.min} px (es ${width}×${height}).`);
  return { kind, width, height };
}
