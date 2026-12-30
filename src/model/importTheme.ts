import { COLORS } from "./colors";
import { IMAGE_RULES, type ImageKind, type ImageSlot } from "./images";
import { PROJECT_FILE, PROJECT_FORMAT, PROJECT_VERSION, THEME_FOLDER, imagePath, parseProject, type Project } from "./project";
import { openZip } from "./unzip";

export interface Opened { project: Project; /** Lo que el ZIP traía y no se pudo recuperar. */ skipped: string[] }

/** Lee solo el archivo de proyecto y las imágenes. El resto del ZIP se ignora: el theme se regenera desde la base. */
export async function readThemeZip(bytes: Uint8Array): Promise<Opened> {
  const zip = openZip(bytes);
  // Al volver a comprimir una carpeta suele quedar un nivel de más.
  const found = zip.names.filter((n) => n === PROJECT_FILE || (n.endsWith(`/${PROJECT_FILE}`) && n.split("/").length === 2));
  if (found.length !== 1) throw new Error(`No es un ZIP de este sitio: falta ${PROJECT_FILE}.`);
  const root = found[0].slice(0, -PROJECT_FILE.length);

  let raw: Record<string, unknown>;
  const text = new TextDecoder().decode((await zip.read(found[0], 64 * 1024))!);
  try { raw = JSON.parse(text); } catch { throw new Error(`${PROJECT_FILE} está dañado.`); }
  if (raw?.format !== PROJECT_FORMAT || !Number.isInteger(raw.version)) throw new Error(`${PROJECT_FILE} no es de este sitio.`);
  if ((raw.version as number) > PROJECT_VERSION) throw new Error("El ZIP se hizo con una versión más nueva de este sitio. Recargue la página e intente otra vez.");
  if (raw.base !== "lareferencia" && raw.base !== "dspace") throw new Error(`${PROJECT_FILE} indica un estilo base desconocido.`);

  const skipped: string[] = [];
  const image = async (slot: ImageSlot) => {
    const kind = raw[slot] as ImageKind | null | undefined;
    if (kind == null || !IMAGE_RULES[slot].kinds.includes(kind)) return null;
    const data = await zip.read(`${root}${THEME_FOLDER}/${imagePath(slot, kind)}`, IMAGE_RULES[slot].max).catch(() => null);
    return data && { data };
  };
  const project = parseProject({ base: raw.base, colors: raw.colors, logo: await image("logo"), favicon: await image("favicon") });

  for (const slot of ["logo", "favicon"] as const) if (raw[slot] != null && !project[slot]) skipped.push(slot);
  const colors = raw.colors && typeof raw.colors === "object" ? Object.keys(raw.colors) : [];
  for (const name of colors) if (!Object.hasOwn(project.colors, name)) {
    skipped.push(`color ${COLORS.find((c) => c.name === name)?.label ?? name.slice(0, 40)}`);
  }
  return { project, skipped };
}
