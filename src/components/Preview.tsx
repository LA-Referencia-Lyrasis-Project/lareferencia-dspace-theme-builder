import { useEffect, useRef, useState } from "react";

// Muestra provisional: la reemplaza la portada capturada de un DSpace real.
const SAMPLE = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Vista previa</title></head><body class="p-4">
<h1>Título de ejemplo</h1><p>Texto con <a href="#">un enlace</a>.</p>
<button class="btn btn-primary" type="button">Principal</button> <button class="btn btn-secondary" type="button">Secundario</button>
<span class="badge bg-primary">Etiqueta</span></body></html>`;

/** Aplica el CSS con una hoja construida: no necesita estilos en línea, que la CSP bloquea. */
export function Preview({ css }: { css: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const win = frame.current?.contentWindow as (Window & typeof globalThis) | null | undefined;
    if (!loaded || !win || css === null) return;
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync(css);
    win.document.adoptedStyleSheets = [sheet];
  }, [css, loaded]);

  // allow-same-origin permite acceder al documento; sin allow-scripts, el iframe no ejecuta código.
  return <iframe ref={frame} className="preview" title="Vista previa" sandbox="allow-same-origin" srcDoc={SAMPLE} onLoad={() => setLoaded(true)} />;
}
