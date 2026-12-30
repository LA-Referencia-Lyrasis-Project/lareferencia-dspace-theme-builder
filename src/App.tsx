import { useMemo, useState } from "react";
import { Controls } from "./components/Controls";
import { useObjectUrl } from "./components/ImageInput";
import { Preview } from "./components/Preview";
import { validColors } from "./model/colors";
import { emptyProject, type Project } from "./model/project";
import { baseImages } from "./preview/assets";
import type { View } from "./preview/pages";
import { useThemeCss } from "./sass/useThemeCss";

const VIEWS: { id: View; label: string }[] = [
  { id: "desktop", label: "Escritorio" },
  { id: "mobile", label: "Móvil" },
];

export function App() {
  const [project, setProject] = useState<Project>(emptyProject);
  const [view, setView] = useState<View>("desktop");
  const colors = useMemo(() => validColors(project.colors), [project.colors]);
  const { css, base: shown, ms, busy, error } = useThemeCss(project.base, colors);
  const favicon = useObjectUrl(project.favicon);

  return (
    <>
      <header className="app-header">
        <div className="brand"><h1>Constructor de themes</h1><span>LA Referencia · DSpace 10</span></div>
        <span className="muted small" role="status" data-ms={busy ? undefined : ms}>
          {error ? "No se pudo actualizar la vista previa" : busy ? "Actualizando…" : "Vista previa al día"}
        </span>
      </header>
      <main className="editor">
        <Controls project={project} onChange={setProject} />
        <section className="preview-pane" aria-label="Vista previa">
          <div className="view-bar">
            <div className="segmented" role="group" aria-label="Tamaño de pantalla">
              {VIEWS.map((v) => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</button>)}
            </div>
            <span className="muted small">Imitación con datos ficticios. Su sitio mostrará su propio contenido.</span>
          </div>
          {error && <p className="error small" role="alert">{error}</p>}
          <div className="browser-tab"><img src={favicon ?? baseImages(project.base).favicon} alt="" width="16" height="16" /> Su repositorio</div>
          {css === null ? <div className="preview" /> : <Preview base={shown} view={view} css={css} logo={project.logo} />}
        </section>
      </main>
    </>
  );
}
