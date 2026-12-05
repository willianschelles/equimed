# equimedpr.com.br

Site institucional da **EquimedPR** (EquimedPR Soluções Médicas Ltda., Curitiba, PR): assistência técnica independente multimarcas. Versão 2 (2026): site estático,
HTML e CSS puros, sem frameworks nem dependências de runtime. Substitui o app Django/Heroku de 2018.

- Produção: https://www.equimedpr.com.br (Cloudflare Workers, publicado pelo workflow `Deploy (Cloudflare)`)
- Edição de conteúdo sem programar: [docs/CONTENT-EDITING.md](docs/CONTENT-EDITING.md)

## Linguagem visual (v4, out/2026)

Direção "D" escolhida no canvas de design (https://claude.ai/artifact/VfobQgVQyrFSoBJKpTHKgD): foto em tela cheia e
tipografia editorial (IBM Plex Sans + Mono), com blocos escuros trabalhados (navy #0A121A, petróleo #12324A),
cards arredondados e destaque laranja. Seções alternam claro e escuro. Referências: Intuitive, CMR Surgical,
Butterfly, ConMed.

CSS: **Tailwind CSS v4** via CLI standalone (binário, sem npm). `tools/setup-tailwind.sh` baixa a versão fixada
para `tools/bin/` (ignorado pelo git); o build gera `dist/assets/css/main.css` minificado. Tokens ficam em
`@theme` e os componentes em `@layer components` de `src/styles/main.css`; utilitários podem ser usados direto
nos templates.

## Como funciona

```
content/         <- TODO o conteúdo editável (JSON): site, pages, services, families, brands, catalog, articles
src/templates/   <- templates (JS puro, template literals): layout + páginas
src/styles/      <- main.css (cascade layers, custom properties, container queries, light-dark)
src/scripts/     <- main.js (progressive enhancement: consentimento + GA4/Meta, eventos de lead, formulário -> WhatsApp/e-mail)
src/assets/      <- imagens WebP (produtos, fotos de ambiente), fontes woff2 (IBM Plex Sans/Mono), logo SVG, favicon, OG image
build.mjs        <- gerador estático (Node >= 20, zero dependências) -> dist/
tools/           <- seo-audit.mjs (robô), link-audit.mjs (cada link leva ao produto/marca/família certos), verify-deploy.mjs (confere o site publicado), serve.mjs (preview), optimize-images.sh, clean-product-photos.py
wrangler.jsonc   <- configuração do Worker na Cloudflare (só arquivos estáticos)
.github/         <- deploy-cloudflare (produção), deploy (preview no GitHub Pages até a virada), ci (PR), seo-monitor (mensal)
```

```sh
npm run dev          # build + preview em http://localhost:8787
npm run check        # build + auditoria SEO + auditoria de links do build (falha se houver erro)
npm run check:seo:live   # auditoria do site no ar + PageSpeed Insights
npm run check:deploy     # redirects antigos, 404, robots, sitemap e domínio do site no ar (requer BASE_PATH= npm run build)
```

Não há `npm install`. Antes do primeiro build, rode `npm run setup` (baixa o Tailwind standalone). O Lighthouse CI roda via `npx` apenas no CI.

## Publicação

Push na branch `main` → workflow **Deploy (Cloudflare)**: build do domínio real, auditoria de SEO (bloqueia o
deploy se houver erro ou atenção) e publicação no Worker `equimedpr` da Cloudflare. Os secrets
`CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` habilitam a publicação; sem eles, o workflow só faz o build e a
auditoria.

O build sem `BASE_PATH` gera também `dist/_redirects` (301 dos endereços do site antigo) e `dist/_headers`.

Até a virada do domínio, o workflow **Deploy** continua publicando o preview em
`https://willianschelles.github.io/equimed/` (com `noindex`). Roteiro completo da virada Heroku → Cloudflare
(ordem segura, verificação, desligamento do Heroku): [docs/DNS-CUTOVER.md](docs/DNS-CUTOVER.md).

## Futuro backend

Todo conteúdo vem de `content/*.json`. Quando houver banco de dados, basta trocar a origem dos dados em
`build.mjs` (ou servir os mesmos templates do lado do servidor). Os templates e o CSS não mudam.
