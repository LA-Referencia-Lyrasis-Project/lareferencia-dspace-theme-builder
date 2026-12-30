// Actualiza vendor/ desde copias locales de los repos:
//   node scripts/vendor.mjs --dspace <dspace-angular con npm ci> --theme <repo del theme>
// Copia lo que está en HEAD (git archive), nunca cambios sin commit. Anota el origen en vendor/sources.json.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { dspace: { type: "string" }, theme: { type: "string" } } });
if (!values.dspace || !values.theme) throw new Error("Uso: node scripts/vendor.mjs --dspace <ruta> --theme <ruta>");

const vendor = join(dirname(fileURLToPath(import.meta.url)), "..", "vendor");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const archive = (cwd, dest, ...paths) => {
  mkdirSync(dest, { recursive: true });
  execFileSync("tar", ["-xf", "-", "-C", dest], { input: execFileSync("git", ["archive", "HEAD", ...paths], { cwd, maxBuffer: 64 * 1024 * 1024 }) });
};

// Estilos de paquetes que importa src/styles/_vendor.scss, en las versiones que instala DSpace.
const LIBS = {
  bootstrap: ["scss", "LICENSE"],
  "@fortawesome/fontawesome-free": ["scss", "LICENSE.txt", ...["solid-900", "regular-400", "brands-400", "v4compatibility"].map((n) => `webfonts/fa-${n}.woff2`)],
  nouislider: ["dist/nouislider.min.css"],
  "ngx-ui-switch": ["ui-switch.component.scss", "LICENSE"],
  orejime: ["dist/orejime.scss", "LICENSE"],
};

for (const name of ["dspace-angular", "lareferencia-dspace-theme"]) rmSync(join(vendor, name), { recursive: true, force: true });
archive(values.dspace, join(vendor, "dspace-angular"), "src/styles", "src/assets/images/dspace-logo.svg", "LICENSE");
archive(values.theme, join(vendor, "lareferencia-dspace-theme"), ".", ":(exclude)docs");

const libs = {};
for (const [name, paths] of Object.entries(LIBS)) {
  const from = join(values.dspace, "node_modules", name);
  libs[name] = JSON.parse(readFileSync(join(from, "package.json"), "utf8")).version;
  for (const p of paths) {
    if (!existsSync(join(from, p))) {
      if (p.startsWith("LICENSE")) { console.warn(`Aviso: ${name} no trae ${p}.`); continue; }
      throw new Error(`Falta ${join(from, p)}. Ejecute npm ci en dspace-angular.`);
    }
    cpSync(join(from, p), join(vendor, "dspace-angular/libs", name, p), { recursive: true });
  }
}

const sources = {
  "dspace-angular": { repo: "https://github.com/DSpace/dspace-angular", tag: git(values.dspace, "tag", "--points-at", "HEAD"), commit: git(values.dspace, "rev-parse", "HEAD"), libs },
  "lareferencia-dspace-theme": { repo: "https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme", commit: git(values.theme, "rev-parse", "HEAD") },
};
writeFileSync(join(vendor, "sources.json"), JSON.stringify(sources, null, 2) + "\n");
console.log(sources);
