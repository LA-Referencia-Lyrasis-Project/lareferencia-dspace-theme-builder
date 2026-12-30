import type { BaseStyle, ColorOverrides } from "../model/colors";
import type { FontId } from "../model/fonts";
import { compileTheme } from "./compile";

export interface CompileRequest { id: number; base: BaseStyle; colors: ColorOverrides; font: FontId | null }
export type CompileResponse = { id: number; base: BaseStyle; css: string; ms: number } | { id: number; error: string };

const scope = globalThis as unknown as { postMessage(m: CompileResponse): void; onmessage: ((e: MessageEvent<CompileRequest>) => void) | null };

scope.onmessage = ({ data: { id, base, colors, font } }) => {
  const start = performance.now();
  try {
    const css = compileTheme(base, colors, font);
    scope.postMessage({ id, base, css, ms: Math.round(performance.now() - start) });
  } catch (e) {
    scope.postMessage({ id, error: (e as Error).message });
  }
};
