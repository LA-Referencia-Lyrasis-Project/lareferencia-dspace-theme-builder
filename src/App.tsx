import { useMemo, useState } from "react";
import { Preview } from "./components/Preview";
import { ColorInput } from "./components/inputs";
import { COLORS, HEX, type BaseStyle, type ColorOverrides } from "./model/colors";
import type { View } from "./preview/pages";
import { useThemeCss } from "./sass/useThemeCss";

const BASES: { id: BaseStyle; label: string }[] = [
  { id: "lareferencia", label: "LA Referencia" },
  { id: "dspace", label: "DSpace" },
];

const VIEWS: { id: View; label: string }[] = [
  { id: "desktop", label: "Escritorio" },
  { id: "mobile", label: "Móvil" },
];

export function App() {
  const [view, setView] = useState<View>("desktop");
  const [base, setBase] = useState<BaseStyle>("lareferencia");
  const [colors, setColors] = useState<ColorOverrides>({});
  // Mientras se escribe un código incompleto se compila con el valor del estilo base.
  const valid = useMemo(() => Object.fromEntries(Object.entries(colors).filter(([, v]) => HEX.test(v))) as ColorOverrides, [colors]);
  const { css, base: shown, ms, busy, error } = useThemeCss(base, valid);

  return (
    <>
      <header className="app-header">
        <div className="brand"><h1>Constructor de themes</h1><span>LA Referencia · DSpace 10</span></div>
        <span className="muted small" role="status" data-ms={busy ? undefined : ms}>
          {error ? "No se pudo compilar" : busy ? "Compilando…" : `Compilado en ${ms} ms`}
        </span>
      </header>
      <main className="editor">
        <section className="card controls" aria-label="Personalización">
          <fieldset className="inline">
            <legend>Estilo base</legend>
            {BASES.map((b) => (
              <label key={b.id} className="check"><input type="radio" name="base" checked={base === b.id} onChange={() => setBase(b.id)} /> {b.label}</label>
            ))}
          </fieldset>
          {COLORS.map((c) => (
            <ColorInput key={c.name} label={c.label} value={colors[c.name] ?? c.defaults[base]} onChange={(v) => setColors((s) => ({ ...s, [c.name]: v }))} />
          ))}
          {error && <p className="error small" role="alert">{error}</p>}
        </section>
        <section aria-label="Vista previa">
          <div className="view-bar">
            <div className="segmented" role="group" aria-label="Tamaño de pantalla">
              {VIEWS.map((v) => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</button>)}
            </div>
            <span className="muted small">Imitación con datos ficticios. Su sitio mostrará su propio contenido.</span>
          </div>
          {css === null ? <div className="preview" /> : <Preview base={shown} view={view} css={css} />}
        </section>
      </main>
    </>
  );
}
