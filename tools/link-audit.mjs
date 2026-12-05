#!/usr/bin/env node
/**
 * Deep link audit of the production build (`BASE_PATH= npm run build` first). Zero dependencies (Node >= 20).
 * Beyond "the link exists" (seo-audit.mjs), it checks that each link leads to the RIGHT place:
 * - every internal link, asset, anchor and JSON-LD URL exists; no internal link goes through an old-site redirect;
 * - the product, brand or family behind a link matches its text, and a product card shows that product's own photo;
 * - family, brand, Venda and Locação pages list only their own products; product pages link their own family and brand;
 * - every product, family and brand page is linked from somewhere.
 *   node tools/link-audit.mjs        # exit 1 on any finding
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const repo = new URL('..', import.meta.url).pathname;
const dist = join(repo, 'dist');
const J = (f) => JSON.parse(readFileSync(join(repo, 'content', f), 'utf8'));
const site = J('site.json');
const { products } = J('catalog.json');
const famRaw = J('families.json');
const families = Array.isArray(famRaw) ? famRaw : famRaw.families;
const brRaw = J('brands.json');
const brands = Array.isArray(brRaw) ? brRaw : brRaw.brands;
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const famBy = Object.fromEntries(families.map((f) => [f.slug, f]));
const brandBy = Object.fromEntries(brands.map((b) => [b.slug, b]));

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
const pathOf = (f) => f.slice(dist.length).replace(/index\.html$/, '');
const pages = {}, stubs = {};
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  const p = decodeURI(pathOf(f));
  const refresh = html.match(/http-equiv="refresh" content="0; ?url=([^"]+)"/i);
  if (refresh) stubs[p] = refresh[1]; else pages[p] = html;
}
const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const norm = (s) => strip(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const issues = [];
const issue = (kind, page, detail) => issues.push({ kind, page, detail });
const resolveInternal = (href) => {
  let u = href.startsWith(site.url) ? href.slice(site.url.length) || '/' : href;
  if (!u.startsWith('/')) return null;
  const [pathPart, hash] = u.split('#');
  const path = decodeURI(pathPart.split('?')[0]);
  return { path, hash };
};
const exists = (path) => {
  if (pages[path] !== undefined) return 'page';
  if (stubs[path] !== undefined) return 'stub';
  const f = join(dist, path);
  if (existsSync(f) && statSync(f).isFile()) return 'file';
  if (!path.endsWith('/') && (pages[path + '/'] !== undefined)) return 'noslash';
  return null;
};
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

let linkCount = 0;
const inbound = {};
for (const [page, html] of Object.entries(pages)) {
  // 1. Anchors.
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1], inner = m[2];
    const href = (attrs.match(/href="([^"]*)"/) || [])[1];
    if (href === undefined) continue;
    linkCount++;
    if (/^(https?:)?\/\//.test(href) && !href.startsWith(site.url)) continue; // external: checked separately
    if (/^(mailto|tel|https:\/\/wa\.me)/.test(href)) continue;
    if (href.startsWith('#')) { if (href.length > 1 && !ids(html).has(href.slice(1))) issue('anchor-missing', page, href); continue; }
    const r = resolveInternal(href);
    if (!r) { issue('href-odd', page, href); continue; }
    const kind = exists(r.path);
    if (!kind) { issue('broken', page, `${href} (texto: "${strip(inner).slice(0, 60)}")`); continue; }
    if (kind === 'stub') issue('links-to-redirect', page, `${href} → ${stubs[r.path]}`);
    if (kind === 'noslash') issue('missing-trailing-slash', page, href);
    if (r.hash) { const target = pages[r.path] ?? pages[r.path + '/']; if (target && !ids(target).has(r.hash)) issue('anchor-missing', page, href); }
    (inbound[r.path] ??= new Set()).add(page);
    const text = norm(inner + ' ' + ((attrs.match(/aria-label="([^"]*)"/) || [])[1] || ''));
    // 2. Right target behind the text.
    let mm;
    if ((mm = r.path.match(/^\/produtos\/([^/]+)\/$/))) {
      const p = bySlug[mm[1]];
      if (!p) { issue('product-unknown', page, href); continue; }
      const words = text.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['ver', 'veja', 'saiba', 'mais', 'sobre'].includes(w));
      const nameWords = new Set(norm(p.name).split(/[^a-z0-9]+/));
      const generic = words.length > 0 && words.every((w) => nameWords.has(w));
      if (text && !generic && !text.includes(norm(p.name)) && !(p.model && text.includes(norm(p.model)))) issue('product-text-mismatch', page, `${href} com texto "${strip(inner).slice(0, 80)}"`);
      const imgs = [...inner.matchAll(/(?:src|srcset)="([^"]+)"/g)].flatMap((x) => x[1].split(',').map((u) => u.trim().split(' ')[0]));
      for (const src of imgs) if (src.includes('/assets/img/products/') && !src.includes(`/products/${p.image}`)) issue('card-image-mismatch', page, `${href} mostra ${src}`);
      if (!p.image && imgs.some((s) => s.includes('/assets/img/products/'))) issue('card-image-mismatch', page, `${href} sem foto no catálogo mas card com imagem`);
    } else if ((mm = r.path.match(/^\/marcas\/([^/]+)\/$/))) {
      const b = brandBy[mm[1]];
      if (!b) issue('brand-unknown', page, href);
      else if (text && !text.includes(norm(b.name)) && !text.includes(norm(b.shortName || b.name))) issue('brand-text-mismatch', page, `${href} com texto "${strip(inner).slice(0, 80)}"`);
    } else if ((mm = r.path.match(/^\/(equipamentos|manutencao)\/([^/]+)\/$/))) {
      const f = famBy[mm[2]];
      if (!f && mm[1] === 'equipamentos') issue('family-unknown', page, href);
      // Contextual links ("Defeitos comuns e o que fazemos") are judged by where they sit, not by their text.
      const ctxFam = (page.match(/^\/(?:equipamentos|manutencao)\/([^/]+)\/$/) || [])[1] ?? bySlug[(page.match(/^\/produtos\/([^/]+)\/$/) || [])[1]]?.family;
      const inMain = html.indexOf(m[0]) > html.indexOf('<main') && html.indexOf(m[0]) < html.indexOf('</main>');
      if (f && ctxFam && inMain && /defeitos|o que fazemos|manutenção d|ver equipamentos|ver todos/.test(text)) {
        if (mm[2] !== ctxFam) issue('context-family-mismatch', page, `${href} deveria ser da família ${ctxFam}`);
      } else if (f && text) {
        const names = [f.name, f.shortName, f.slug.replace(/-/g, ' ')].filter(Boolean).map(norm);
        const words = norm(f.shortName || f.name).split(' ').filter((w) => w.length > 4);
        if (!names.some((n) => text.includes(n)) && !words.some((w) => text.includes(w))) issue('family-text-mismatch', page, `${href} com texto "${strip(inner).slice(0, 80)}"`);
      }
    }
  }
  // 3. Images, stylesheets, scripts, preloads, social image.
  const assetRefs = [
    ...[...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|mailto:|tel:|#)/.test(u) || u.startsWith(site.url)),
    ...[...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(' ')[0])),
    ...[...html.matchAll(/<meta (?:property|name)="(?:og:image|twitter:image)" content="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const u of new Set(assetRefs)) {
    if (!/\.(webp|png|jpg|svg|ico|css|js|woff2|webmanifest|xml)(\?|$)/.test(u)) continue;
    const r = resolveInternal(u);
    if (r && !exists(r.path)) issue('asset-missing', page, u);
  }
  // 4. JSON-LD internal URLs.
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const urls = [...m[1].matchAll(/"(https:\/\/www\.equimedpr\.com\.br[^"#]*)(#[^"]*)?"/g)].map((x) => x[1]);
    for (const u of urls) { const r = resolveInternal(u); if (r && !/\.(webp|png|jpg|svg)$/.test(r.path) && exists(r.path) !== 'page') issue('jsonld-url', page, `${u} (${exists(r.path) ?? 'não existe'})`); else if (r && !exists(r.path)) issue('jsonld-asset', page, u); }
  }
  // 5. Membership: family, brand and service pages list only their own products.
  const cards = [...html.matchAll(/<a class="card__link" href="\/produtos\/([^/]+)\/">/g)].map((m) => bySlug[m[1]]).filter(Boolean);
  let mm;
  if ((mm = page.match(/^\/(equipamentos|manutencao)\/([^/]+)\/$/)) && famBy[mm[2]]) {
    for (const p of cards) if (p.family !== mm[2]) issue('wrong-family-listing', page, `${p.slug} é da família ${p.family}`);
  }
  if ((mm = page.match(/^\/marcas\/([^/]+)\/$/))) {
    for (const p of cards) if (p.brandSlug !== mm[1]) issue('wrong-brand-listing', page, `${p.slug} é da marca ${p.brandSlug || '(sem marca)'}`);
  }
  if ((mm = page.match(/^\/(venda|locacao)\/$/))) {
    for (const p of cards) if (!p.services.includes(mm[1])) issue('wrong-service-listing', page, `${p.slug} não tem ${mm[1]}`);
  }
  if ((mm = page.match(/^\/(locacao|manutencao)\/([^/]+)\/$/)) && !famBy[mm[2]]) {
    for (const p of cards) if (!p.services.includes(mm[1])) issue('wrong-service-listing', page, `${p.slug} não tem ${mm[1]}`);
  }
}

// 6. Product pages: breadcrumb family and brand links point to the product's own family and brand; own image.
for (const p of products) {
  const page = `/produtos/${p.slug}/`;
  const html = pages[page];
  if (!html) { issue('product-page-missing', page, p.name); continue; }
  const crumbs = (html.match(/<nav[^>]*breadcrumb[\s\S]*?<\/nav>/i) || [''])[0];
  const famLinks = [...crumbs.matchAll(/href="\/equipamentos\/([^/]+)\/"/g)].map((m) => m[1]);
  if (!famLinks.includes(p.family)) issue('product-breadcrumb', page, `família no breadcrumb: ${famLinks.join(',') || 'nenhuma'}; esperado ${p.family}`);
  const h1 = strip((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || ['', ''])[1]);
  if (norm(h1) !== norm(p.name)) issue('product-h1', page, `H1 "${h1}" ≠ "${p.name}"`);
  if (p.brandSlug) {
    const brandLinks = [...html.matchAll(/href="\/marcas\/([^/]+)\/"/g)].map((m) => m[1]);
    const wrong = brandLinks.filter((b) => b !== p.brandSlug);
    if (!brandLinks.includes(p.brandSlug)) issue('product-brand-link', page, `não linka /marcas/${p.brandSlug}/`);
    if (wrong.length) issue('product-other-brand-links', page, [...new Set(wrong)].join(', '));
  }
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  const heroImg = (main.match(/src="([^"]*\/assets\/img\/products\/[^"]+)"/) || [])[1];
  if (p.image && (!heroImg || !heroImg.includes(`/products/${p.image}`))) issue('product-page-image', page, `primeira imagem ${heroImg || 'nenhuma'}; esperado ${p.image}`);
  if (!inbound[page]) issue('orphan', page, 'nenhuma página linka este produto');
}
for (const f of families) for (const base of ['/equipamentos/', '/manutencao/']) {
  if (base === '/manutencao/' && !f.products?.length && !products.some((p) => p.family === f.slug && p.services.includes('manutencao'))) continue;
  const page = `${base}${f.slug}/`;
  if (pages[page] === undefined) issue('family-page-missing', page, f.name);
  else if (!inbound[page]) issue('orphan', page, 'nenhuma página linka esta família');
}
for (const b of brands) { const page = `/marcas/${b.slug}/`; if (pages[page] === undefined) issue('brand-page-missing', page, b.name); else if (!inbound[page]) issue('orphan', page, 'nenhuma página linka esta marca'); }

// 7. Catalog data: every product's family, brand and image exist.
for (const p of products) {
  if (!famBy[p.family]) issue('catalog-family', p.slug, p.family);
  if (p.brandSlug && !brandBy[p.brandSlug]) issue('catalog-brand', p.slug, p.brandSlug);
  if (p.image && !existsSync(join(repo, 'src/assets/img/products', `${p.image}.webp`))) issue('catalog-image', p.slug, p.image);
}

const counts = {};
for (const i of issues) counts[i.kind] = (counts[i.kind] || 0) + 1;
console.log(`${Object.keys(pages).length} páginas, ${Object.keys(stubs).length} redirects, ${linkCount} links verificados`);
console.log(counts);
const seen = new Set();
for (const i of issues) { const k = `${i.kind}|${i.detail}`; if (seen.has(k)) continue; seen.add(k); console.log(`[${i.kind}] ${i.page} :: ${i.detail}`); }
process.exit(issues.length ? 1 : 0);
