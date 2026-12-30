import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// Solo en producción: el servidor de desarrollo de Vite inyecta estilos y scripts en línea.
const CSP = [
  "default-src 'none'", "script-src 'self'", "worker-src 'self'", "style-src 'self'", "img-src 'self' data: blob:",
  "font-src 'self'", "connect-src 'self'", "base-uri 'none'", "form-action 'none'",
].join("; ");

const csp = (): Plugin => ({
  name: "csp-meta",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" }],
});

export default defineConfig({
  plugins: [react(), csp()],
  // Rutas relativas: funciona en la raíz de un dominio o en un subdirectorio (GitHub Pages).
  base: "./",
  worker: { format: "es" },
  // Vitest vacía los estilos por defecto, y los tests compilan el SCSS real.
  test: { css: true },
});
