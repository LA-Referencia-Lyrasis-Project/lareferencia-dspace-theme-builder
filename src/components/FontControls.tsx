import { FONTS, ORIGINAL_FONT, isFont } from "../model/fonts";
import type { Project } from "../model/project";
import { SelectInput } from "./inputs";

interface Props { project: Project; onChange: (update: (p: Project) => Project) => void }

const FACE = `@font-face {
  font-family: 'Mi fuente';
  src: url('../assets/fonts/mi-fuente.woff2') format('woff2');
  font-weight: 400;
  font-display: swap;
}`;

export function FontControls({ project: { base, font }, onChange }: Props) {
  const options = FONTS.filter((f) => !(base === "dspace" && f.id === "nunito"));
  const value = options.some((f) => f.id === font) ? font! : "";
  const set = (v: string) => onChange((p) => ({ ...p, font: isFont(v) ? v : null }));
  const chosen = options.find((f) => f.id === value);
  return (
    <>
      <SelectInput label="Fuente" value={value} onChange={set} onReset={value ? () => set("") : undefined}
        options={[{ value: "", label: `Original: ${ORIGINAL_FONT[base]}` }, ...options.map((f) => ({ value: f.id, label: f.label }))]}
        hint={!chosen ? undefined : chosen.bundled ? "Es una fuente libre. Va incluida en el theme." : "Se usa la del equipo de cada visitante. Si no la tiene, se muestra una parecida."} />
      <details className="help">
        <summary>¿Quiere usar otra fuente?</summary>
        <p>Se agrega a mano en el theme descargado, antes de instalarlo. Verifique que la licencia de la fuente permita publicarla en un sitio web.</p>
        <ol>
          <li>Descomprima el ZIP y copie la fuente, en formato <code>.woff2</code>, en <code>lareferencia-dspace-theme/assets/fonts/</code>. Si la carpeta no existe, créela.</li>
          <li>Al final de <code>styles/_custom_css.scss</code>, agregue:<pre>{FACE}</pre>Para la negrita, repita el bloque con su archivo y <code>font-weight: 700</code>.</li>
          <li>Al final de <code>styles/_custom_sass.scss</code>, agregue:<pre>{"$font-family-sans-serif: 'Mi fuente', Arial, sans-serif;"}</pre></li>
        </ol>
        <p>Estos cambios no se ven aquí ni se recuperan con «Abrir ZIP»: hay que repetirlos en cada theme que descargue.</p>
      </details>
    </>
  );
}
