import { useEffect, useMemo, useRef, useState } from "react";
import type { BaseStyle } from "../model/colors";
import { withFonts, withImages } from "../preview/assets";
import { VIEW_WIDTH, loadPage, type Page, type View } from "../preview/pages";

interface Props { base: BaseStyle; view: View; css: string }

/**
 * Portada capturada de un DSpace real, con el CSS recién compilado.
 * La CSP bloquea los estilos en línea: las hojas se construyen y los atributos style se aplican por código.
 */
export function Preview({ base, view, css }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState(false);
  // Documento con el que ya se puede trabajar. Cambia con cada carga del iframe.
  const [doc, setDoc] = useState<Document | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    let current = true;
    loadPage(base, view).then((p) => { if (current) { setPage(p); setError(false); } }, () => { if (current) setError(true); });
    return () => { current = false; };
  }, [base, view]);

  useEffect(() => {
    const observer = new ResizeObserver(([e]) => setSize({ width: e.contentRect.width, height: e.contentRect.height }));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const srcDoc = useMemo(
    () => page && `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Vista previa</title></head><body>${withImages(page.html, page.base)}</body></html>`,
    [page],
  );

  function onLoad() {
    const d = frame.current?.contentDocument;
    if (!d?.body.childElementCount) return;
    for (const e of d.querySelectorAll<HTMLElement>("[data-style]")) e.style.cssText = e.dataset.style!;
    // Es una imitación: los enlaces y formularios no llevan a ningún lado.
    for (const type of ["click", "submit"]) d.addEventListener(type, (e) => e.preventDefault());
    setDoc(d);
  }

  useEffect(() => {
    const win = doc?.defaultView as (Window & typeof globalThis) | null | undefined;
    // Al cambiar de estilo base, la página y el CSS llegan por separado: se espera a que coincidan.
    if (!doc || !win || !page || page.base !== base) return;
    // Mismo orden que en DSpace: primero la hoja del theme, después las de los componentes.
    doc.adoptedStyleSheets = [css, page.css].map((text) => {
      const sheet = new win.CSSStyleSheet();
      sheet.replaceSync(withFonts(text));
      return sheet;
    });
  }, [doc, css, page, base]);

  const width = VIEW_WIDTH[view];
  const scale = size.width ? Math.min(1, size.width / width) : 1;
  return (
    <div ref={box} className="preview">
      {error && <p className="error" role="alert">No se pudo cargar la vista previa. Recargue la página.</p>}
      {srcDoc && (
        // allow-same-origin permite acceder al documento; sin allow-scripts, el iframe no ejecuta código.
        <iframe ref={frame} title="Vista previa de la portada" sandbox="allow-same-origin" srcDoc={srcDoc} onLoad={onLoad}
          style={{ width, height: size.height / scale, transform: `scale(${scale})`, marginLeft: Math.max(0, (size.width - width) / 2), visibility: doc ? "visible" : "hidden" }} />
      )}
    </div>
  );
}
