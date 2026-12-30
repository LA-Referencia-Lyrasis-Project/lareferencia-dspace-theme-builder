import { describe, expect, it } from "vitest";
import { COLORS, type BaseStyle } from "../model/colors";
import { compileTheme } from "./compile";
import { THEME_DIR, baseFiles } from "./files";

const variable = (css: string, name: string) => css.match(new RegExp(`${name}:\\s*([^;}]+)`))?.[1];

describe.each<BaseStyle>(["lareferencia", "dspace"])("theme %s", (base) => {
  it("los valores por defecto del builder son los del theme", () => {
    const files = baseFiles(base);
    const sass = files.get(`${THEME_DIR}styles/_theme_sass_variable_overrides.scss`)!;
    for (const { name, defaults, target } of COLORS) {
      if (target === "css") continue;
      const raw = sass.match(new RegExp(`^\\$${name}:\\s*([^;\\s]+) !default;`, "m"))?.[1].toLowerCase();
      const expected = defaults[base];
      expect(raw, name).toBe(expected.startsWith("#") ? expected : `$${expected}`);
    }
  });

  it("aplica la fuente elegida", () => {
    const css = compileTheme(base, {}, "open-sans");
    expect(variable(css, "--bs-font-sans-serif")).toMatch(/^"Open Sans Variable"/);
    expect(css).toContain("assets/fonts/open-sans-latin-wght-normal.woff2");
  });

  it("compila y aplica los colores en variables y en reglas", () => {
    expect(variable(compileTheme(base, {}), "--bs-primary")).toBe(COLORS[0].defaults[base]);
    const css = compileTheme(base, { "lareferencia-home-news-color": "#ffee00", primary: "#7a1f3d", highlight: "#ff8800", "footer-background-color": "#112233" });
    expect(variable(css, "--bs-primary")).toBe("#7a1f3d");
    expect(variable(css, "--ds-theme-footer-bg")).toBe("#112233");
    expect(css).toMatch(/--ds-header-navbar-border-bottom-color:\s*#f80|--ds-header-navbar-border-bottom-color:\s*#ff8800/);
    // La última declaración es la que vale.
    expect(css.match(/--lareferencia-home-news-color:\s*[^;}]+/g)?.at(-1)).toMatch(/#(ffee00|fe0)$/);
    expect(css.match(/\.btn-primary\{[^}]*/)?.[0]).toContain("--bs-btn-bg: #7a1f3d");
  });
}, 30_000);
