import { describe, expect, it } from "vitest";
import { COLORS, type BaseStyle } from "../model/colors";
import { compileTheme } from "./compile";
import { THEME_DIR, baseFiles } from "./files";

const variable = (css: string, name: string) => css.match(new RegExp(`${name}:\\s*([^;}]+)`))?.[1];

describe.each<BaseStyle>(["lareferencia", "dspace"])("theme %s", (base) => {
  it("los valores por defecto del builder son los del theme", () => {
    const sass = baseFiles(base).get(`${THEME_DIR}styles/_theme_sass_variable_overrides.scss`)!;
    for (const { name, defaults } of COLORS) {
      const raw = sass.match(new RegExp(`^\\$${name}:\\s*([^;\\s]+) !default;`, "m"))?.[1];
      expect(raw === "$primary" ? defaults[base] === COLORS[0].defaults[base] : raw === defaults[base], name).toBe(true);
    }
  });

  it("compila y aplica los colores en variables y en reglas", () => {
    expect(variable(compileTheme(base, {}), "--bs-primary")).toBe(COLORS[0].defaults[base]);
    const css = compileTheme(base, { primary: "#7a1f3d", highlight: "#ff8800", "footer-background-color": "#112233" });
    expect(variable(css, "--bs-primary")).toBe("#7a1f3d");
    expect(variable(css, "--ds-theme-footer-bg")).toBe("#112233");
    expect(css).toMatch(/--ds-header-navbar-border-bottom-color:\s*#f80|--ds-header-navbar-border-bottom-color:\s*#ff8800/);
    expect(css.match(/\.btn-primary\{[^}]*/)?.[0]).toContain("--bs-btn-bg: #7a1f3d");
  });
}, 30_000);
