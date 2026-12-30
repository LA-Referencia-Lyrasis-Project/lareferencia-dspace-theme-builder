import { useId, type ReactNode } from "react";
import { HEX } from "../model/colors";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  warning?: ReactNode;
  /** Presente solo si el valor cambió respecto del estilo base. */
  onReset?: () => void;
}
interface ControlProps { id: string; "aria-describedby"?: string; "aria-invalid"?: true }

function Field({ label, hint, error, warning, onReset, children }: FieldProps & { children: (p: ControlProps) => ReactNode }) {
  const id = useId();
  const described = [hint && `${id}-h`, (error || warning) && `${id}-m`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="input">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
        {onReset && <button type="button" className="link small" aria-label={`Volver al original: ${label}`} onClick={onReset}>Volver al original</button>}
      </div>
      {children({ id, "aria-describedby": described, "aria-invalid": error ? true : undefined })}
      {hint && <small id={`${id}-h`}>{hint}</small>}
      {error ? <small id={`${id}-m`} className="field-error">{error}</small> : warning && <small id={`${id}-m`} className="field-warning">{warning}</small>}
    </div>
  );
}

interface ValueProps extends FieldProps { value: string; onChange: (v: string) => void }

/** Selector de color + texto: el texto permite pegar un código; el selector solo se sincroniza si es #rrggbb. */
export function ColorInput({ value, onChange, ...field }: ValueProps) {
  return (
    <Field {...field}>
      {(p) => (
        <div className="color">
          <input type="color" aria-label={`${field.label}: selector`} value={HEX.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
          <input {...p} type="text" className="mono" value={value} spellCheck={false} onChange={(e) => onChange(e.target.value.trim())} />
        </div>
      )}
    </Field>
  );
}

export function TextInput({ value, onChange, lang, maxLength, ...field }: ValueProps & { lang?: string; maxLength?: number }) {
  return (
    <Field {...field}>
      {(p) => <input {...p} type="text" value={value} lang={lang} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

export function RangeInput({ value, onChange, min, max, unit, ...field }: FieldProps & { value: number; onChange: (v: number) => void; min: number; max: number; unit: string }) {
  return (
    <Field {...field}>
      {(p) => (
        <div className="range">
          <input {...p} type="range" min={min} max={max} value={value} aria-valuetext={`${value} ${unit}`} onChange={(e) => onChange(e.target.valueAsNumber)} />
          <span className="small" aria-hidden="true">{value} {unit}</span>
        </div>
      )}
    </Field>
  );
}

export function SelectInput({ value, onChange, options, ...field }: ValueProps & { options: { value: string; label: string }[] }) {
  return (
    <Field {...field}>
      {(p) => <select {...p} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
    </Field>
  );
}
