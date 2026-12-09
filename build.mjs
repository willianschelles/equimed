#!/usr/bin/env node
// Static site generator for equimedpr.com.br. Zero dependencies: Node >= 20.
// Reads content/*.json, renders src/templates, writes dist/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { layout } from './src/templates/layout.mjs';
import * as pages from './src/templates/pages.mjs';
import { imageSize, familyUrl, productUrl, brandUrl } from './src/templates/helpers.mjs';

const root = dirname(fileURLToPath(import.meta.url));
// BASE_PATH="/equimed" rewrites root-relative links for a GitHub Pages *project* preview URL.
// Leave empty (default) for the real domain. Canonical/sitemap always use site.url.
const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const withBase = (html) =>
  basePath
    ? html
        .replace(/(href|src|url)="\/(?!\/)/g, `$1="${basePath}/`)
        .replace(/content="0; url=\//g, `content="0; url=${basePath}/`)
        .replace(/ srcset="([^"]*)"/g, (_, v) => ` srcset="${v.replace(/(^|,\s*)\//g, `$1${basePath}/`)}"`)
    : html;
const out = join(root, 'dist');
const json = (f) => JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));

const site = json('site.json');
const { products } = json('catalog.json');
const families = json('families.json');
const brands = json('brands.json');
const services = json('services.json');
const articles = json('articles.json');
const copy = json('pages.json');
const credits = json('credits.json');

// Index images once so templates can emit width/height (avoids layout shift).
const images = {};
for (const dir of readdirSync(join(root, 'src/assets/img'))) {
  for (const f of readdirSync(join(root, 'src/assets/img', dir))) {
    const p = join(root, 'src/assets/img', dir, f);
    if (statSync(p).isFile() && /\.(webp|png)$/.test(f)) images[`/assets/img/${dir}/${f}`] = imageSize(readFileSync(p));
  }
}

const logoSvg = readFileSync(join(root, 'src/assets/img/site/logo.svg'), 'utf8')
  .replace(/<\?xml[^>]*>\s*/, '')
  .replace('<svg ', '<svg class="brand__logo" role="img" aria-label="EquimedPR" ');

// Resolve relations.
for (const f of families) f.products = products.filter((p) => p.family === f.slug);
for (const p of products) {
  p.familyRef = families.find((f) => f.slug === p.family);
  if (!p.familyRef) throw new Error(`Product ${p.slug}: unknown family ${p.family}`);
  p.brandRef = p.brandSlug ? brands.find((b) => b.slug === p.brandSlug) : null;
  if (p.brandSlug && !p.brandRef) throw new Error(`Product ${p.slug}: unknown brand ${p.brandSlug}`);
  if (p.image && !images[`/assets/img/products/${p.image}.webp`]) throw new Error(`Product ${p.slug}: missing image ${p.image}`);
}
for (const b of brands) for (const s of b.families) if (!families.find((f) => f.slug === s)) throw new Error(`Brand ${b.slug}: unknown family ${s}`);
for (const a of articles) for (const s of a.families) if (!families.find((f) => f.slug === s)) throw new Error(`Article ${a.slug}: unknown family ${s}`);

// CSS: Tailwind v4 standalone CLI (tools/setup-tailwind.sh). It scans src/templates for utility classes.
const tailwind = process.env.TAILWIND_BIN ?? join(root, 'tools/bin/tailwindcss');
if (!existsSync(tailwind)) {
  console.error('Tailwind CLI não encontrado. Rode: tools/setup-tailwind.sh (ou npm run setup).');
  process.exit(1);
}
const cssOut = join(root, '.cache/main.css');
mkdirSync(dirname(cssOut), { recursive: true });
execFileSync(tailwind, ['-i', join(root, 'src/styles/main.css'), '-o', cssOut, '--minify'], { stdio: ['ignore', 'ignore', 'inherit'] });

// Content hashes for cache busting: GitHub Pages serves assets with max-age=600, so the URL must change on every edit.
const hash = (p) => createHash('sha1').update(readFileSync(p)).digest('hex').slice(0, 8);
const assetVersion = { css: hash(cssOut), js: hash(join(root, 'src/scripts/main.js')) };
const ctx = { site, products, families, brands, services, articles, copy, credits, images, logoSvg, assetVersion, buildDate: new Date().toISOString().slice(0, 10) };

