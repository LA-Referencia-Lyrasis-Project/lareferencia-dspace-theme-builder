import { useEffect, useMemo, useRef, useState } from "react";
import type { BaseStyle } from "../model/colors";
import type { ThemeImage } from "../model/images";
import { LOGO_HEIGHT_VARIABLE } from "../model/logoSize";
import { effectiveText, type Lang, type TextKey, type TextOverrides } from "../model/texts";
import { withFonts, withImages } from "../preview/assets";
import { useObjectUrl } from "./ImageInput";
import { VIEW_WIDTH, loadPage, type Page, type PageName, type View } from "../preview/pages";

interface Props { base: BaseStyle; name: PageName; view: View; css: string; logo: ThemeImage | null; logoHeight: number | null; lang: Lang; texts: TextOverrides }

/**
 * Página capturada de un DSpace real, con el CSS recién compilado.
 * La CSP bloquea los estilos en línea: las hojas se construyen y los atributos style se aplican por código.
 */
export function Preview({ base, name, view, css, logo, logoHeight, lang, texts }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState(false);
  // Documento con el que ya se puede trabajar. Cambia con cada carga del iframe.
  const [doc, setDoc] = useState<Document | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    let current = true;
    loadPage(base, name, view).then((p) => { if (current) { setPage(p); setError(false); } }, () => { if (current) setError(true); });
    return () => { current = false; };
  }, [base, name, view]);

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

  useEffect(() => {
    // En el theme va en _custom_css.scss. Aquí se aplica directo, para que el cambio se vea sin recompilar.
    const style = doc?.documentElement.style;
    if (logoHeight === null) style?.removeProperty(LOGO_HEIGHT_VARIABLE);
    else style?.setProperty(LOGO_HEIGHT_VARIABLE, `${logoHeight}px`);
  }, [doc, logoHeight]);

  const logoUrl = useObjectUrl(logo);
  useEffect(() => {
    const img = doc?.querySelector<HTMLImageElement>("#header-logo");
    if (!img || !logo || !logoUrl) return;
    // Lo mismo que hace el header del theme con custom/theme-config.ts.
    const before = { src: img.src, width: img.getAttribute("width")!, height: img.getAttribute("height")!, ratio: img.style.getPropertyValue("--logo-ratio") };
    const set = (v: typeof before) => {
      img.src = v.src;
      img.setAttribute("width", v.width);
      img.setAttribute("height", v.height);
      img.style.setProperty("--logo-ratio", v.ratio);
    };
    set({ src: logoUrl, width: `${logo.width}`, height: `${logo.height}`, ratio: `${logo.width / logo.height}` });
    return () => set(before);
  }, [doc, logo, logoUrl]);

  useEffect(() => {
    if (!doc || !page || page.base !== base) return;
    const put = (selector: string, key: TextKey, apply: (e: Element, text: string) => void) => {
      const e = doc.querySelector(selector);
      if (e) apply(e, effectiveText(base, lang, key, texts));
    };
    const content = (e: Element, text: string) => { e.textContent = text; };
    put(".home-news-content h1", "lareferencia.home-news.title", content);
    put(".home-news-content p.lead", "lareferencia.home-news.subtitle", content);
    put(".lareferencia-footer > .container > a", "lareferencia.footer.link-text", content);
    put("#header-logo", "lareferencia.header.logo-alt", (e, text) => e.setAttribute("alt", text));
  }, [doc, page, base, lang, texts]);

  const width = VIEW_WIDTH[view];
  const scale = size.width ? Math.min(1, size.width / width) : 1;
  return (
    <div ref={box} className="preview">
      {error && <p className="error" role="alert">No se pudo cargar la vista previa. Recargue la página.</p>}
      {srcDoc && (
        // allow-same-origin permite acceder al documento; sin allow-scripts, el iframe no ejecuta código.
        <iframe ref={frame} title="Vista previa del sitio" sandbox="allow-same-origin" srcDoc={srcDoc} onLoad={onLoad}
          style={{ width, height: size.height / scale, transform: `scale(${scale})`, marginLeft: Math.max(0, (size.width - width) / 2), visibility: doc ? "visible" : "hidden" }} />
      )}
    </div>
  );
}
