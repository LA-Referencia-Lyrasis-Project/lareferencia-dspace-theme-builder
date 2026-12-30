import type { Project } from "../model/project";
import { FOOTER_URL, LANGS, MAX_TEXT, TEXTS, baseTexts, effectiveText, isLink, isText, missingLangs, withText, type Lang, type TextKey } from "../model/texts";
import { SelectInput, TextInput } from "./inputs";

interface Props { project: Project; onChange: (update: (p: Project) => Project) => void; lang: Lang; onLang: (l: Lang) => void }

export function TextControls({ project, onChange, lang, onLang }: Props) {
  const { base, texts, footerUrl, logo } = project;
  const set = (langs: Lang[], key: TextKey, value: string | undefined) =>
    onChange((p) => ({ ...p, texts: langs.reduce((t, l) => withText(t, l, key, value), p.texts) }));

  return (
    <>
      <SelectInput label="Idioma de los textos" value={lang} options={LANGS.map((l) => ({ value: l.id, label: l.label }))} onChange={(v) => onLang(v as Lang)}
        hint="Cambia estos campos y su texto en la vista previa." />
      {TEXTS.filter((t) => (t.bases as readonly string[]).includes(base)).map(({ key, label }) => {
        const typed = texts[lang]?.[key];
        const missing = missingLangs(key, texts);
        const names = LANGS.filter((l) => missing.includes(l.id)).map((l) => l.label).join(", ");
        const staleAlt = key === "lareferencia.header.logo-alt" && logo && !missing.length && typed === undefined;
        return (
          <TextInput key={key} label={label} lang={lang} maxLength={MAX_TEXT} value={typed ?? baseTexts(base, lang)[key]}
            onChange={(v) => set([lang], key, v)} onReset={typed === undefined ? undefined : () => set([lang], key, undefined)}
            hint={key === "lareferencia.header.logo-alt" ? "Lo leen los lectores de pantalla. Suele ser el nombre de la institución." : undefined}
            error={typed !== undefined && !isText(typed) ? "Está vacío o tiene caracteres no admitidos: se usará el original." : undefined}
            warning={staleAlt ? "Cambió el logo: revise este texto."
              : missing.length > 0 && <>Sin cambiar en: {names}. {!missing.includes(lang) && (
                <button type="button" className="link small" onClick={() => set(missing, key, effectiveText(base, lang, key, texts))}>Usar este texto también ahí</button>
              )}</>} />
        );
      })}
      {base === "lareferencia" && (
        <TextInput label="Dirección del enlace del pie" value={footerUrl ?? FOOTER_URL} onChange={(v) => onChange((p) => ({ ...p, footerUrl: v.trim() }))}
          onReset={footerUrl === null ? undefined : () => onChange((p) => ({ ...p, footerUrl: null }))} hint="Es la misma en todos los idiomas."
          error={footerUrl !== null && !isLink(footerUrl) ? "Debe empezar con https://, http:// o /, sin espacios ni comillas." : undefined} />
      )}
      <p className="muted small">Si en DSpace ya hay noticias de portada cargadas (<code>dspace.cms.home-news</code>), se muestran en lugar del título y el subtítulo.</p>
    </>
  );
}