// Page registry: path -> rendered page descriptor.
const registry = [];
const add = (path, page, { priority = 0.5, changefreq = 'monthly', sitemap = true } = {}) =>
  registry.push({ path, page, priority, changefreq, sitemap });

add('/', pages.home(ctx), { priority: 1.0, changefreq: 'weekly' });
add('/manutencao/', pages.maintenance(ctx), { priority: 0.9 });
for (const f of families) if (f.maintenance) add(`/manutencao/${f.slug}/`, pages.maintenanceFamily(ctx, f), { priority: 0.8 });
for (const l of services.manutencao.landings) {
  if (families.some((f) => f.slug === l.slug)) throw new Error(`Maintenance landing ${l.slug}: clashes with a family page`);
  add(`/manutencao/${l.slug}/`, pages.maintenanceLanding(ctx, l), { priority: 0.8 });
}
add('/locacao/', pages.rental(ctx), { priority: 0.9 });
for (const l of services.locacao.landings) add(`/locacao/${l.slug}/`, pages.rentalLanding(ctx, l), { priority: 0.8 });
add('/venda/', pages.sales(ctx), { priority: 0.9 });
add('/eletronica/', pages.software(ctx), { priority: 0.9 });
add('/equipamentos/', pages.equipment(ctx), { priority: 0.8 });
for (const f of families) add(familyUrl(f), pages.family(ctx, f), { priority: 0.7 });
for (const p of products) add(productUrl(p), pages.product(ctx, p), { priority: 0.6 });
add('/marcas/', pages.brandsPage(ctx), { priority: 0.7 });
for (const b of brands) add(`/marcas/${b.slug}/`, pages.brand(ctx, b), { priority: b.focus ? 0.8 : 0.5 });
add('/conteudo/', pages.articles(ctx), { priority: 0.7, changefreq: 'weekly' });
for (const a of articles) add(`/conteudo/${a.slug}/`, pages.article(ctx, a), { priority: 0.6 });
add('/sobre/', pages.about(ctx), { priority: 0.6 });
add('/contato/', pages.contact(ctx), { priority: 0.9 });
add('/privacidade/', pages.privacy(ctx), { priority: 0.2, changefreq: 'yearly' });
add('/404.html', pages.notFound(ctx), { sitemap: false });

