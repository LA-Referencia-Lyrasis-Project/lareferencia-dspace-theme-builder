import type { BaseStyle, ColorOverrides } from "./colors";
import type { ThemeImage } from "./images";

/** Todo lo que el usuario eligió. */
export interface Project {
  base: BaseStyle;
  colors: ColorOverrides;
  logo: ThemeImage | null;
  favicon: ThemeImage | null;
}

export const emptyProject = (): Project => ({ base: "lareferencia", colors: {}, logo: null, favicon: null });
