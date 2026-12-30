import { readFileSync, readdirSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { themeEntries } from "./exportTheme";
import { readThemeZip } from "./importTheme";
import { FONTS } from "./fonts";
import { BASE_LOGO } from "./logoSize";
import { FOOTER_URL } from "./texts";
import { emptyProject, type Project } from "./project";
import { openZip } from "./unzip";
import { crc32, makeZip, type ZipEntry } from "./zip";

const text = (s: string) => new TextEncoder().encode(s);
const read = async (url: string) => new Uint8Array(readFileSync(`.${url}`));
const T = "lareferencia-dspace-theme/";
const names = (e: ZipEntry[]) => e.map((x) => x.name);
const get = (e: ZipEntry[], name: string) => new TextDecoder().decode(e.find((x) => x.name === name)!.data);
const favicon = { kind: "png" as const, width: 102, height: 102, data: new Uint8Array(0) };
const svg = text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200.5 50"/>');
const logo = { kind: "svg" as const, width: 200.5, height: 50, data: svg };
const vendored = (dir: string) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.slice(dir.length + 1));
const VENDOR = "vendor/lareferencia-dspace-theme";

describe("exportar", () => {
  it.each(["lareferencia", "dspace"] as const)("sin cambios, %s es igual al repo del theme", async (base) => {
    const entries = await themeEntries({ ...emptyProject(), base }, read);
    const root = vendored(VENDOR).filter((f) => !f.startsWith("variants/") && !f.startsWith("README"));
    const variant = base === "dspace" ? vendored(`${VENDOR}/variants/dspace`) : [];
    expect(names(entries).filter((n) => n.startsWith(T)).sort()).toEqual([...new Set([...root, ...variant])].map((f) => T + f).sort());
    for (const { name, data } of entries) if (name.startsWith(T)) {
      const f = name.slice(T.length);
      const from = variant.includes(f) ? `${VENDOR}/variants/dspace/${f}` : `${VENDOR}/${f}`;
      expect(Buffer.compare(Buffer.from(data), readFileSync(from)), f).toBe(0);
    }
    expect(entries.filter((e) => e.executable).map((e) => e.name)).toEqual([`${T}install.sh`]);
  });
  it("aplica colores e imágenes solo en los archivos editables", async () => {
    const plain = await themeEntries(emptyProject(), read);
    const entries = await themeEntries({ ...emptyProject(), colors: { primary: "#7a1f3d", secondary: "#12", "lareferencia-home-news-color": "#ffee00" }, logo, favicon }, read);
    expect(get(entries, `${T}styles/_custom_sass.scss`)).toMatch(/\n\$primary: #7a1f3d;\n$/);
    expect(get(entries, `${T}styles/_custom_css.scss`)).toMatch(/\n:root \{\n {2}--lareferencia-home-news-color: #ffee00;\n\}\n$/);
    expect(get(entries, `${T}custom/theme-config.ts`)).toContain("src: 'assets/lareferencia-dspace-theme/images/logo.svg',\n    width: 200.5,\n    height: 50,");
    expect(names(entries).filter((n) => /logo\.|favicon\./.test(n))).toEqual([`${T}assets/images/favicons/favicon.png`, `${T}assets/images/logo.svg`]);
    const changed = plain.filter((p) => { const e = entries.find((x) => x.name === p.name); return e && Buffer.compare(e.data, p.data); }).map((p) => p.name);
    expect(changed).toEqual(["theme-project.json", `${T}custom/theme-config.ts`, `${T}styles/_custom_css.scss`, `${T}styles/_custom_sass.scss`]);
  });
});

describe("textos, enlace y tipografía", () => {
  it("escribe solo los idiomas cambiados y conserva las demás claves", async () => {
    const entries = await themeEntries({ ...emptyProject(), base: "dspace", texts: { en: { "lareferencia.home-news.title": 'A "B" \\' } } }, read);
    const en = JSON.parse(get(entries, `${T}assets/i18n/en.json5`));
    expect(en).toEqual({ ...JSON.parse(readFileSync(`${VENDOR}/variants/dspace/assets/i18n/en.json5`, "utf8")), "lareferencia.home-news.title": 'A "B" \\' });
    expect(get(entries, `${T}assets/i18n/es.json5`)).toBe(readFileSync(`${VENDOR}/variants/dspace/assets/i18n/es.json5`, "utf8"));
  });
  it("alto del logo", async () => {
    for (const base of ["lareferencia", "dspace"] as const) {
      const { width, height } = BASE_LOGO[base];
      expect(readFileSync(`${VENDOR}/${base === "dspace" ? "variants/dspace/" : ""}custom/theme-config.ts`, "utf8")).toContain(`width: ${width},\n    height: ${height},`);
    }
    const css = async (p: Partial<Project>) => get(await themeEntries({ ...emptyProject(), ...p }, read), `${T}styles/_custom_css.scss`);
    expect(await css({ logoHeight: 60 })).toMatch(/\n:root \{\n {2}--lareferencia-logo-height: 60px;\n\}\n$/);
    // Un logo de 4:1 llega al ancho máximo a los 88 px.
    expect(await css({ logoHeight: 120, logo: { ...logo, width: 200 } })).toContain("height: 88px");
    expect(await css({ logoHeight: 1e9 })).toBe(await css({}));
    const z = await readThemeZip(makeZip([{ name: "theme-project.json", data: text('{"format":"lareferencia-theme-project","version":3,"base":"dspace","logoHeight":"60px;"}') }]));
    expect(z).toEqual({ project: { ...emptyProject(), base: "dspace" }, skipped: ["tamaño del logo"] });
  });
  it("enlace del pie", async () => {
    expect(readFileSync(`${VENDOR}/custom/theme-config.ts`, "utf8")).toContain(`url: '${FOOTER_URL}'`);
    const config = async (footerUrl: string) => get(await themeEntries({ ...emptyProject(), footerUrl }, read), `${T}custom/theme-config.ts`);
    expect(await config("https://x.org/a?b=$&c")).toContain("url: 'https://x.org/a?b=$&c'");
    expect(await config("x'")).toContain(FOOTER_URL);
  });
  it.each(FONTS.map((f) => f.id))("fuente %s", async (font) => {
    const entries = await themeEntries({ ...emptyProject(), font }, read);
    const files = names(entries).filter((n) => n.includes("/fonts/"));
    const css = get(entries, `${T}styles/_custom_css.scss`);
    const used = [...css.matchAll(/\.\.\/(assets\/fonts\/[\w.-]+)/g)].map((m) => T + m[1]);
    const bundled = FONTS.find((f) => f.id === font)!.bundled;
    expect(used.length > 4).toBe(bundled);
    expect(files.filter((f) => f.endsWith(".woff2")).sort()).toEqual([...new Set(used)].sort());
    expect(files.filter((f) => f.endsWith(".txt"))).toHaveLength(bundled ? 1 : 0);
    for (const f of files.filter((x) => x.endsWith(".woff2"))) expect(new TextDecoder().decode(entries.find((e) => e.name === f)!.data.subarray(0, 4))).toBe("wOF2");
    expect(get(entries, `${T}styles/_custom_sass.scss`)).toContain("\n$font-family-sans-serif: ");
  });
  it("Nunito no se repite en el estilo DSpace", async () => {
    const plain = await themeEntries({ ...emptyProject(), base: "dspace" }, read), same = await themeEntries({ ...emptyProject(), base: "dspace", font: "nunito" }, read);
    expect(names(same)).toEqual(names(plain));
    expect(get(same, `${T}styles/_custom_css.scss`)).toBe(get(plain, `${T}styles/_custom_css.scss`));
  });
});

/** ZIP de una sola entrada comprimida, con el tamaño declarado que se pida. */
function deflated(name: string, data: Uint8Array, size = data.length): Uint8Array {
  const z = makeZip([{ name, data: new Uint8Array(deflateRawSync(data)) }]);
  const v = new DataView(z.buffer), cd = v.getUint32(z.length - 6, true);
  v.setUint16(cd + 10, 8, true); v.setUint32(cd + 16, crc32(data), true); v.setUint32(cd + 24, size, true);
  return z;
}

describe("abrir", () => {
  const json = (o: object) => ({ name: "theme-project.json", data: text(JSON.stringify({ format: "lareferencia-theme-project", version: 1, base: "dspace", colors: {}, logo: null, favicon: null, ...o })) });

  it("recupera lo exportado", async () => {
    const p: Project = {
      base: "lareferencia", colors: { primary: "#7a1f3d" }, font: "noto-serif", footerUrl: "/info", logo, logoHeight: 60, favicon: null,
      texts: { es: { "lareferencia.home-news.title": 'Repositorio "Ñandú" {{x}} </p>' }, "pt-BR": { "lareferencia.footer.link-text": "Início" } },
    };
    expect(await readThemeZip(makeZip(await themeEntries(p, read)))).toEqual({ project: p, skipped: [] });
  });
  it("acepta una carpeta vuelta a comprimir", async () => {
    const z = await readThemeZip(deflated("mi-theme/theme-project.json", json({ colors: { primary: "#112233" } }).data));
    expect(z.project.colors).toEqual({ primary: "#112233" });
  });
  it("informa lo que descarta e ignora los demás archivos", async () => {
    const z = await readThemeZip(makeZip([
      json({ colors: { primary: "red;", nuevo: "#112233", info: "#112233" }, logo: "svg", favicon: "../../x" }),
      { name: `${T}assets/images/logo.svg`, data: text('<svg viewBox="0 0 1 1"><script/></svg>') },
      { name: `${T}install.sh`, data: text("malo") }, { name: "../../etc/x", data: text("malo") },
    ]));
    expect(z).toEqual({ project: { ...emptyProject(), base: "dspace", colors: { info: "#112233" } }, skipped: ["logo", "favicon", "color Principal", "color nuevo"] });
  });
  it("lee la versión 1 e informa textos, fuente y enlace inválidos", async () => {
    expect(await readThemeZip(makeZip([json({ colors: { primary: "#112233" } })]))).toEqual({ project: { ...emptyProject(), base: "dspace", colors: { primary: "#112233" } }, skipped: [] });
    const z = await readThemeZip(makeZip([json({
      version: 2, font: "comic", footerUrl: "javascript:x", texts: { es: { "lareferencia.home-news.title": " ", otra: "x", "lareferencia.home-news.subtitle": "Bien" }, fr: { a: "b" } },
    })]));
    expect(z.project).toEqual({ ...emptyProject(), base: "dspace", texts: { es: { "lareferencia.home-news.subtitle": "Bien" } } });
    expect(z.skipped).toEqual(["Título del banner (Español)", "otra (Español)", "a (fr)", "tipografía", "dirección del enlace del pie"]);
  });
  it("rechaza lo que no es un proyecto", async () => {
    const fails = (z: Uint8Array, m: RegExp) => expect(readThemeZip(z)).rejects.toThrow(m);
    await fails(text("hola"), /dañado/);
    await fails(new Uint8Array(0), /dañado/);
    await fails(makeZip([{ name: "a", data: text("x") }]), /falta/);
    await fails(makeZip([{ name: "theme-project.json", data: text("{") }]), /dañado/);
    await fails(makeZip([{ name: "theme-project.json", data: text("null") }]), /no es de este sitio/);
    await fails(makeZip([json({ version: 4 })]), /más nueva/);
    await fails(makeZip([json({ base: "x" })]), /desconocido/);
    await fails(makeZip([json({}), json({})]), /dañado/);
    await fails(makeZip([{ name: "theme-project.json", data: new Uint8Array(65 * 1024) }]), /tamaño/);
    await fails(makeZip(Array.from({ length: 1001 }, (_, i) => ({ name: `${i}`, data: text("") }))), /más de 1000/);
    await fails(new Uint8Array(20 * 1024 * 1024 + 1), /20 MB/);
  });
  it("detecta bombas, datos alterados y cortes", async () => {
    const big = new Uint8Array(5_000_000);
    await expect(openZip(deflated("a", big, 100)).read("a", 1000)).rejects.toThrow(/dañado/);
    await expect(openZip(deflated("a", big)).read("a", 1000)).rejects.toThrow(/tamaño/);
    const z = makeZip([{ name: "a", data: text("hola") }]);
    z[31] ^= 1;
    await expect(openZip(z).read("a", 100)).rejects.toThrow(/dañado/);
    const good = makeZip([json({})]);
    for (let n = 0; n < good.length; n++) await expect(readThemeZip(good.slice(0, n))).rejects.toThrow();
  });
});
