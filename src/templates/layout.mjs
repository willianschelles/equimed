import { esc, join, whatsappUrl, icon, familyUrl, brandUrl } from './helpers.mjs';

// The project-path preview (BASE_PATH set, before publishCname) is kept out of search results; the real domain
// build has no BASE_PATH and stays index,follow. robots.txt still allows crawling so the noindex is read.
const PREVIEW = Boolean((process.env.BASE_PATH ?? '').replace(/\/$/, ''));

const navLink = (item, path) => {
  const active = item.href === '/' ? path === '/' : path.startsWith(item.href);
  return `<li><a href="${item.href}"${active ? ' aria-current="page"' : ''}${item.title ? ` title="${esc(item.title)}"` : ''}>${esc(item.label)}</a></li>`;
};

const header = (ctx, path) => {
  const { site } = ctx;
  return `
<header class="site-header${path === '/' ? ' site-header--overlay' : ''}">
  <div class="container site-header__row">
    <a class="brand" href="/" title="Página inicial">
      ${ctx.logoSvg}
    </a>
    <nav class="site-nav" aria-label="Principal">
      <button class="site-nav__toggle" popovertarget="site-menu" aria-label="Abrir menu">${icon('menu')}</button>
      <div id="site-menu" popover class="site-nav__panel">
        <div class="site-nav__top">
          <span class="site-nav__brand">${esc(site.name)}</span>
          <button class="site-nav__close" popovertarget="site-menu" popovertargetaction="hide" aria-label="Fechar menu">${icon('close')}</button>
        </div>
        <ul class="site-nav__list">
          ${site.nav.map((i) => navLink(i, path)).join('\n          ')}
        </ul>
        <div class="site-nav__actions">
          <a class="site-nav__phone" href="tel:${site.phones[1].e164}" data-track="phone_click">${esc(site.phones[1].display)}</a>
          <a class="button button--light" href="${whatsappUrl(site)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="header">${icon('whatsapp', 18)} <span>Orçamento</span></a>
        </div>
      </div>
    </nav>
  </div>
  <div class="site-header__progress" aria-hidden="true"></div>
</header>`;
};

const footer = (ctx) => {
  const { site } = ctx;
  const a = site.address;
  return `
<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__brand">
      ${ctx.logoSvg}
      <p>${esc(site.tagline)}. Curitiba, PR. Recebemos equipamentos de todo o Brasil.</p>
    </div>
    <section class="site-footer__col">
      <h2 class="site-footer__title">Contato</h2>
      <address class="site-footer__address">
        <p>${icon('pin', 18)} <a href="${site.address.mapsUrl}" target="_blank" rel="noopener">${esc(a.street)}, ${esc(a.neighborhood)}, ${esc(a.city)} - ${esc(a.state)}</a></p>
        <p>${icon('whatsapp', 18)} <a href="${whatsappUrl(site)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="footer">WhatsApp ${esc(site.whatsapp.display)}</a></p>
        ${site.phones.filter((p) => p.display !== site.whatsapp.display).map((p) => `<p>${icon('phone', 18)} <a href="tel:${p.e164}" data-track="phone_click">${esc(p.display)}</a></p>`).join('\n        ')}
        <p>${icon('mail', 18)} <a href="mailto:${site.email}" data-track="email_click">${esc(site.email)}</a></p>
        <p>${icon('clock', 18)} ${esc(site.openingHoursDisplay)}</p>
      </address>
    </section>
  </div>
  <div class="container site-footer__bottom">
    <p class="site-footer__legal">${esc(site.independenceNotice)} ${esc(site.scopeNotice)}</p>
    <p>© ${new Date().getFullYear()} ${esc(site.legalName)}</p>
    <p>
      <a href="${site.social.facebook}" target="_blank" rel="noopener">${icon('facebook', 18)} Facebook</a>
      ${site.social.instagram ? `· <a href="${site.social.instagram}" target="_blank" rel="noopener">${icon('instagram', 18)} Instagram</a>` : ''}
      · <a href="/privacidade/">Privacidade</a>
      · <a href="/privacidade/#creditos">Créditos de imagens</a>
      · <a href="/sitemap.xml">Mapa do site</a>
    </p>
  </div>
</footer>
<a class="whatsapp-fab" href="${whatsappUrl(site)}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp" data-track="whatsapp_click" data-place="fab">${icon('whatsapp', 30)}<span>Falar no WhatsApp</span></a>`;
};

const consent = (site) =>
  site.analytics?.ga4MeasurementId || site.analytics?.metaPixelId
    ? `
<div class="consent" id="consent" hidden role="region" aria-label="Aviso de cookies">
  <p>Usamos cookies de medição (Google Analytics${site.analytics.metaPixelId ? ' e Meta' : ''}) para entender de onde vêm os contatos. Nada é ativado sem o seu consentimento. <a href="/privacidade/">Política de privacidade</a>.</p>
  <div class="consent__actions">
    <button class="button button--primary" type="button" data-consent="accept">Aceitar</button>
    <button class="button button--ghost" type="button" data-consent="reject">Recusar</button>
  </div>
</div>`
    : '';

