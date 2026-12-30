import { customCss, customSass, type BaseStyle, type ColorOverrides } from "./colors";
import { fontFaces } from "./fontFiles";
import { FONTS, effectiveFont, type FontId } from "./fonts";

/** Lo que se agrega a styles/_custom_sass.scss y styles/_custom_css.scss. Lo usan la vista previa y el ZIP. */
export function customStyles(base: BaseStyle, colors: ColorOverrides, chosen: FontId | null): { sass: string; css: string } {
  const font = FONTS.find((f) => f.id === effectiveFont(base, chosen));
  return {
    sass: customSass(colors) + (font ? `$font-family-sans-serif: ${font.stack};\n` : ""),
    css: customCss(colors) + (font ? fontFaces(font.id) : ""),
  };
}
