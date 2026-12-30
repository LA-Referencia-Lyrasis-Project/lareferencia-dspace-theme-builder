# Constructor de themes de LA Referencia para DSpace 10

Aplicación web estática para personalizar el [theme de LA Referencia](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme) y ver el resultado antes de instalarlo. Todo ocurre en el navegador: no hay servidor ni cuentas.

**En desarrollo.** Por ahora permite elegir el estilo base (LA Referencia o DSpace), cambiar el logo y su tamaño, el favicon, los textos en cuatro idiomas, el enlace del pie, la tipografía y los colores (con aviso de contraste bajo) y ver el resultado en una imitación de cinco páginas (portada, búsqueda, ítem, comunidades e ingreso), en escritorio y móvil. El trabajo se guarda solo en el navegador (IndexedDB). **Descargar theme** genera un ZIP con el theme personalizado y **Abrir ZIP** lo vuelve a cargar para seguir editando.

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

## Licencia

[AGPL-3.0](LICENSE). Los archivos de `vendor/` conservan sus licencias. Open Sans, Source Sans 3 y Noto Serif provienen de `@fontsource-variable` y tienen licencia OFL, que se copia al ZIP junto con la fuente. El ZIP, los controles y la validación de imágenes provienen de `lareferencia-dspace-docker-yml-generator` (commit `0ede24a`).
