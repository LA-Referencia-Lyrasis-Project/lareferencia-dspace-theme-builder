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

/** Selector de color + texto: el texto permite pegar un código; el selector solo se sincroniza si es #rrggbb. */
export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="input">
      <label htmlFor={id}>{label}</label>
      <div className="color">
        <input type="color" aria-label={`${label}: selector`} value={HEX.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
        <input id={id} type="text" className="mono" value={value} aria-invalid={!HEX.test(value) || undefined} onChange={(e) => onChange(e.target.value.trim())} />
      </div>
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
