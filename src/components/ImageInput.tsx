import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { IMAGE_RULES, MIME, checkImage, readImage, squareCrop, type ImageSlot, type ThemeImage } from "../model/images";

interface Props {
  label: string;
  slot: ImageSlot;
  value: ThemeImage | null;
  /** Imagen del estilo base, que se usa si no se elige otra. */
  original: string;
  onChange: (r: ThemeImage | null) => void;
}

/** URL local para previsualizar los bytes subidos (la CSP admite blob: en img-src). */
export function useObjectUrl(r: ThemeImage | null): string | null {
  const [made, setMade] = useState<{ data: Uint8Array; url: string } | null>(null);
  useEffect(() => {
    if (!r) return;
    const u = URL.createObjectURL(new Blob([r.data as BlobPart], { type: MIME[r.kind] }));
    setMade({ data: r.data, url: u });
    return () => URL.revokeObjectURL(u);
  }, [r?.data, r?.kind]);
  // Justo después de cambiar de imagen, la URL guardada es la de la anterior y ya no sirve.
  return r && made?.data === r.data ? made.url : null;
}

/** Los encabezados pueden ser válidos y el resto del archivo no: se comprueba que el navegador pueda mostrarla. */
async function assertDecodes(image: ThemeImage) {
  const url = URL.createObjectURL(new Blob([image.data as BlobPart], { type: MIME[image.kind] }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
  } catch {
    throw new Error("La imagen está dañada o incompleta.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Recorta un PNG casi cuadrado. Devuelve null si no hace falta o si es claramente rectangular. */
async function cropToSquare(data: Uint8Array, slot: ImageSlot): Promise<{ data: Uint8Array; notice: string } | null> {
  if (!IMAGE_RULES[slot].square) return null;
  const { width, height } = readImage(data, slot);
  const crop = squareCrop(width, height);
  if (!crop) return null;
  const bitmap = await createImageBitmap(new Blob([data as BlobPart], { type: MIME.png })).catch(() => { throw new Error("La imagen está dañada o incompleta."); });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = crop.size;
  canvas.getContext("2d")!.drawImage(bitmap, -crop.x, -crop.y);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, MIME.png));
  if (!blob) throw new Error("No se pudo recortar la imagen.");
  return { data: new Uint8Array(await blob.arrayBuffer()), notice: `Se recortó de ${width}×${height} a ${crop.size}×${crop.size} para que sea cuadrada.` };
}

export function ImageInput({ label, slot, value, original, onChange }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const preview = useObjectUrl(value);
  const rule = IMAGE_RULES[slot];

  async function take(file: File | undefined) {
    if (!file) return;
    setError(null);
    setNotice(null);
    if (file.size > rule.max) { setError(`Pesa ${Math.round(file.size / 1024)} KB; el máximo es ${rule.max / 1024} KB.`); return; }
    const original = new Uint8Array(await file.arrayBuffer());
    try {
      const cropped = await cropToSquare(original, slot);
      const data = cropped?.data ?? original;
      const image = { ...checkImage(data, slot), data };
      await assertDecodes(image);
      onChange(image);
      setNotice(cropped?.notice ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function onDrop(e: DragEvent) {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    take(e.dataTransfer.files[0]);
  }

  return (
    <div className="input">
      <label htmlFor={id}>{label}</label>
      <div
        className={`image-input ${over ? "over" : ""} ${value ? "has-image" : ""}`}
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); e.stopPropagation(); setOver(true); } }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <div className={`thumb thumb-${slot}`} aria-hidden="true">
          <img src={preview ?? original} alt="" />
        </div>
        <div className="image-meta">
          <small>{value ? `${value.kind.toUpperCase()} ${Math.round(value.width)}×${Math.round(value.height)}, ${Math.ceil(value.data.length / 1024)} KB` : rule.hint}</small>
          <div className="image-actions">
            <input ref={input} id={id} type="file" hidden accept={rule.kinds.map((k) => MIME[k]).join(",")}
              onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="sec small" onClick={() => input.current?.click()}>{value ? "Reemplazar…" : "Elegir imagen…"}</button>
            {value && <button type="button" className="link small" onClick={() => { setError(null); setNotice(null); onChange(null); }}>Volver a la original</button>}
            <span className="muted small">o arrástrela aquí</span>
          </div>
          {notice && <p className="small" role="status">{notice}</p>}
          {error && <p className="error small" role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}
