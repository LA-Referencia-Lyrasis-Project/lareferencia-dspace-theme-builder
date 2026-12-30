# Constructor de themes de LA Referencia para DSpace 10

Aplicación web estática para personalizar el [theme de LA Referencia](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme) y ver el resultado antes de instalarlo. Todo ocurre en el navegador: no hay servidor ni cuentas.

**En desarrollo.** Por ahora permite elegir el estilo base (LA Referencia o DSpace), cambiar el logo y su tamaño, el favicon, los textos en cuatro idiomas, el enlace del pie, la tipografía y los colores (con aviso de contraste bajo) y ver el resultado en una imitación de cinco páginas (portada, búsqueda, ítem, comunidades e ingreso), en escritorio y móvil. El trabajo se guarda solo en el navegador (IndexedDB). **Descargar theme** genera un ZIP con el theme personalizado y **Abrir ZIP** lo vuelve a cargar para seguir editando.

## Relación con el theme

Este proyecto va de la mano de [`lareferencia-dspace-theme`](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme): el theme es lo que se instala en DSpace y el constructor genera versiones personalizadas de él. No funcionan por separado:

- `vendor/` contiene una copia del theme en un commit concreto, anotado en `vendor/sources.json`. De ahí salen la vista previa y el ZIP.
- Un cambio en el theme no llega solo al constructor: hay que actualizar `vendor/` y, si cambió el HTML o el SCSS de un componente, volver a capturar las páginas (ver [Estructura](#estructura)).
- Los archivos editables del theme son los que escribe el constructor. Si allá cambian de nombre, de lugar o de formato, hay que adaptar `src/model/`.

## Prueba rápida con Docker

No hace falta instalar Node.js. Desde la carpeta del proyecto:

```bash
docker run --rm -it -u "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$PWD":/app -w /app -p 127.0.0.1:5173:5173 \
  node:22-alpine sh -c "npm ci && npm run dev -- --host"
```

Abrir <http://localhost:5173>. Se detiene con `Ctrl+C` y el contenedor se borra solo. Es el servidor de desarrollo: sirve para probar, no para publicar el sitio.

## Desarrollo

Requiere Node.js 22.

```bash
npm ci
npm run dev      # desarrollo
npm run check    # tipos y tests
npm run build    # genera dist/
```

## Estructura

- `src/sass/`: compila el SCSS real del theme en un worker.
- `src/model/`: colores, imágenes, proyecto, guardado local y ZIP.
- `src/model/exportTheme.ts` y `LEEME.txt`: arman el ZIP a partir de `vendor/`.
- `src/model/importTheme.ts` y `unzip.ts`: leen del ZIP solo `theme-project.json` y las imágenes, con validación y límites.
- `src/components/`: controles y vista previa.
- `src/preview/`: páginas capturadas de un DSpace 10 real, con datos ficticios. No se editan a mano.
- `vendor/`: copia del theme y de los estilos de DSpace 10.0. No se edita a mano; `vendor/sources.json` indica el commit y las versiones de origen.

Para actualizar `vendor/`, con el theme en el commit deseado y `npm ci` ya ejecutado en `dspace-angular`:

```bash
node scripts/vendor.mjs --dspace <ruta a dspace-angular> --theme <ruta al theme>
```

Para volver a capturar las páginas hace falta un DSpace 10 con el theme instalado, cinco comunidades de primer nivel (la primera, con tres colecciones) y cinco ítems. `--item` es el UUID de uno con miniatura, un archivo y sin tipo de entidad. El script reemplaza los datos del sitio por otros ficticios y falla si queda alguno real. Se repite para cada estilo base:

```bash
google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir="$(mktemp -d)" about:blank
node scripts/capture.mjs --base lareferencia --url <URL del DSpace> --item <UUID>
```

El script reemplaza los datos del sitio por otros ficticios antes de guardar.

## Pendientes

- Versión del constructor en inglés y en portugués. Hoy la interfaz está solo en español.
- Versión de la documentación en inglés y en portugués.

## Licencia

[AGPL-3.0](LICENSE). Los archivos de `vendor/` conservan sus licencias. Open Sans, Source Sans 3 y Noto Serif provienen de `@fontsource-variable` y tienen licencia OFL, que se copia al ZIP junto con la fuente. El ZIP, los controles y la validación de imágenes provienen de `lareferencia-dspace-docker-yml-generator` (commit `0ede24a`).
