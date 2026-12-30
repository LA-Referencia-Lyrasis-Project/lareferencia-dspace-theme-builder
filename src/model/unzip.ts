// Lectura de ZIP sin dependencias. El archivo viene de afuera: todo se comprueba y tiene límites.
import { crc32 } from "./zip";

export const ZIP_LIMITS = { bytes: 20 * 1024 * 1024, entries: 1000 };

const damaged = () => new Error("El ZIP está dañado o no es un ZIP.");

/** Lee el índice. Cada archivo se extrae solo cuando se pide, con un tamaño máximo. */
export function openZip(b: Uint8Array) {
  if (b.length > ZIP_LIMITS.bytes) throw new Error(`El ZIP supera los ${ZIP_LIMITS.bytes / 1024 / 1024} MB.`);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const index = new Map<string, { method: number; crc: number; packed: number; size: number; offset: number }>();
  try {
    let end = b.length - 22;
    const stop = Math.max(0, end - 0xffff);
    while (end >= stop && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < stop) throw damaged();
    const count = v.getUint16(end + 10, true);
    if (count > ZIP_LIMITS.entries) throw new Error(`El ZIP tiene más de ${ZIP_LIMITS.entries} archivos.`);
    let at = v.getUint32(end + 16, true);
    for (let i = 0; i < count; i++) {
      if (v.getUint32(at, true) !== 0x02014b50) throw damaged();
      const [nameLength, extra, comment] = [28, 30, 32].map((o) => v.getUint16(at + o, true));
      const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nameLength));
      if (index.has(name)) throw damaged();
      // Cifrado: método 99 lo rechaza la extracción.
      index.set(name, {
        method: v.getUint16(at + 8, true) & 1 ? 99 : v.getUint16(at + 10, true),
        crc: v.getUint32(at + 16, true), packed: v.getUint32(at + 20, true), size: v.getUint32(at + 24, true), offset: v.getUint32(at + 42, true),
      });
      at += 46 + nameLength + extra + comment;
    }
  } catch (e) {
    throw e instanceof RangeError ? damaged() : e;
  }

  return {
    names: [...index.keys()],
    async read(name: string, max: number): Promise<Uint8Array | null> {
      const e = index.get(name);
      if (!e) return null;
      if (e.size > max) throw new Error(`${name} supera el tamaño permitido.`);
      if (e.offset + 30 > b.length || v.getUint32(e.offset, true) !== 0x04034b50) throw damaged();
      const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
      if (start + e.packed > b.length) throw damaged();
      const packed = b.slice(start, start + e.packed);
      if (e.method !== 0 && e.method !== 8) throw new Error("El ZIP usa cifrado o una compresión no admitida.");
      const data = e.method === 0 ? packed : await inflate(packed, e.size);
      if (data.length !== e.size || crc32(data) !== e.crc) throw damaged();
      return data;
    },
  };
}

/** Descomprime y se detiene si sale más de lo declarado, sin llegar a ocupar la memoria. */
async function inflate(packed: Uint8Array, size: number): Promise<Uint8Array> {
  const out = new Uint8Array(size);
  let n = 0;
  const reader = new Blob([packed as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return out.subarray(0, n);
      if (n + value.length > size) { void reader.cancel().catch(() => {}); throw damaged(); }
      out.set(value, n);
      n += value.length;
    }
  } catch {
    throw damaged();
  }
}