const breadcrumbs = (items) =>
  items?.length
    ? `<div class="crumbbar"><nav class="breadcrumbs container" aria-label="Você está em">
  <ol>
    <li><a href="/">Início</a></li>
    ${items.map((b, i) => (i === items.length - 1 ? `<li aria-current="page">${esc(b.name)}</li>` : `<li><a href="${b.href}">${esc(b.name)}</a></li>`)).join('\n    ')}
  </ol>
</nav></div>`
    : '';

const breadcrumbJsonLd = (site, items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Início', href: '/' }, ...items].map((b, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: b.name,
    item: site.url + b.href,
  })),
});

// "EquimedPR Soluções Médicas": the legal name without "Ltda.". Never "Equimed" alone, which is another company.
const brandFullName = (site) => site.legalName.replace(/\s+Ltda\.?$/, '');

// Site name in Google results (read from the home page only); without it Google shows the bare domain.
const websiteJsonLd = (site) => ({
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  name: site.name,
  alternateName: [brandFullName(site), new URL(site.url).hostname.replace(/^www\./, '')],
  url: `${site.url}/`,
  inLanguage: 'pt-BR',
  publisher: { '@id': `${site.url}/#organization` },
});

const organizationJsonLd = (site) => ({
  '@type': ['MedicalBusiness', 'LocalBusiness'],
  '@id': `${site.url}/#organization`,
  name: site.name,
  alternateName: brandFullName(site),
  legalName: site.legalName,
  url: site.url,
  logo: `${site.url}/assets/img/site/logo.svg`,
  image: `${site.url}/assets/img/site/og-image.png`,
  description: site.shortDescription,
  slogan: site.tagline,
  foundingDate: String(site.foundingYear),
  telephone: site.phones[0].e164,
  email: site.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: site.address.street,
    addressLocality: site.address.city,
    addressRegion: site.address.state,
    postalCode: site.address.postalCode,
    addressCountry: site.address.country,
  },
  geo: { '@type': 'GeoCoordinates', latitude: site.geo.latitude, longitude: site.geo.longitude },
  openingHours: site.openingHours,
  areaServed: [{ '@type': 'City', name: 'Curitiba' }, { '@type': 'State', name: 'Paraná' }, { '@type': 'Country', name: 'Brasil' }],
  knowsAbout: ['Stryker System 5, 6, 7 e 8', 'ConMed Hall', 'Linvatec', 'Karl Storz', 'Ortopedia', 'Videocirurgia', 'Artroscopia', 'Laparoscopia'],
  contactPoint: [
    { '@type': 'ContactPoint', contactType: 'sales', telephone: site.phones[0].e164, availableLanguage: 'Portuguese' },
    { '@type': 'ContactPoint', contactType: 'customer support', telephone: site.phones[1].e164, availableLanguage: 'Portuguese' },
  ],
  sameAs: [site.social.facebook, site.social.instagram, whatsappUrl(site)].filter(Boolean),
});

/**
 * Wraps a page body in the shared document shell.
 * page: { title, description, body, path, breadcrumbs?, jsonLd?, ogImage?, ogType?, noindex?, redirect? }
 */
export function layout(ctx, page) {
  const { site } = ctx;
  const canonical = site.url + (page.canonical ?? page.path.replace(/404\.html$/, ''));
  const ogImage = site.url + (page.ogImage ?? '/assets/img/site/og-image.png');
  const graph = [organizationJsonLd(site), page.path === '/' && websiteJsonLd(site), page.breadcrumbs?.length && breadcrumbJsonLd(site, page.breadcrumbs), ...(page.jsonLd ?? [])].filter(Boolean);
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const an = site.analytics ?? {};
  const analyticsMeta = [an.ga4MeasurementId && `<meta name="x-ga4" content="${esc(an.ga4MeasurementId)}">`, an.metaPixelId && `<meta name="x-meta-pixel" content="${esc(an.metaPixelId)}">`].filter(Boolean).join('\n');

  return `<!doctype html>
<html lang="pt-BR"${process.env.THEME ? ` data-theme="${process.env.THEME}"` : ''}>
<head>
<script>document.documentElement.classList.add('js')</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${canonical}">
${page.noindex || PREVIEW ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
${page.redirect ? `<meta http-equiv="refresh" content="0; url=${page.redirect}">` : ''}
<meta name="google-site-verification" content="${site.googleSiteVerification}">
<meta name="theme-color" content="#0A121A">
<meta name="color-scheme" content="light">
<meta property="og:locale" content="pt_BR">
<meta property="og:type" content="${page.ogType ?? 'website'}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
${page.ogImage ? '' : '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">'}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${ogImage}">
${analyticsMeta}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/img/site/favicon-192.png" type="image/png" sizes="192x192">
<link rel="icon" href="/assets/img/site/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/site/apple-touch-icon.png">
<link rel="manifest" href="/assets/site.webmanifest">
<link rel="preload" href="/assets/fonts/ibm-plex-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/ibm-plex-mono-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css?v=${ctx.assetVersion.css}">
<script type="application/ld+json">${jsonLd}</script>
</head>
<body>
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
${header(ctx, page.path)}
${breadcrumbs(page.breadcrumbs)}
<main id="conteudo">
${page.body}
</main>
${footer(ctx)}
${consent(site)}
<script src="/assets/js/main.js?v=${ctx.assetVersion.js}" type="module"></script>
</body>
</html>
`;
}

export { join };
