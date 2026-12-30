import { COLORS, HEX, effectiveColor, type BaseStyle, type ColorName } from "../model/colors";
import { MIN_CONTRAST, contrastWarnings } from "../model/contrast";
import { LOGO_MIN, chosenLogoHeight, defaultLogoHeight, maxLogoHeight } from "../model/logoSize";
import type { Project } from "../model/project";
import type { Lang } from "../model/texts";
import { baseImages } from "../preview/assets";
import { ImageInput } from "./ImageInput";
import { FontControls } from "./FontControls";
import { ColorInput, RangeInput } from "./inputs";
import { TextControls } from "./TextControls";

const BASES: { id: BaseStyle; label: string }[] = [
  { id: "lareferencia", label: "LA Referencia" },
  { id: "dspace", label: "DSpace" },
];
const ratioText = (n: number) => (Math.floor(n * 10) / 10).toLocaleString("es", { minimumFractionDigits: 1 });

interface Props { project: Project; onChange: (update: (p: Project) => Project) => void; lang: Lang; onLang: (l: Lang) => void }

export function Controls({ project, onChange, lang, onLang }: Props) {
  const { base, colors, logo, favicon } = project;
  const warnings = contrastWarnings(base, colors);
  const originals = baseImages(base);
  const logoHeight = chosenLogoHeight(project);
  const setLogoHeight = (v: number | null) => onChange((p) => ({ ...p, logoHeight: v }));

  const setColor = (name: ColorName, value: string | undefined) => onChange((p) => {
    const next = { ...p.colors };
    if (value === undefined) delete next[name]; else next[name] = value;
    return { ...p, colors: next };
  });

  const color = ({ name, label, hint }: (typeof COLORS)[number]) => {
    const w = warnings[name], typed = colors[name];
    return (
      <ColorInput key={name} label={label} hint={hint} value={typed ?? effectiveColor(name, base, colors)}
        error={typed !== undefined && !HEX.test(typed) ? "Escriba un código de seis cifras, por ejemplo #3a5182." : undefined}
        warning={w && `Contraste bajo con ${w.against}: ${ratioText(w.ratio)}. Se recomienda ${ratioText(MIN_CONTRAST)} o más.`}
        onChange={(v) => setColor(name, v)} onReset={typed === undefined ? undefined : () => setColor(name, undefined)} />
    );
  };
  const advanced = COLORS.filter((c) => "advanced" in c);
  const hiddenWarnings = advanced.filter((c) => warnings[c.name]).length;

  return (
    <section className="card controls" aria-label="Personalización">
      <fieldset>
        <legend>Estilo base</legend>
        <div className="inline">
          {BASES.map((b) => (
            <label key={b.id} className="check"><input type="radio" name="base" checked={base === b.id} onChange={() => onChange((p) => ({ ...p, base: b.id }))} /> {b.label}</label>
          ))}
        </div>
      </fieldset>

      <h2>Imágenes</h2>
      <ImageInput label="Logo" slot="logo" value={logo} original={originals.logo} onChange={(v) => onChange((p) => ({ ...p, logo: v }))} />
      <RangeInput label="Alto del logo" unit="px" min={LOGO_MIN} max={maxLogoHeight(project)} value={logoHeight ?? defaultLogoHeight(project)}
        hint="El encabezado crece si hace falta. En pantallas chicas, un logo ancho se ve más bajo."
        onChange={setLogoHeight} onReset={logoHeight === null ? undefined : () => setLogoHeight(null)} />
      <ImageInput label="Favicon (ícono de la pestaña)" slot="favicon" value={favicon} original={originals.favicon} onChange={(v) => onChange((p) => ({ ...p, favicon: v }))} />

      <h2>Textos</h2>
      <TextControls project={project} onChange={onChange} lang={lang} onLang={onLang} />

      <h2>Tipografía</h2>
      <FontControls project={project} onChange={onChange} />

      <h2>Colores</h2>
      {COLORS.filter((c) => !("advanced" in c)).map(color)}
      <details>
        <summary>Colores avanzados{hiddenWarnings > 0 && <span className="tag warn-tag">{hiddenWarnings} {hiddenWarnings === 1 ? "aviso" : "avisos"}</span>}</summary>
        {advanced.map(color)}
      </details>
    </section>
  );
}
