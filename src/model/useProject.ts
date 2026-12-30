import { useCallback, useEffect, useRef, useState } from "react";
import { emptyProject, type Project } from "./project";
import { loadProject, saveProject } from "./storage";

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Proyecto en edición. Se recupera al abrir y se guarda solo, poco después de cada cambio. */
export function useProject() {
  const [project, setProject] = useState<Project | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const pending = useRef<Project | null>(null);
  /** Lo último leído o puesto en cola: evita volver a guardar lo que ya está. */
  const known = useRef<Project | null>(null);

  const flush = useCallback(async () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    try {
      await saveProject(p);
      if (known.current === p) setSave("saved");
    } catch {
      if (known.current === p) setSave("error");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const start = (p: Project, state: SaveState) => {
      if (!active) return;
      known.current = p;
      setProject(p);
      setSave(state);
    };
    loadProject().then((p) => start(p ?? emptyProject(), p ? "saved" : "idle"), () => start(emptyProject(), "error"));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!project || project === known.current) return;
    known.current = pending.current = project;
    setSave("saving");
    const t = setTimeout(flush, 400);
    return () => clearTimeout(t);
  }, [project, flush]);

  // Al cerrar o recargar enseguida de un cambio no se espera la pausa.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onLeave = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [flush]);

  const change = useCallback((update: (p: Project) => Project) => setProject((p) => p && update(p)), []);
  return { project, change, save };
}
