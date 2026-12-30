# Tema da LA Referencia para DSpace Angular 10

Este tema personaliza o cabeçalho, a navegação, o rodapé, o favicon e o banner da página inicial.

[English](README.md) · [Español](README.es.md)

## Instalação standalone no DSpace Angular

Na raiz da sua cópia do `dspace-angular`, use a versão do Node.js exigida pelo `package.json` e execute os comandos abaixo.

```bash
npm ci
cd src/themes
git clone https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme.git
cd lareferencia-dspace-theme
./install.sh
```

Mantenha o nome da pasta `lareferencia-dspace-theme`, pois o instalador e as URLs dos recursos usam esse nome. O instalador registra os componentes e a folha de estilos do tema, incorpora as traduções aos catálogos correspondentes do DSpace e define o tema padrão e o favicon nos arquivos YAML em `config/`. Ele preserva os temas associados a rotas específicas e cria `config/config.yml` se a configuração base ainda não existir.

Volte à raiz do DSpace Angular e inicie o frontend em modo de desenvolvimento.

```bash
cd ../../..
npm run start:dev
```

Para compilar em modo de produção, execute `npm run build:prod` na raiz do DSpace Angular.

## Instalação com lareferencia-dspace-docker

Na sua cópia do [lareferencia-dspace-docker](https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-docker), configure o repositório do tema no `.env`.

```dotenv
DSPACE_FRONTEND_THEME_REPO=https://github.com/LA-Referencia-Lyrasis-Project/lareferencia-dspace-theme.git
```

Se usar um fork, mantenha o nome `lareferencia-dspace-theme` e os arquivos do tema na raiz do repositório.

Na raiz do projeto Docker, execute os comandos abaixo. O instalador do tema exige Python 3.9 ou superior na máquina host.

```bash
./dspace.sh apply-theme
./dspace.sh rebuild frontend
```

Execute `apply-theme` uma única vez para clonar o tema no projeto Docker, copiá-lo para `dspace-angular/src/themes/` e registrá-lo no frontend. O comando `rebuild frontend` recompila o frontend e recria o contêiner com o tema local e suas traduções.

## Usar o estilo base do DSpace

O tema usa por padrão o estilo da LA Referencia. [`variants/dspace/`](variants/dspace/) contém os arquivos que o alteram para o estilo do DSpace. Antes de executar `install.sh` ou `apply-theme` e de fazer personalizações, copie-os sobre o tema a partir da pasta raiz. Os arquivos com o mesmo nome são sobrescritos.

```bash
cp -r variants/dspace/. .
```

A foto do banner é de [@inspiredimages](https://www.pexels.com/@inspiredimages), sob a [licença do Pexels](https://www.pexels.com/license/). A fonte Nunito é incluída sob a [SIL Open Font License](variants/dspace/assets/fonts/OFL-Nunito.txt).

## Customização do tema

Após instalar ou aplicar o tema, faça as alterações em `dspace-angular/src/themes/lareferencia-dspace-theme/` dentro da cópia do DSpace Angular em uso.

- **Standalone** — Edite o tema local em `dspace-angular/src/themes/lareferencia-dspace-theme/`. Recompile o dspace-angular e reinicie o servidor frontend.
- **Docker** — Edite o tema local em `lareferencia-dspace-docker/dspace-angular/src/themes/lareferencia-dspace-theme/` e execute `./dspace.sh rebuild frontend` na raiz do projeto Docker.

Os caminhos de recursos e estilos abaixo são relativos à pasta local do tema.

### Favicon

Substitua o [`favicon.ico`](assets/images/favicons/favicon.ico) em `assets/images/favicons/`. Se trocar o formato para `favicon.png` ou `favicon.svg` após a instalação, atualize os atributos `href` e `type` do favicon na seção `headTags` do tema na configuração YAML ativa do DSpace Angular.

### Logo

Substitua o [`logo.png`](assets/images/logo.png) em `assets/images/`. Em [`theme-config.ts`](custom/theme-config.ts), ajuste `logo.width` e `logo.height` às dimensões originais da imagem. Se mudar o nome ou o formato do arquivo, atualize `logo.src` no mesmo arquivo. Defina o texto alternativo com a chave `lareferencia.header.logo-alt` dos catálogos de idioma. Para alterar o tamanho exibido, defina a altura com `--lareferencia-logo-height` em [`_custom_css.scss`](styles/_custom_css.scss), por exemplo `72px`. A largura segue as proporções da imagem, até um limite, e o cabeçalho cresce se o logo não couber.

### Link do rodapé

Defina o endereço com `footer.url` em [`theme-config.ts`](custom/theme-config.ts) e o texto com a chave `lareferencia.footer.link-text` dos catálogos de idioma.

### Textos

Na instalação standalone, edite os catálogos de idioma JSON5 em `dspace-angular/src/assets/i18n/`. Com Docker, edite os catálogos do tema em [`assets/i18n/`](assets/i18n/), que são incorporados durante o build do frontend. O tema inclui `en.json5`, `es.json5`, `pt-BR.json5` e `pt-PT.json5`.

- `lareferencia.header.logo-alt` define o texto alternativo do logo.
- `lareferencia.footer.link-text` define o texto do link do rodapé.
- `lareferencia.home-news.title` define o título do banner da página inicial.
- `lareferencia.home-news.subtitle` define o texto abaixo do título do banner.

Se o DSpace tiver notícias da página inicial configuradas em `dspace.cms.home-news` para o idioma atual, esse conteúdo tem prioridade. Edite as notícias configuradas para alterar o que os visitantes veem nesse idioma.

### Tipografia

Para alterar a fonte, defina `$font-family-sans-serif` em [`_custom_sass.scss`](styles/_custom_sass.scss) com a família tipográfica e as fontes alternativas desejadas. Recompile o frontend para aplicar a alteração.

### Cores

Defina as variáveis que quiser alterar em [`_custom_sass.scss`](styles/_custom_sass.scss). Esses valores têm prioridade sobre os do tema.

| Variável | Valor do tema | Onde é usada |
| --- | --- | --- |
| `$primary` | `#3a5182` | Botões e selos primários e fundo do banner da página inicial |
| `$secondary` | `#04799c` | Botões e selos secundários |
| `$highlight` | `#04bab8` | Borda inferior da barra de navegação |
| `$success` | `#148c72` | Fundo dos selos de sucesso e de acesso aberto |
| `$info` | `#1e6f90` | Botões e selos informativos |
| `$link-color` | `#205081` | Links gerais |
| `$ds-breadcrumb-link-color` | `$link-color` | Links da trilha de navegação |
| `$footer-background-color` | `#43515f` | Fundo do rodapé |

As declarações comentadas em [`_theme_sass_variable_overrides.scss`](styles/_theme_sass_variable_overrides.scss) mostram os valores padrão do Bootstrap e do DSpace que o tema herda, que também podem ser personalizados. Para mudar a cor do texto do banner da página inicial, defina `--lareferencia-home-news-color` em [`_custom_css.scss`](styles/_custom_css.scss).
