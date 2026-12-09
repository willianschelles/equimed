#!/usr/bin/env node
/**
 * Checks a deployed copy of the site from the outside: old-site 301s, 404, robots, sitemap, headers and, on the
 * real domain, the apex -> www and http -> https redirects. Zero dependencies (Node >= 20).
 *
 *   BASE_PATH= npm run build                                  # writes dist/_redirects, the list of old addresses
 *   node tools/verify-deploy.mjs --site https://equimedpr.<account>.workers.dev   # before the domain switch
 *   node tools/verify-deploy.mjs                              # the real domain (content/site.json "url")
 *
 * Page content (titles, canonical, structured data) is covered by `npm run check:seo:live`; this script covers what
 * the host does. Exit code 1 on any failure.
 */
import { readFileSync, existsSync } from 'node:fs';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const site = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));
const base = (arg('site') ?? site.url).replace(/\/$/, '');
const host = new URL(base).host;
const realHost = new URL(site.url).host; // www.equimedpr.com.br
const isPreview = host.endsWith('.workers.dev');
const redirectsFile = new URL('../dist/_redirects', import.meta.url);
if (!existsSync(redirectsFile)) {
  console.error('dist/_redirects não existe. Rode antes: BASE_PATH= npm run build');
  process.exit(2);
}

const failures = [];
let passed = 0;
const check = (ok, what, detail = '') => (ok ? passed++ : failures.push(`${what}${detail ? `: ${detail}` : ''}`));
// Never throws: a network error comes back as a response whose status says what went wrong.
const get = (url) =>
  fetch(url, { redirect: 'manual', headers: { 'user-agent': 'equimedpr-verify-deploy' } }).catch((e) => ({
    status: `erro de rede (${e.cause?.code ?? e.message})`,
    headers: new Headers(),
    text: async () => '',
  }));
const same = (location, from, to) => location && new URL(location, from).href === new URL(to, from).href;

// Runs fn over items with a few requests in flight, so the host is not hammered.
async function pool(items, fn, size = 8) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await fn(queue.shift()); }));
}

// 1. Every old-site address answers 301 straight to its new page, and the new page answers 200.
const rules = readFileSync(redirectsFile, 'utf8').trim().split('\n').map((l) => l.split(' '));
const targets = new Set(rules.map(([, to]) => to));
await pool(rules, async ([from, to, code]) => {
  // A splat rule (/search/*) is tested with a made-up address under it.
  const url = base + from.replace('*', 'endereco-antigo-qualquer');
  const r = await get(url);
  // A 200 rule is a rewrite (same address, other file); the rest must be one 301 hop to the new page.
  const ok = code === '200' ? r.status === 200 && !r.headers.get('location') : String(r.status) === code && same(r.headers.get('location'), url, to);
  check(ok, `redirect ${decodeURI(from)}`, `esperado ${code} → ${to}, veio ${r.status} → ${r.headers.get('location')}`);
});
await pool([...targets], async (to) => {
  const r = await get(base + to);
  check(r.status === 200, `destino ${to}`, `esperado 200, veio ${r.status}`);
});

// 2. Host behaviour.
const home = await get(`${base}/`);
const homeHtml = await home.text();
check(home.status === 200, 'home', `veio ${home.status}`);
const robotsHeader = home.headers.get('x-robots-tag') ?? '';
if (isPreview) check(robotsHeader.includes('noindex'), 'endereço workers.dev com X-Robots-Tag: noindex', `veio "${robotsHeader}"`);
else check(home.status === 200 && !robotsHeader.includes('noindex') && !/<meta name="robots" content="noindex"/.test(homeHtml), 'home indexável (sem noindex)');
check(home.headers.get('x-content-type-options') === 'nosniff', 'cabeçalhos de _headers aplicados');
check(/max-age=\d{7,}/.test(home.headers.get('strict-transport-security') ?? ''), 'HSTS ativo', `veio "${home.headers.get('strict-transport-security')}"`);

const robots = await get(`${base}/robots.txt`);
check(robots.status === 200 && (await robots.text()).includes(`Sitemap: ${site.url}/sitemap.xml`), 'robots.txt com o sitemap');
const sitemap = await get(`${base}/sitemap.xml`);
check(sitemap.status === 200 && (await sitemap.text()).includes(`<loc>${site.url}/</loc>`), 'sitemap.xml');
const verificationFile = `${site.googleVerificationFile}.html`;
const verification = await get(`${base}/${verificationFile}`);
check(
  verification.status === 200 && (await verification.text()).includes(`google-site-verification: ${verificationFile}`),
  'arquivo de verificação do Google',
  `veio ${verification.status}`,
);
const missing = await get(`${base}/pagina-que-nao-existe-${Date.now()}/`);
check(missing.status === 404, 'página inexistente responde 404', `veio ${missing.status}`);
for (const hidden of ['/_redirects', '/_headers', '/.nojekyll']) {
  const r = await get(base + hidden);
  check(r.status === 404, `${hidden} não é servido`, `veio ${r.status}`);
}
const noSlash = await get(`${base}/sobre`);
check([301, 307, 308].includes(noSlash.status) && same(noSlash.headers.get('location'), `${base}/sobre`, '/sobre/'), '/sobre → /sobre/', `veio ${noSlash.status} → ${noSlash.headers.get('location')}`);

// 3. Domain only: apex and http end on https://www with the path and query kept.
if (host === realHost) {
  const apex = realHost.replace(/^www\./, '');
  for (const from of [`https://${apex}/sobre/?origem=teste`, `http://${apex}/sobre/?origem=teste`, `http://${realHost}/sobre/?origem=teste`]) {
    let url = from;
    let hops = 0;
    let r;
    // Follow at most 2 hops by hand (http -> https -> www is acceptable, a loop is not).
    while (hops < 3) {
      r = await get(url);
      if (![301, 308].includes(r.status)) break;
      url = new URL(r.headers.get('location'), url).href;
      hops++;
    }
    check(url === `${site.url}/sobre/?origem=teste` && hops > 0 && hops <= 2 && r.status === 200, `${from} → ${site.url}/sobre/?origem=teste`, `terminou em ${url} (${r.status}, ${hops} saltos)`);
  }
}

console.log(`${base}: ${passed} verificações ok, ${failures.length} falhas (${rules.length} redirects antigos, ${targets.size} destinos).`);
for (const f of failures) console.log(`  FALHA ${f}`);
process.exit(failures.length ? 1 : 0);
