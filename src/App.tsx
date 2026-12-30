import { useMemo, useState } from "react";
import { Controls } from "./components/Controls";
import { ProjectFile } from "./components/ProjectFile";
import { useObjectUrl } from "./components/ImageInput";
import { Preview } from "./components/Preview";
import { validColors } from "./model/colors";
import { chosenLogoHeight } from "./model/logoSize";
import { emptyProject, isEmpty, type Project } from "./model/project";
import { useProject, type SaveState } from "./model/useProject";
import { baseImages } from "./preview/assets";
import type { Lang } from "./model/texts";
import { PAGES, type PageName, type View } from "./preview/pages";
import { useThemeCss } from "./sass/useThemeCss";

const VIEWS: { id: View; label: string }[] = [
  { id: "desktop", label: "Escritorio" },
  { id: "mobile", label: "Móvil" },
];

const SAVE_TEXT: Record<SaveState, string> = {
  idle: "Los cambios se guardan solos en este navegador",
  saving: "Guardando…",
  saved: "Guardado en este navegador",
  error: "No se pudo guardar",
};

export function App() {
  const { project, change, save } = useProject();
  return project && <Editor project={project} onChange={change} save={save} />;
}

interface EditorProps { project: Project; onChange: (update: (p: Project) => Project) => void; save: SaveState }

function Editor({ project, onChange, save }: EditorProps) {
  const [lang, setLang] = useState<Lang>("es");
  const [view, setView] = useState<View>("desktop");
  const [page, setPage] = useState<PageName>("home");
  const colors = useMemo(() => validColors(project.colors), [project.colors]);
  const { css, base: shown, ms, busy, error } = useThemeCss(project.base, colors, project.font);
  const favicon = useObjectUrl(project.favicon);
  // Cambia al reemplazar todo el proyecto: limpia los mensajes de error de los controles.
  const [generation, setGeneration] = useState(0);
  const replace = (p: Project) => { onChange(() => p); setGeneration((n) => n + 1); };

  const startOver = () => {
    if (window.confirm("Se borrará todo lo que personalizó. Si quiere conservarlos, descargue antes el theme. ¿Empezar de nuevo?")) replace(emptyProject());
  };

  return (
    <>
      <header className="app-header">
        <div className="brand"><h1>Constructor de themes</h1><span>LA Referencia · DSpace 10</span></div>
        <div className="app-status small">
          <span className="muted" role="status" data-ms={busy ? undefined : ms}>
            {error ? "No se pudo actualizar la vista previa" : busy ? "Actualizando…" : "Vista previa al día"}
          </span>
          <span className={save === "error" ? "error" : "muted"} data-save={save}>{SAVE_TEXT[save]}</span>
          {!isEmpty(project) && <button type="button" className="link small" onClick={startOver}>Empezar de nuevo</button>}
          <ProjectFile project={project} onOpen={replace} />
        </div>
      </header>
      {save === "error" && (
        <p className="save-error" role="alert">El navegador no permite guardar los cambios: si cierra o recarga la página, se pierden. Suele pasar en ventanas privadas o cuando falta espacio.</p>
      )}
      <main className="editor">
        <Controls key={generation} project={project} onChange={onChange} lang={lang} onLang={setLang} />
        <section className="preview-pane" aria-label="Vista previa">
          <div className="view-bar">
            <div className="segmented" role="group" aria-label="Página">
              {PAGES.map((p) => <button key={p.id} type="button" aria-pressed={page === p.id} onClick={() => setPage(p.id)}>{p.label}</button>)}
            </div>
            <div className="segmented" role="group" aria-label="Tamaño de pantalla">
              {VIEWS.map((v) => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</button>)}
            </div>
            <span className="muted small">Imitación con datos ficticios. Su sitio mostrará su propio contenido.{page === "login" && " El logo del formulario de ingreso es el de DSpace: no cambia con el suyo."}</span>
          </div>
          {error && <p className="error small" role="alert">{error}</p>}
          <div className="browser-tab"><img src={favicon ?? baseImages(project.base).favicon} alt="" width="16" height="16" /> Su repositorio</div>
          {css === null ? <div className="preview" /> : <Preview base={shown} name={page} view={view} css={css} logo={project.logo} logoHeight={chosenLogoHeight(project)} lang={lang} texts={project.texts} />}
        </section>
      </main>
    </>
  );
}
