# LA Referencia theme for DSpace Angular 10

This theme customizes the header, navigation, footer, favicon, and homepage banner.

[Español](README.es.md) · [Português (Brasil)](README.pt-BR.md)

## Install in a standalone DSpace Angular checkout

From the root of your `dspace-angular` checkout, use the Node.js version required by its `package.json` and run the commands below.

```bash
npm ci
cd src/themes
git clone https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme.git
cd lareferencia-dspace-theme
./install.sh
```

Keep the directory name `lareferencia-dspace-theme` because the installer and asset URLs use it. The installer registers the theme's components and stylesheet, merges translations into the matching DSpace catalogs, and sets the default theme and favicon in the YAML files under `config/`. It preserves route-specific themes and creates `config/config.yml` if the checkout has no base config.

Return to the DSpace Angular root and start the development frontend.

```bash
cd ../../..
npm run start:dev
```

For a production build, run `npm run build:prod` from the DSpace Angular root.

## Install with lareferencia-dspace-docker

In your [lareferencia-dspace-docker](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-docker) checkout, set the theme repository in `.env`.

```dotenv
DSPACE_FRONTEND_THEME_REPO=https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme.git
```

If you use a fork, keep the repository name `lareferencia-dspace-theme` and the theme files at its root.

From the Docker project root, run the following commands. The theme installer requires Python 3.9 or later on the host.

```bash
./dspace.sh apply-theme
./dspace.sh rebuild frontend
```

Run `apply-theme` once to clone the theme into the Docker project, copy it into `dspace-angular/src/themes/`, and register it in the frontend. The `rebuild frontend` command rebuilds and recreates the frontend container with the local theme and its translations.

## Use the DSpace base style

The theme uses the LA Referencia style by default. [`variants/dspace/`](variants/dspace/) contains the files that change it to the DSpace style. Before running `install.sh` or `apply-theme` and before making customizations, copy them over the theme from its root folder. This overwrites the files with the same name.

```bash
cp -r variants/dspace/. .
```

The banner photo is by [@inspiredimages](https://www.pexels.com/@inspiredimages) under the [Pexels License](https://www.pexels.com/license/). The Nunito font is included under the [SIL Open Font License](variants/dspace/assets/fonts/OFL-Nunito.txt).

## Customize the theme

After installing or applying the theme, make your changes in `dspace-angular/src/themes/lareferencia-dspace-theme/` within the DSpace Angular checkout being used.

- **Standalone** — Edit the local theme in `dspace-angular/src/themes/lareferencia-dspace-theme/`. Rebuild the dspace-angular and restart the frontend server.
- **Docker** — Edit the local theme in `lareferencia-dspace-docker/dspace-angular/src/themes/lareferencia-dspace-theme/` and run `./dspace.sh rebuild frontend` from the Docker project root.

The asset and style paths below are relative to your local theme directory.

### Favicon

Replace [`favicon.ico`](assets/images/favicons/favicon.ico) in `assets/images/favicons/`. If you switch to `favicon.png` or `favicon.svg` after installation, update the favicon's `href` and `type` under the theme's `headTags` in the active DSpace Angular YAML config.

### Logo

Replace [`logo.png`](assets/images/logo.png) in `assets/images/`. In [`theme-config.ts`](custom/theme-config.ts), set `logo.width` and `logo.height` to the image's intrinsic dimensions. If you change the filename or format, update `logo.src` in the same file. Set the alternative text with the `lareferencia.header.logo-alt` key in the language catalogs. To change the displayed size, set its height with `--lareferencia-logo-height` in [`_custom_css.scss`](styles/_custom_css.scss), for example `72px`. The width follows the image's proportions, up to a limit, and the header grows if the logo does not fit.

### Footer link

Set the address with `footer.url` in [`theme-config.ts`](custom/theme-config.ts) and the text with the `lareferencia.footer.link-text` key in the language catalogs.

### Texts

For a standalone installation, edit the JSON5 language catalogs in `dspace-angular/src/assets/i18n/`. For Docker, edit the theme's catalogs in [`assets/i18n/`](assets/i18n/), which are merged during the frontend build. The theme includes `en.json5`, `es.json5`, `pt-BR.json5`, and `pt-PT.json5`.

- `lareferencia.header.logo-alt` sets the logo's alternative text.
- `lareferencia.footer.link-text` sets the footer link text.
- `lareferencia.home-news.title` sets the homepage banner title.
- `lareferencia.home-news.subtitle` sets the text below the homepage banner title.

If DSpace has homepage news configured through `dspace.cms.home-news` for the current language, that content takes precedence. Edit the configured homepage news to change what visitors see in that language.

### Typography

To change the font, define `$font-family-sans-serif` in [`_custom_sass.scss`](styles/_custom_sass.scss) with the desired font family and fallback fonts. Rebuild the frontend to apply the change.

### Colors

Define the variables you want to change in [`_custom_sass.scss`](styles/_custom_sass.scss). Values set there take precedence over the theme's.

| Variable | Theme value | Where it is used |
| --- | --- | --- |
| `$primary` | `#3a5182` | Primary buttons and badges and homepage banner background |
| `$secondary` | `#04799c` | Secondary buttons and badges |
| `$highlight` | `#04bab8` | Border below the navigation bar |
| `$success` | `#148c72` | Success and Open Access badge backgrounds |
| `$info` | `#1e6f90` | Info buttons and badges |
| `$link-color` | `#205081` | Standard links |
| `$ds-breadcrumb-link-color` | `$link-color` | Breadcrumb links |
| `$footer-background-color` | `#43515f` | Footer background |

The commented declarations in [`_theme_sass_variable_overrides.scss`](styles/_theme_sass_variable_overrides.scss) show the Bootstrap and DSpace defaults inherited by the theme, which you can also override. For the homepage banner text color, set `--lareferencia-home-news-color` in [`_custom_css.scss`](styles/_custom_css.scss).