// Redirect stubs preserve the addresses of the previous Django site and of the first preview.
const fam = (slug) => families.find((f) => f.slug === slug);
const redirects = {
  '/about': ['/sobre/', 'Sobre a EquimedPR'],
  '/brands': ['/marcas/', 'Marcas atendidas'],
  '/contact': ['/contato/', 'Contato e orçamento'],
  '/our-services': ['/manutencao/', 'Manutenção'],
  '/speciality/Vendas': ['/venda/', 'Venda'],
  '/speciality/Vendas/Insufladores': [familyUrl(fam('insufladores')), 'Insufladores'],
  '/speciality/Artroscopia': ['/equipamentos/', 'Equipamentos'],
  '/speciality/Artroscopia/Acessórios': [familyUrl(fam('acessorios-de-video')), 'Acessórios de vídeo'],
  '/speciality/Artroscopia/Artrobomba': [familyUrl(fam('artrobombas')), 'Artrobombas'],
  '/speciality/Artroscopia/Instrumentos': ['/equipamentos/', 'Equipamentos'],
  '/speciality/Laparoscopia': [familyUrl(fam('insufladores')), 'Insufladores'],
  '/speciality/Laparoscopia/Insufladores': [familyUrl(fam('insufladores')), 'Insufladores'],
  '/speciality/Ortopedia - Trauma': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/speciality/Ortopedia - Trauma/Perfuradores': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/speciality/Ortopedia - Trauma/Serras': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/speciality/Ortopedia - Trauma/Carregadores': [familyUrl(fam('baterias-e-carregadores')), 'Baterias e carregadores'],
  '/speciality/Vídeo-Cirurgia': ['/equipamentos/', 'Equipamentos'],
  '/speciality/Vídeo-Cirurgia/Câmeras de Vídeo': [familyUrl(fam('cameras-de-video')), 'Câmeras de vídeo'],
  '/speciality/Vídeo-Cirurgia/Fonte de Luz': [familyUrl(fam('fontes-de-luz')), 'Fontes de luz'],
  '/speciality/Vídeo-Cirurgia/Monitores de Vídeo': [familyUrl(fam('monitores-cirurgicos')), 'Monitores cirúrgicos'],
  '/products/STAHL Access': ['/equipamentos/', 'Equipamentos'],
  '/products/STAHL caixa de esterilização  para instrumentos': ['/equipamentos/', 'Equipamentos'],
  '/products/STAHL Acessórios de limpeza': ['/equipamentos/', 'Equipamentos'],
  // In the old database but never linked on the old site (no category); covered in case an address was shared.
  '/products/Cabo de fibra óptica': [productUrl(products.find((p) => p.slug === 'stahl-cabo-de-fibra-optica')), 'Cabo de fibra óptica para fonte de luz'],
  '/products/Lâmpadas PE300BF': [productUrl(products.find((p) => p.slug === 'lampadas-p3300bf')), 'Lâmpadas xenon e HTI P3300BF'],
  '/servicos': ['/manutencao/', 'Manutenção'],
  '/servicos/manutencao': ['/manutencao/', 'Manutenção'],
  '/servicos/locacao': ['/locacao/', 'Locação'],
  '/servicos/venda': ['/venda/', 'Venda'],
  '/especialidades': ['/equipamentos/', 'Equipamentos'],
  '/especialidades/video-cirurgia': ['/equipamentos/', 'Equipamentos'],
  '/especialidades/video-cirurgia/cameras-de-video': [familyUrl(fam('cameras-de-video')), 'Câmeras de vídeo'],
  '/especialidades/video-cirurgia/monitores-de-video': [familyUrl(fam('monitores-cirurgicos')), 'Monitores cirúrgicos'],
  '/especialidades/video-cirurgia/fonte-de-luz': [familyUrl(fam('fontes-de-luz')), 'Fontes de luz'],
  '/especialidades/artroscopia': [familyUrl(fam('artrobombas')), 'Artrobombas'],
  '/especialidades/artroscopia/artrobomba': [familyUrl(fam('artrobombas')), 'Artrobombas'],
  '/especialidades/artroscopia/acessorios': [familyUrl(fam('acessorios-de-video')), 'Acessórios de vídeo'],
  '/especialidades/artroscopia/instrumentos': ['/equipamentos/', 'Equipamentos'],
  '/especialidades/laparoscopia': [familyUrl(fam('insufladores')), 'Insufladores'],
  '/especialidades/laparoscopia/insufladores': [familyUrl(fam('insufladores')), 'Insufladores'],
  '/especialidades/ortopedia-trauma': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/especialidades/ortopedia-trauma/perfuradores': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/especialidades/ortopedia-trauma/serras': [familyUrl(fam('perfuradores-e-serras')), 'Perfuradores e serras'],
  '/especialidades/ortopedia-trauma/carregadores': [familyUrl(fam('baterias-e-carregadores')), 'Baterias e carregadores'],
};
redirects['/software'] = ['/eletronica/', 'Eletrônica'];   // renamed 17/11: the solution is electronics, software is part of it
redirects['/produtos/stryker-camera-1488hd'] = ['/produtos/stryker-camera-1288hd/', 'Câmera de vídeo Stryker 1288 HD'];   // renamed 09/11: the unit is a 1288 HD
for (const b of brands) if (b.legacyName) redirects[`/brands/${b.legacyName}`] = [brandUrl(b), b.name];
for (const p of products) if (p.legacyName) redirects[`/products/${p.legacyName}`] = [productUrl(p), p.name];
// HTML stubs (meta refresh) work on any static host. Names with a double quote (two NDS monitors) cannot be file names on
// every platform, so those get only the real 301 in _redirects below.
for (const [from, [to, name]] of Object.entries(redirects)) if (!from.includes('"')) add(`${from}/`, pages.redirect(ctx, to, name), { sitemap: false });

