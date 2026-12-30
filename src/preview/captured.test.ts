import { describe, expect, it } from "vitest";

const captured = import.meta.glob<string>("./captured/*", { query: "?raw", import: "default", eager: true });

describe.each(["lareferencia", "dspace"])("portada capturada: %s", (base) => {
  it.each(["desktop", "mobile"])("%s: ficticia, sin código ni enlaces externos", (view) => {
    const html = captured[`./captured/${base}-${view}.html`];
    expect(html).toContain("Facultad de Ciencias Exactas");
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
