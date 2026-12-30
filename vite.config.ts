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
  // Vite descubre tarde lo que importa el worker: sin esto, el primer arranque recarga la página a mitad de la compilación.
  optimizeDeps: { include: ["sass"] },
  // Sin incrustar archivos chicos como data: la CSP no lo permite para las fuentes.
  build: { assetsInlineLimit: 0 },
  // Vitest vacía los estilos por defecto, y los tests compilan el SCSS real.
  test: { css: true },
});