// Emit.
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const { path, page } of registry) {
  const file = path.endsWith('.html') ? join(out, path) : join(out, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, withBase(layout(ctx, { ...page, path })));
}

cpSync(join(root, 'src/assets'), join(out, 'assets'), { recursive: true });
// Browsers and Google also ask for /favicon.ico at the root, whatever the page declares.
cpSync(join(root, 'src/assets/img/site/favicon.ico'), join(out, 'favicon.ico'));
writeFileSync(join(out, 'assets/site.webmanifest'), withBase(readFileSync(join(root, 'src/assets/site.webmanifest'), 'utf8')).replace(/"start_url": "\/"/, `"start_url": "${basePath || '/'}"`));
mkdirSync(join(out, 'assets/css'), { recursive: true });
cpSync(cssOut, join(out, 'assets/css/main.css'));
cpSync(join(root, 'src/scripts'), join(out, 'assets/js'), { recursive: true });

const urls = registry.filter((r) => r.sitemap);
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (r) =>
          `  <url><loc>${site.url}${r.path}</loc><lastmod>${ctx.buildDate}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority.toFixed(1)}</priority></url>`,
      )
      .join('\n') +
    `\n</urlset>\n`,
);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
// CNAME binds GitHub Pages to the custom domain. Keep publishCname=false until the DNS points here,
// otherwise the *.github.io preview redirects to the old host.
if (site.publishCname) writeFileSync(join(out, 'CNAME'), new URL(site.url).host + '\n');
writeFileSync(join(out, '.nojekyll'), '');
// Real 301s for hosts that read a _redirects file (Cloudflare). Sources are percent-encoded as browsers send them
// (spaces, accents, quotes); each old address is listed with and without the trailing slash.
// The first line keeps the Search Console file at 200: Cloudflare otherwise answers /x.html with a 307 to /x.
// The old site was verified two ways, and both stay: the meta tag (googleSiteVerification, in the layout) and this
// HTML file (googleVerificationFile).
const verification = site.googleVerificationFile;
// Any other address under an old Django route (an internal search, or a category, brand or product the crawl never
// saw) lands on the closest section instead of a 404. Splat rules go last: Cloudflare applies the top-most match, so
// every exact rule above still wins.
const oldRouteFallbacks = [
  ['/speciality', '/equipamentos/'],
  ['/speciality/', '/equipamentos/'],
  ['/email', '/contato/'],
  ['/email/', '/contato/'],
  ['/speciality/*', '/equipamentos/'],
  ['/products/*', '/equipamentos/'],
  ['/search/*', '/equipamentos/'],
  ['/brands/*', '/marcas/'],
];
if (!basePath)
  writeFileSync(
    join(out, '_redirects'),
    [
      `/${verification}.html /${verification} 200`,
      ...Object.entries(redirects).flatMap(([from, [to]]) => [`${encodeURI(from)} ${to} 301`, `${encodeURI(from)}/ ${to} 301`]),
      ...oldRouteFallbacks.map(([from, to]) => `${from} ${to} 301`),
    ].join('\n') + '\n',
  );
// Cloudflare: the *.workers.dev test address serves the same pages as the domain, so it carries noindex;
// .assetsignore keeps the GitHub Pages marker out of the upload (_redirects and _headers are never served).
if (!basePath) {
  writeFileSync(
    join(out, '_headers'),
    [
      'https://:version.:subdomain.workers.dev/*',
      '  X-Robots-Tag: noindex',
      '',
      '/*',
      '  X-Content-Type-Options: nosniff',
      '  Referrer-Policy: strict-origin-when-cross-origin',
      '  X-Frame-Options: SAMEORIGIN',
      // HSTS: after the first visit the browser goes straight to https for a year, without the http hop.
      '  Strict-Transport-Security: max-age=31536000',
      '',
    ].join('\n'),
  );
  writeFileSync(join(out, '.assetsignore'), '.nojekyll\n');
}
writeFileSync(join(out, `${verification}.html`), `google-site-verification: ${verification}.html\n`);

console.log(`Built ${registry.length} pages into dist/ (${urls.length} in sitemap, ${registry.length - urls.length - 1} redirects)${basePath ? ` with BASE_PATH=${basePath}` : ''}.`);
