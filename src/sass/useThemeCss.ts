import { useEffect, useRef, useState } from "react";
import type { BaseStyle, ColorOverrides } from "../model/colors";
import type { FontId } from "../model/fonts";
import type { CompileRequest, CompileResponse } from "./worker";

export interface ThemeCss { css: string | null; /** Estilo base al que corresponde css. */ base: BaseStyle; ms: number | null; busy: boolean; error: string | null }

/** Compila en un worker. Con una compilación en curso, solo se conserva el último pedido. */
export function useThemeCss(base: BaseStyle, colors: ColorOverrides, font: FontId | null): ThemeCss {
  const [state, setState] = useState<ThemeCss>({ css: null, base, ms: null, busy: true, error: null });
  const worker = useRef<Worker | null>(null);
  const running = useRef(false);
  const queued = useRef<CompileRequest | null>(null);
  const lastId = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    running.current = false;
    const fail = (error: string) => setState((s) => ({ ...s, busy: false, error }));
    w.onmessage = ({ data }: MessageEvent<CompileResponse>) => {
      running.current = false;
      if (queued.current) {
        w.postMessage(queued.current);
        queued.current = null;
        running.current = true;
      } else if ("error" in data) fail(data.error);
      else setState({ css: data.css, base: data.base, ms: data.ms, busy: false, error: null });
    };
    w.onerror = (e) => fail(e.message || "No se pudo iniciar el compilador.");
    return () => { w.terminate(); worker.current = null; };
  }, []);

  useEffect(() => {
    const request = { id: ++lastId.current, base, colors, font };
    setState((s) => ({ ...s, busy: true }));
    if (running.current) queued.current = request;
    else { worker.current?.postMessage(request); running.current = true; }
  }, [base, colors, font]);

  return state;
}
