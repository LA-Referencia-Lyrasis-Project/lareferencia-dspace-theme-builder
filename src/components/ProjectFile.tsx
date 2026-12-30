import { useRef, useState } from "react";
import { readThemeZip } from "../model/importTheme";
import { isEmpty, type Project } from "../model/project";
import { ZIP_LIMITS } from "../model/unzip";

interface Props { project: Project; onOpen: (p: Project) => void }

type Message = { title: string; error?: string; skipped?: string[]; downloaded?: string };

function saveFile(name: string, data: Uint8Array) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

/** Descargar el theme y volver a abrir un ZIP descargado antes. */
export function ProjectFile({ project, onOpen }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const show = (m: Message) => { setMessage(m); dialog.current?.showModal(); };

  async function download() {
    setBusy(true);
    try {
      const { themeZip } = await import("../model/exportTheme");
      // Otro nombre que el de la carpeta: al descomprimir no quedan dos carpetas iguales, una dentro de la otra.
      const name = `theme-dspace-${today()}.zip`;
      saveFile(name, await themeZip(project));
      show({ title: "Theme descargado", downloaded: name });
    } catch {
      show({ title: "No se pudo descargar el theme", error: "Revise su conexión e intente otra vez. Si sigue igual, recargue la página: su trabajo queda guardado en este navegador." });
    } finally {
      setBusy(false);
    }
  }

  async function open(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > ZIP_LIMITS.bytes) throw new Error(`El ZIP supera los ${ZIP_LIMITS.bytes / 1024 / 1024} MB.`);
      const { project: opened, skipped } = await readThemeZip(new Uint8Array(await file.arrayBuffer()));
      if (!isEmpty(project) && !window.confirm("El contenido del ZIP reemplazará lo que está editando. ¿Continuar?")) return;
      onOpen(opened);
      if (skipped.length) show({ title: "El ZIP se abrió, pero faltan algunas partes", skipped });
    } catch (e) {
      show({ title: "No se pudo abrir el ZIP", error: (e as Error).message });
    }
  }

  return (
    <div className="project-file">
      <input ref={input} type="file" hidden accept=".zip,application/zip" aria-label="Abrir ZIP" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" className="sec" onClick={() => input.current?.click()}>Abrir ZIP…</button>
      <button type="button" onClick={download} disabled={busy}>{busy ? "Preparando…" : "Descargar theme"}</button>
      <dialog ref={dialog} aria-labelledby="project-file-title">
        <h2 id="project-file-title">{message?.title}</h2>
        {message?.error && <p>{message.error}</p>}
        {message?.skipped && <p>No se pudo recuperar: {message.skipped.join(", ")}. En su lugar se usa el original del estilo base.</p>}
        {message?.downloaded && (
          <>
            <p><strong>Guarde {message.downloaded}.</strong> Es la copia de su trabajo: con «Abrir ZIP» puede seguir editando, también en otra computadora.</p>
            <p><strong>Su sitio todavía no cambió.</strong> El personal de informática debe instalar el theme y recompilar el frontend de DSpace 10. Los pasos están en LEEME.txt, dentro del ZIP.</p>
            <p>El instalador ejecuta código en el servidor: instale solo ZIP descargados de este sitio.</p>
          </>
        )}
        <form method="dialog"><button>Entendido</button></form>
      </dialog>
    </div>
  );
}
