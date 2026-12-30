// Aparte de fontFiles.ts porque la vista previa necesita solo las direcciones.
export const fontUrls = import.meta.glob<string>("/node_modules/@fontsource-variable/{open-sans,source-sans-3,noto-serif}/files/*-{latin,latin-ext,cyrillic,greek,vietnamese}-wght-*.woff2", { query: "?url", import: "default", eager: true });
