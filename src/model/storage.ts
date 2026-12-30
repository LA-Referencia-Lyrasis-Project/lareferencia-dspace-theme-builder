import { validColors } from "./colors";
import { parseProject, type Project } from "./project";

// IndexedDB y no localStorage: hay que guardar imágenes.
const STORE = "projects";
const KEY = "current";
let opening: Promise<IDBDatabase> | null = null;
let ready: IDBDatabase | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("lareferencia-theme-builder", 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => {
      // Si el navegador cierra la base (por ejemplo, al borrar los datos del sitio), se vuelve a abrir.
      req.result.onclose = () => { opening = ready = null; };
      ready = req.result;
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => { opening = null; throw e; });
  return opening;
}

export async function loadProject(): Promise<Project | null> {
  const db = await open();
  const raw = await new Promise<unknown>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return raw === undefined ? null : parseProject(raw);
}

export async function saveProject(p: Project): Promise<void> {
  // Con la base ya abierta no se espera nada: al cerrar la página, lo que quede para después no se ejecuta.
  const db = ready ?? await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ ...p, colors: validColors(p.colors) }, KEY);
    tx.commit();
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
