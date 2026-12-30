import { useId } from "react";
import { HEX } from "../model/colors";

interface TextProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  multiline?: boolean;
  required?: boolean;
  placeholder?: string;
  invalid?: boolean;
  list?: string;
  mono?: boolean;
}

export function Text({ label, value, onChange, hint, multiline, required, placeholder, invalid, list, mono }: TextProps) {
  const id = useId();
  const common = {
    id, value, placeholder, list,
    "aria-invalid": invalid || undefined,
    "aria-describedby": hint ? `${id}-h` : undefined,
    className: mono ? "mono" : undefined,
  };
  return (
    <div className="input">
      <label htmlFor={id}>{label}{required && <span className="req" aria-label="obligatorio"> *</span>}</label>
      {multiline
        ? <textarea rows={2} {...common} onChange={(e) => onChange(e.target.value)} />
        : <input type="text" {...common} onChange={(e) => onChange(e.target.value)} spellCheck={!mono} />}
      {hint && <small id={`${id}-h`}>{hint}</small>}
    </div>
  );
}

interface ColorProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  error?: string;
  warning?: string;
  /** Presente solo si el color cambió respecto del estilo base. */
  onReset?: () => void;
}

/** Selector de color + texto: el texto permite pegar un código; el selector solo se sincroniza si es #rrggbb. */
export function ColorInput({ label, value, onChange, hint, error, warning, onReset }: ColorProps) {
  const id = useId();
  const described = [hint && `${id}-h`, (error || warning) && `${id}-m`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="input">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
        {onReset && <button type="button" className="link small" aria-label={`Volver al original: ${label}`} onClick={onReset}>Volver al original</button>}
      </div>
      <div className="color">
        <input type="color" aria-label={`${label}: selector`} value={HEX.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
        <input id={id} type="text" className="mono" value={value} aria-invalid={!!error || undefined} aria-describedby={described} spellCheck={false} onChange={(e) => onChange(e.target.value.trim())} />
      </div>
      {hint && <small id={`${id}-h`}>{hint}</small>}
      {error ? <small id={`${id}-m`} className="field-error">{error}</small> : warning && <small id={`${id}-m`} className="field-warning">{warning}</small>}
    </div>
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}
