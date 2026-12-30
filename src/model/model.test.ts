import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { customCss, customSass, effectiveColor, validColors } from "./colors";
import { contrast, contrastWarnings } from "./contrast";
import { checkImage, detectImage, squareCrop } from "./images";
import { LANGS, TEXTS, baseTexts, isLink, missingLangs, withText } from "./texts";
import { emptyProject, isEmpty, parseProject } from "./project";
import { crc32, makeZip } from "./zip";

const text = (s: string) => new TextEncoder().encode(s);

/** PNG RGBA de un color. */
function png(w: number, h: number): Uint8Array {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 4 + 1) * h);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

describe("ZIP", () => {
  it("CRC-32 de referencia", () => expect(crc32(text("123456789")).toString(16)).toBe("cbf43926"));
  it("escribe las entradas y el índice", () => {
    const z = makeZip([{ name: "a.txt", data: text("hola") }, { name: "b/ñ.txt", data: text("x") }]);
    const v = new DataView(z.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint32(z.length - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(z.length - 12, true)).toBe(2);
  });
});

describe("imágenes", () => {
  it("detecta formatos por contenido", () => {
    expect(detectImage(png(2, 2))).toBe("png");
    expect(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(detectImage(text("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(detectImage(text('<?xml version="1.0"?><svg/>'))).toBe("svg");
  });
  it("aplica las reglas de cada lugar", () => {
    expect(checkImage(png(64, 64), "favicon")).toEqual({ kind: "png", width: 64, height: 64 });
    expect(() => checkImage(png(64, 32), "favicon")).toThrow(/cuadrada/);
    expect(() => checkImage(png(64, 64).slice(0, 60), "favicon")).toThrow(/incompleto/);
    expect(() => checkImage(png(32, 32), "favicon")).toThrow(/48/);
    expect(() => checkImage(text("<svg/>"), "favicon")).toThrow(/no admitido/);
    expect(() => checkImage(new Uint8Array(600 * 1024).fill(1), "logo")).toThrow(/máximo/);
  });
  it("rechaza SVG con scripts o enlaces externos", () => {
    expect(() => checkImage(text('<svg onload="x()"/>'), "logo")).toThrow(/scripts/);
    expect(() => checkImage(text('<svg><image href="https://x/y.png"/></svg>'), "logo")).toThrow(/enlaces/);
    expect(checkImage(text('<svg viewBox="0 0 1 1"><use href="#a"/></svg>'), "logo").kind).toBe("svg");
  });
  it("lee las medidas de un SVG", () => {
    expect(checkImage(text('<svg width="10" height="10" viewBox="0 0 231.9 167.5"/>'), "logo")).toMatchObject({ width: 231.9, height: 167.5 });
    expect(checkImage(text('<svg width="300px" height="80"/>'), "logo")).toMatchObject({ width: 300, height: 80 });
    expect(() => checkImage(text('<svg width="100%" height="100%"/>'), "logo")).toThrow(/medidas/);
  });
});

describe("colores", () => {
  it("escribe solo los cambiados y rechaza lo que no sea #rrggbb", () => {
    expect(customSass({})).toBe("");
    expect(customSass({ primary: "#7a1f3d", "link-color": "#8b0000" })).toBe("$primary: #7a1f3d;\n$link-color: #8b0000;\n");
    for (const bad of ["red", "#fff", "#12345g", "#000000; @import 'x'", ""]) expect(() => customSass({ primary: bad })).toThrow(/inválido/);
  });
  it("separa variables SASS y CSS", () => {
    expect(customCss({ primary: "#7a1f3d" })).toBe("");
    expect(customCss({ "lareferencia-home-news-color": "#ffee00" })).toBe(":root {\n  --lareferencia-home-news-color: #ffee00;\n}\n");
    expect(customSass({ "lareferencia-home-news-color": "#ffee00" })).toBe("");
    expect(() => customCss({ "lareferencia-home-news-color": "red;}" })).toThrow(/inválido/);
  });
  it("hereda como el theme e ignora códigos incompletos", () => {
    expect(effectiveColor("footer-background-color", "dspace", { primary: "#112233" })).toBe("#112233");
    expect(effectiveColor("footer-background-color", "lareferencia", { primary: "#112233" })).toBe("#43515f");
    expect(effectiveColor("ds-breadcrumb-link-color", "lareferencia", { "link-color": "#445566" })).toBe("#445566");
    expect(effectiveColor("primary", "dspace", { primary: "#11" })).toBe("#43515f");
    expect(validColors({ primary: "#11", secondary: "#112233" })).toEqual({ secondary: "#112233" });
  });
});

describe("contraste", () => {
  it("valores de referencia de WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });
  it("avisa solo por lo que cambió, también si es heredado", () => {
    expect(contrastWarnings("lareferencia", {})).toEqual({});
    expect(contrastWarnings("dspace", {})).toEqual({});
    expect(Object.keys(contrastWarnings("dspace", { primary: "#ffee00" }))).toEqual(["primary", "footer-background-color"]);
    expect(Object.keys(contrastWarnings("lareferencia", { primary: "#ffee00" }))).toEqual(["primary", "lareferencia-home-news-color"]);
    expect(contrastWarnings("lareferencia", { primary: "#7a1f3d" })).toEqual({});
  });
});

describe("proyecto leído de afuera", () => {
  it("recupera lo válido", () => {
    const data = png(64, 64);
    const p = { ...emptyProject(), base: "dspace", colors: { primary: "#7a1f3d" }, logo: null, favicon: { kind: "png", width: 64, height: 64, data } };
    expect(parseProject(p)).toEqual(p);
    expect(isEmpty(parseProject(p))).toBe(false);
  });
  it("descarta lo demás", () => {
    expect(parseProject(null)).toEqual(emptyProject());
    expect(parseProject("x")).toEqual(emptyProject());
    expect(parseProject({
      base: "otro", colors: { primary: "red; }", secondary: 3, inventado: "#112233", info: "#112233" },
      logo: { kind: "png", width: 1, height: 1, data: text('<svg viewBox="0 0 1 1" onload="x()"/>') }, favicon: { data: "x" }, extra: 1,
    })).toEqual({ ...emptyProject(), colors: { info: "#112233" } });
  });
  it("las medidas salen de la imagen, no de lo declarado", () => {
    expect(parseProject({ logo: { kind: "svg", width: 9, height: 9, data: png(30, 10) } }).logo).toMatchObject({ kind: "png", width: 30, height: 10 });
  });
});

it("recorta solo lo casi cuadrado", () => {
  expect(squareCrop(244, 245)).toEqual({ x: 0, y: 0, size: 244 });
  expect(squareCrop(512, 500)).toEqual({ x: 6, y: 0, size: 500 });
  expect(squareCrop(100, 100)).toBeNull();
  expect(squareCrop(100, 94)).toBeNull();
});

describe("textos", () => {
  it("los catálogos del theme tienen todas las claves", () => {
    for (const { id } of LANGS) for (const { key } of TEXTS) for (const base of ["lareferencia", "dspace"] as const) expect(baseTexts(base, id)[key], `${base} ${id} ${key}`).toBeTruthy();
  });
  it("cambia, avisa los idiomas que faltan y vuelve al original", () => {
    const key = "lareferencia.home-news.title";
    const t = withText({}, "es", key, "Hola");
    expect(missingLangs(key, t)).toEqual(["en", "pt-BR", "pt-PT"]);
    expect(missingLangs(key, {})).toEqual([]);
    expect(missingLangs(key, withText({}, "es", key, "  "))).toEqual([]);
    expect(withText(t, "es", key, undefined)).toEqual({});
  });
  it("valida enlaces", () => {
    for (const v of ["https://x.org", "http://x.org/a?b=1#c", "/", "/info/about", "https://ñandú.org/ó"]) expect(isLink(v), v).toBe(true);
    for (const v of ["", "x.org", "//x.org", "/\\x.org", "javascript:alert(1)", "https://", "https:///x", "https://x.org/a b", "https://x.org/'", "https://x.org/\n", null]) expect(isLink(v), String(v)).toBe(false);
  });
});
