import { describe, expect, it } from "vitest";
import { PAGES } from "./pages";

const captured = import.meta.glob<string>("./captured/*", { query: "?raw", import: "default", eager: true });

const CONTENT = { home: "Facultad de Ciencias Exactas", search: "Resultados de la búsqueda", item: "gestion-de-datos.pdf", communities: "Tesis de grado", login: "Contraseña" };
const views = PAGES.flatMap(({ id }) => ["desktop", "mobile"].map((view) => [id, view] as const));

describe.each(["lareferencia", "dspace"])("páginas capturadas: %s", (base) => {
  it.each(views)("%s %s: ficticia, sin código ni enlaces externos", (page, view) => {
    const html = captured[`./captured/${base}-${page}-${view}.html`];
    expect(html).toContain(CONTENT[page]);
    expect(html).toContain("assets/lareferencia-dspace-theme/images/logo.");
    expect(html).not.toMatch(/<script|<iframe|\son[a-z]+=|\sstyle=|type="password"/i);
    expect(html.replace(/data:[^"]*/g, "")).not.toMatch(/https?:|localhost|\/server\/api/);
    expect(html).not.toMatch(/sandbox|DCAT|dspacedemo/i);
  });
  it("trae los estilos de los componentes, sin recursos externos", () => {
    const css = captured[`./captured/${base}.css`];
    expect(css).toContain("--ds-");
    expect(css).not.toMatch(/url\(\s*["']?(?!data:)/);
  });
});
