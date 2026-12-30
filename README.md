# Constructor de themes de LA Referencia para DSpace 10

Aplicación web estática para personalizar el [theme de LA Referencia](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme) y ver el resultado antes de instalarlo. Todo ocurre en el navegador: no hay servidor ni cuentas.

**En desarrollo.** Por ahora permite elegir el estilo base (LA Referencia o DSpace), cambiar cinco colores y verlos en una muestra. Todavía no exporta el theme.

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
- `src/model/`: colores, imágenes y ZIP.
- `src/components/`: controles y vista previa.
- `vendor/`: copia del theme y de los estilos de DSpace 10.0. No se edita a mano; `vendor/sources.json` indica el commit y las versiones de origen.

Para actualizar `vendor/`, con el theme en el commit deseado y `npm ci` ya ejecutado en `dspace-angular`:

```bash
node scripts/vendor.mjs --dspace <ruta a dspace-angular> --theme <ruta al theme>
```

## Licencia

[AGPL-3.0](LICENSE). Los archivos de `vendor/` conservan sus licencias. El ZIP, los controles y la validación de imágenes provienen de `lareferencia-dspace-docker-yml-generator` (commit `0ede24a`).
