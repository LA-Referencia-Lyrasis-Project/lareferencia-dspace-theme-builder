import { readFileSync, readdirSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { themeEntries } from "./exportTheme";
import { readThemeZip } from "./importTheme";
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
    const entries = await themeEntries({ base: "lareferencia", colors: { primary: "#7a1f3d", secondary: "#12", "lareferencia-home-news-color": "#ffee00" }, logo, favicon }, read);
    expect(get(entries, `${T}styles/_custom_sass.scss`)).toMatch(/\n\$primary: #7a1f3d;\n$/);
    expect(get(entries, `${T}styles/_custom_css.scss`)).toMatch(/\n:root \{\n {2}--lareferencia-home-news-color: #ffee00;\n\}\n$/);
    expect(get(entries, `${T}custom/theme-config.ts`)).toContain("src: 'assets/lareferencia-dspace-theme/images/logo.svg',\n    width: 200.5,\n    height: 50,");
    expect(names(entries).filter((n) => /logo\.|favicon\./.test(n))).toEqual([`${T}assets/images/favicons/favicon.png`, `${T}assets/images/logo.svg`]);
    const changed = plain.filter((p) => { const e = entries.find((x) => x.name === p.name); return e && Buffer.compare(e.data, p.data); }).map((p) => p.name);
    expect(changed).toEqual(["theme-project.json", `${T}custom/theme-config.ts`, `${T}styles/_custom_css.scss`, `${T}styles/_custom_sass.scss`]);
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
    const p: Project = { base: "dspace", colors: { primary: "#7a1f3d" }, logo, favicon: null };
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
    expect(z).toEqual({ project: { base: "dspace", colors: { info: "#112233" }, logo: null, favicon: null }, skipped: ["logo", "favicon", "color Principal", "color nuevo"] });
  });
  it("rechaza lo que no es un proyecto", async () => {
    const fails = (z: Uint8Array, m: RegExp) => expect(readThemeZip(z)).rejects.toThrow(m);
    await fails(text("hola"), /dañado/);
    await fails(new Uint8Array(0), /dañado/);
    await fails(makeZip([{ name: "a", data: text("x") }]), /falta/);
    await fails(makeZip([{ name: "theme-project.json", data: text("{") }]), /dañado/);
    await fails(makeZip([{ name: "theme-project.json", data: text("null") }]), /no es de este sitio/);
    await fails(makeZip([json({ version: 2 })]), /más nueva/);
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
