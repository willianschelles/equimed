import { esc, img, icon, whatsappUrl, productUrl, familyUrl, maintenanceUrl, brandUrl, articleUrl } from './helpers.mjs';

const wa = (site, message) => whatsappUrl(site, message);
const SUFFIX = ' | EquimedPR';

/** Keeps <title> within 65 chars: drop the suffix first, then cut at a word boundary. */
export const fitTitle = (text, suffix = SUFFIX) => {
  if ((text + suffix).length <= 65) return text + suffix;
  if (text.length <= 65) return text;
  return text.slice(0, 64).replace(/\s+\S*$/, '').replace(/[,\-–:]$/, '') + '…';
};

/** Keeps meta description within 50–160 chars. */
export const fitDescription = (text, filler = ' EquimedPR, Curitiba, PR.') => {
  let d = text.trim();
  if (d.length < 50) d = (d.endsWith('.') ? d : d + '.') + filler;
  return d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
};

const SERVICE_LABEL = { manutencao: 'Manutenção', venda: 'Venda', locacao: 'Locação', software: 'Eletrônica' };

/* ---------------- Shared blocks ---------------- */
const sectionHead = (index, title, lead, action = '') => `<div class="section__head"><div><h2 class="section__title">${esc(title)}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</div>${action}</div>`;
/** Used units: System 5 and 6 are sold as "Revisado", every other used unit as "Seminovo e revisado". */
const USED = new Set(['seminovo', 'revisado']);
const conditionLabel = (p) => (p.condition === 'revisado' ? 'Revisado' : 'Seminovo e revisado');
const photo = (ctx, name, alt, opts = {}) => img(ctx, name.startsWith('products/') ? `/assets/img/${name}.webp` : `/assets/img/photos/${name}.webp`, alt, { sizes: '(min-width: 64rem) 40vw, 100vw', ...(name.endsWith('-recorte') ? { cls: 'is-cutout' } : {}), ...opts });
const gallery = (ctx, names, alt, alts = {}) => names.length <= 1
  ? `<figure class="page-header__media frame">${photo(ctx, names[0], alt, { lazy: false })}</figure>`
  : `<div class="gallery" data-gallery>
    <div class="gallery__track frame">
      ${names.map((n, i) => `<figure class="gallery__slide" id="foto-${i + 1}">${photo(ctx, n, alts[n] ?? `${alt} (foto ${i + 1} de ${names.length})`, { lazy: i > 0 })}</figure>`).join('')}
    </div>
    <div class="gallery__nav" data-fab-avoid>
      <button type="button" class="gallery__btn" data-dir="-1" aria-label="Foto anterior">${icon('arrow', 18)}</button>
      <span class="gallery__dots">${names.map((_, i) => `<button type="button" class="gallery__dot${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="Foto ${i + 1}"></button>`).join('')}</span>
      <button type="button" class="gallery__btn" data-dir="1" aria-label="Próxima foto">${icon('arrow', 18)}</button>
    </div>
  </div>`;
const pageHeader = (heading, lead, { eyebrow, extra = '', ctx, photoName, photos, photoAlt = '', photoAlts } = {}) => `
<div class="page-hero"><svg class="pulse pulse--hero" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 110 H980 l8 -5 l8 5 H1060 l7 8 l12 -60 l14 86 l9 -34 H1440"/><path class="blip" pathLength="1" d="M0 110 H980 l8 -5 l8 5 H1060 l7 8 l12 -60 l14 86 l9 -34 H1440"/></svg><header class="page-header container${photoName || photos?.length ? ' page-header--media' : ''}">
  <div class="page-header__copy">
    ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
    <h1>${esc(heading)}</h1>
    ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
    ${extra}
  </div>
  ${photos?.length ? gallery(ctx, photos, photoAlt, photoAlts) : photoName ? `<figure class="page-header__media frame">${photo(ctx, photoName, photoAlt, { lazy: false })}</figure>` : ''}
</header></div>`;

const ctaBar = (site, { title = 'Precisa de manutenção, locação, um equipamento ou reparo eletrônico?', text = 'Envie marca, modelo e o defeito. Respondemos em horário comercial com a avaliação e o orçamento.', message, place = 'cta' } = {}) => `
<section class="cta-bar">
  <svg class="pulse" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 96 H520 l10 -6 l10 6 H600 l8 10 l14 -78 l16 112 l10 -44 H1440"/><path class="blip" pathLength="1" d="M0 96 H520 l10 -6 l10 6 H600 l8 10 l14 -78 l16 112 l10 -44 H1440"/></svg>
  <div class="container cta-bar__row">
    <div>
      <h2 class="cta-bar__title">${esc(title)}</h2>
      <p class="cta-bar__text">${esc(text)}</p>
    </div>
    <div class="cta-bar__actions">
      <a class="button button--whatsapp button--lg" href="${wa(site, message)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="${place}">${icon('whatsapp', 22)} Falar no WhatsApp</a>
      <a class="button button--ghost button--lg" href="/contato/">Solicitar orçamento</a>
    </div>
  </div>
</section>`;

const faq = (items, title = 'Perguntas frequentes') =>
  items?.length
    ? `<section class="section container faq-block">
  <div class="faq-block__head"><h2 class="section__title">${esc(title)}</h2><p class="lead">Não encontrou a resposta? Fale com a equipe técnica pelo WhatsApp.</p></div>
  <div class="faq-block__list">${items.map((f) => `<details class="faq" name="faq"><summary>${esc(f.q)}${icon('chevron', 20)}</summary><p>${esc(f.a)}</p></details>`).join('\n  ')}</div>
</section>`
    : '';

const faqJsonLd = (items) =>
  items?.length && {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

const brandHead = (ctx, slug, name) => {
  const b = slug ? ctx.brands.find((x) => x.slug === slug) : null;
  if (!b?.logo) return '';
  const logo = img(ctx, `/assets/img/brands/${b.logo}.webp`, '');
  return `<a class="mcard__head" href="${brandUrl({ slug })}" aria-label="${esc(name)}">${logo}</a>`;
};
/** items: [{ ctx, slug, name, title, models: [] }] */
const modelCards = (ctx, items) => `<ul class="mcards">${items.map((it) => `<li class="mcard">
  ${it.head ?? brandHead(ctx, it.slug, it.name)}
  <div class="mcard__body">
    <h3 class="mcard__title">${esc(it.title ?? it.name)}</h3>
    <ul class="mcard__chips">${it.models.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
  </div>
</li>`).join('')}</ul>`;

const checklist = (items) => `<ul class="checklist">${items.map((i) => `<li>${icon('check', 18)} <span>${esc(i)}</span></li>`).join('')}</ul>`;

const independence = (site) => `<p class="notice">${icon('shield', 18)} <span>${esc(site.independenceNotice)}</span></p>`;

const statusBadges = (p) => {
  const b = [];
  if (USED.has(p.condition)) b.push(`<span class="badge badge--warm">${conditionLabel(p)} · 3 meses de garantia</span>`);
  const sells = p.services.includes('venda') || p.services.includes('locacao');
  if (!sells) b.push('<span class="badge badge--manutencao">Atendido em manutenção</span>');
  else b.push(`<span class="badge badge--venda">${p.services.filter((s) => s !== 'manutencao').map((s) => SERVICE_LABEL[s]).join(' · ')}</span>`);
  return `<p class="badges">${b.join(' ')}</p>`;
};

/* Card images are decorative (the card title names the item), hence alt="". The first cards of a
   grid load eagerly because one of them is usually the Largest Contentful Paint element. */
const media = (ctx, p, { eager = false, sizes = '(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 90vw' } = {}) =>
  p.image
    ? `<figure class="card__media">${img(ctx, `/assets/img/products/${p.image}.webp`, '', { lazy: !eager, sizes })}</figure>`
    : `<figure class="card__media card__media--icon">${icon(p.familyRef.icon, 56)}<span>Foto em breve</span></figure>`;

const productCard = (ctx, p, { level = 3, eager = false } = {}) => `
<li class="card">
  <a class="card__link" href="${productUrl(p)}">
    ${media(ctx, p, { eager })}
    <div class="card__body">
      ${p.brand ? `<p class="card__brand">${esc(p.brand)}</p>` : ''}
      <h${level} class="card__title">${esc(p.name)}</h${level}>
      ${p.model ? `<p class="card__meta">${esc(p.model)}</p>` : ''}
      ${statusBadges(p)}
    </div>
  </a>
</li>`;

// Rental is only perfuradores, serras and their accessories (owner 01/11); other families say venda only.
const rents = (f) => f.products.some((p) => p.services.includes('locacao'));

const familyCard = (ctx, f, { level = 3, href } = {}) => {
  const serviced = f.products.filter((p) => !p.services.includes('venda') && !p.services.includes('locacao')).length;
  const available = f.products.length - serviced;
  const media = f.cover
    ? img(ctx, `/assets/img/products/${f.cover}.webp`, '', { sizes: '(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 90vw' })
    : `<span class="fam__glyph">${icon(f.icon, 56)}</span>`;
  return `
<li class="fam">
  <a class="fam__link" href="${href ?? familyUrl(f)}">
    <span class="fam__media">${media}</span>
    <span class="fam__body">
      <h${level} class="fam__title">${esc(f.shortName)}</h${level}>
      <span class="fam__text">${esc(f.short)}</span>
      ${famBrands(f) ? `<span class="fam__brands">${esc(famBrands(f))}</span>` : ''}
      <span class="fam__tags">
        ${f.maintenance ? '<span class="fam__tag fam__tag--petrol">Manutenção</span>' : ''}
        ${available ? `<span class="fam__tag fam__tag--ok">${available} à venda${rents(f) ? ' / locação' : ''}</span>` : ''}
      </span>
    </span>
    <span class="fam__more">Ver ${esc(f.shortName.toLowerCase())} ${icon('arrow', 16)}</span>
  </a>
</li>`;
};

const brandTile = (ctx, b, { level = 3 } = {}) => `
<li class="brand-tile${b.focus ? ' brand-tile--focus' : ''}">
  <a href="${brandUrl(b)}">
    <span class="brand-tile__logo">${b.logo ? img(ctx, `/assets/img/brands/${b.logo}.webp`, '') : `<span class="brand-tile__word${b.name.length > 14 ? ' brand-tile__word--long' : ''}">${esc(b.name)}</span>`}</span>
    <h${level} class="brand-tile__name">${esc(b.name)}</h${level}>
    <p class="brand-tile__lead">${esc(b.lead)}</p>
  </a>
</li>`;

const articleCard = (a, { level = 3, ctx } = {}) => `
<li class="card card--article">
  <a class="card__link" href="${articleUrl(a)}">
    ${ctx && a.cover ? `<figure class="card__cover${a.cover.includes('-recorte') || a.cover.includes('/products/') ? ' card__cover--cutout' : ''}">${img(ctx, a.cover, '', { sizes: '(min-width: 64rem) 24rem, 90vw' })}</figure>` : ''}
    <div class="card__body">
      <p class="card__meta">${esc(a.readingMinutes)} min de leitura</p>
      <h${level} class="card__title">${esc(a.title)}</h${level}>
      <p class="card__text">${esc(a.description)}</p>
      <span class="card__more">Ler ${icon('arrow', 16)}</span>
    </div>
  </a>
</li>`;

const SERVICE_META = {
  manutencao: ['Avaliação em bancada', 'Orçamento detalhado', 'Relatório e garantia'],
  locacao: ['Por procedimento ou período', 'Manutenção incluída', 'Reserva durante o reparo'],
  venda: ['Seminovos e revisados', '3 meses de garantia', 'Proposta para licitação'],
  software: ['Reparo de placas e consoles', 'Firmware e desbloqueio', 'Desenvolvimento sob medida'],
};
const aside = (site, { title = 'Solicite um orçamento', text = 'Envie marca, modelo, número de série e o defeito. Respondemos em horário comercial.', message, place = 'aside' } = {}) => `
<aside class="aside-card">
  <h2>${esc(title)}</h2>
  <p>${esc(text)}</p>
  <a class="button button--whatsapp button--block" href="${wa(site, message)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="${place}">${icon('whatsapp', 20)} Falar no WhatsApp</a>
  <a class="button button--ghost button--block" href="/contato/">Formulário de contato</a>
  <p class="small">${site.phones.map((p) => `<a href="tel:${p.e164}" data-track="phone_click">${esc(p.display)}</a>`).join(' · ')}</p>
  <p class="small">${icon('truck', 16)} Recebemos equipamentos de todo o Brasil por transportadora.</p>
</aside>`;

const stepsBlock = (title, items, index = '04') => `
<section class="section container">
  ${sectionHead(index, title)}
  <ol class="steps">
    ${items.map((s) => `<li class="step"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('\n    ')}
  </ol>
</section>`;

/* ---------------- Home ---------------- */
const ECG_TRACE = 'M0 40 H90 l6 6 l10 -38 l12 52 l8 -20 H340 l6 6 l10 -38 l12 52 l8 -20 H590 l6 6 l10 -38 l12 52 l8 -20 H840 l6 6 l10 -38 l12 52 l8 -20 H1000';
const famBrands = (f) => (f.maintenance?.brands ?? []).filter((b) => b.slug).map((b) => b.brand.replace('ConMed ', '')).slice(0, 4).join(', ');

export function home(ctx) {
  const { site, copy, families, brands, services, articles } = ctx;
  const h = copy.home;
  const logoBrands = ['stryker', 'conmed', 'karl-storz', 'smith-nephew', 'olympus'].map((s) => brands.find((b) => b.slug === s)).filter((b) => b?.logo);
  const cards = [
    { href: '/manutencao/', name: 'Manutenção', kicker: 'Diagnóstico e reparo', text: services.manutencao.summary, photo: 'stryker-system7-desmontado', points: SERVICE_META.manutencao },
    { href: '/locacao/', name: 'Locação', kicker: 'Perfuradores e serras', text: services.locacao.summary, photo: 'stryker-system7-conjunto-locacao', points: SERVICE_META.locacao },
    { href: '/venda/', name: 'Venda', kicker: 'Equipamentos e acessórios', text: services.venda.summary, photo: 'stryker-system7', points: SERVICE_META.venda },
    { href: '/eletronica/', name: 'Eletrônica', kicker: 'Reparo, firmware e projetos', text: services.software.summary, photo: 'stryker-core2-card-recorte', points: SERVICE_META.software },
  ];
  const body = `
<section class="hx">
  <canvas class="hx__monitor" data-ecg aria-hidden="true"></canvas>
  <div class="container hx__grid" data-hero>
    <div class="hx__copy" data-hero-copy>
      <p class="hx__kicker fx-in" style="--d:.1s">${esc(h.eyebrow)}</p>
      <h1 data-words>${esc(h.headline)}</h1>
      <p class="hx__lead fx-in" style="--d:.45s">${esc(h.lead)}</p>
      <div class="hx__ctas fx-in" style="--d:.55s">
        <a class="button button--whatsapp button--lg" href="${wa(site)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="hero">${icon('whatsapp', 20)} Falar com nossa equipe</a>
        <a class="button button--ghost button--lg" href="#servicos">Conhecer soluções</a>
      </div>
      <p class="hx__note fx-in" style="--d:.65s">Segunda a sexta, das 8h às 18h. Recebemos equipamentos de todo o Brasil.</p>
      <nav class="hx__quick fx-in" style="--d:.7s" aria-label="Nossas soluções">${cards.map((c) => `<a href="${c.href}">${c.name}</a>`).join('')}</nav>
    </div>
    <div class="hx__bench">
      <figure class="hx__photo">${photo(ctx, 'stryker-system7-linha-capa-recorte', 'Perfuradores e serras Stryker System 7 lado a lado', { lazy: false, sizes: '(min-width: 64rem) 50rem, 100vw' })}</figure>
    </div>
  </div>
</section>

<div class="container">
  <ul class="facts">
    <li class="fact rise"><strong>Desde ${site.foundingYear}</strong><span>atendendo hospitais e clínicas</span></li>
    <li class="fact rise"><strong>Stryker System 5 a 8</strong><span>perfuradores, serras e baterias</span></li>
    <li class="fact rise"><strong>${esc(site.warranty.used)} de garantia</strong><span>em todo equipamento revisado</span></li>
    <li class="fact rise"><strong>Todo o Brasil</strong><span>envio e retorno por transportadora</span></li>
  </ul>
</div>

<section class="section" id="servicos">
  <div class="container">
    <div class="sx-head rise"><h2 class="sx-title">Nossas soluções</h2><p class="sx-lead">Manutenção, locação, venda e eletrônica para manter o seu equipamento em uso.</p></div>
    <div class="scards">
      ${cards.map((c) => `<a class="scard rise" href="${c.href}">
        <figure class="scard__media">${photo(ctx, c.photo, '', { sizes: '(min-width: 64rem) 50rem, 100vw' })}</figure>
        <div class="scard__body">
          <p class="scard__kicker">${esc(c.kicker)}</p>
          <h3 class="scard__name">${c.name}</h3>
          <p class="scard__text">${esc(c.text)}</p>
          <ul class="scard__points">${c.points.map((t) => `<li>${icon('check', 14)} ${esc(t)}</li>`).join('')}</ul>
          <span class="scard__go">Conhecer a solução ${icon('arrow', 16)}</span>
        </div>
      </a>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section section--tint why-sm" id="solucoes-medicas">
  <div class="container why-sm__grid">
    <div class="sx-head rise"><p class="why-sm__kicker">EquimedPR Soluções Médicas</p><h2 class="sx-title">${esc(copy.whySolutions.title)}</h2></div>
    <div class="why-sm__text rise">
      <p class="why-sm__lead">${esc(copy.whySolutions.lead)}</p>
      ${copy.whySolutions.paragraphs.map((t) => `<p>${esc(t)}</p>`).join('\n      ')}
      <p class="why-sm__close">${esc(copy.whySolutions.close)}</p>
    </div>
  </div>
</section>

<section class="band band--console" aria-label="Manutenção de consoles e canetas shaver">
  <div class="band__media">${photo(ctx, 'stryker-1288hd-canetas-shaver-esquerda', 'Console de câmera Stryker 1288 HD e três canetas shaver sobre uma bancada de aço inox', { sizes: '100vw' })}</div>
  <div class="container band__copy">
    <div><p class="band__quote">Manutenção com qualidade e confiança.</p>
    <p class="band__sub">Consoles, câmeras e canetas shaver recebem o cuidado técnico que merecem.</p>
    <ul class="band__points"><li>Diagnóstico especializado</li><li>Testes precisos</li><li>Suporte em todo o Brasil</li></ul></div>
  </div>
</section>

<section class="hs" id="equipamentos">
  <div class="hs__inner">
    <div class="container">
      <div class="sx-head rise"><h2 class="sx-title">Equipamentos que atendemos</h2><p class="sx-lead">Organizados por família. Cada uma tem modelos, defeitos comuns e testes próprios.</p></div>
    </div>
    <ul class="rail" data-rail tabindex="0" aria-label="Famílias de equipamentos">
      ${families.map((f) => familyCard(ctx, f)).join('\n      ')}
      <li class="fam fam--ask"><a class="fam__link" href="${wa(site, 'Olá, EquimedPR! Vim pelo site e não encontrei o meu equipamento.\n\nEquipamento: \nMarca/modelo: \n')}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="familias-ask"><span class="fam__ask">Não achou o seu? Atendemos também shavers e equipamentos nacionais e chineses.</span><span class="fam__more">Perguntar no WhatsApp ${icon('arrow', 16)}</span></a></li>
    </ul>
    <div class="container rail-ctrl">
      <a class="rail-all" href="/equipamentos/">Ver todos os equipamentos ${icon('arrow', 16)}</a>
      <div class="rail-bar" aria-hidden="true"><span data-rail-bar></span></div>
      <button type="button" class="rail-btn rail-btn--prev" data-rail-prev aria-label="Anteriores">${icon('arrow', 18)}</button>
      <button type="button" class="rail-btn" data-rail-next aria-label="Próximos">${icon('arrow', 18)}</button>
    </div>
  </div>
</section>

<div class="container">
  <div class="brandrow rise">
    <p>Marcas que mais atendemos</p>
    ${logoBrands.map((b) => `<a href="${brandUrl(b)}">${img(ctx, `/assets/img/brands/${b.logo}.webp`, b.name)}</a>`).join('\n    ')}
  </div>
</div>

<section class="section" id="como-funciona">
  <div class="container">
    <div class="sx-head rise"><h2 class="sx-title">${esc(h.stepsTitle)}</h2><p class="sx-lead">Você sabe em que etapa o equipamento está e o que vai ser feito antes de aprovar.</p></div>
    <ol class="flow" data-flow>
      <svg class="flow__trace" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M0 40 H1000"/><path class="live" pathLength="1" d="${ECG_TRACE}"/><path class="blip" pathLength="1" d="${ECG_TRACE}"/></svg>
      ${copy.steps.map((s) => `<li class="flow__step"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section class="section section--tint">
  <div class="container">
    <div class="sx-head rise"><h2 class="sx-title">Escrito pela equipe técnica</h2><a class="button button--ghost" href="/conteudo/">Ver todo o conteúdo ${icon('arrow', 16)}</a></div>
    <div class="posts">
      ${articles.slice(0, 3).map((a) => `<a class="post rise" href="${articleUrl(a)}"><span class="post__time">${esc(a.readingMinutes)} min de leitura</span><span class="post__title">${esc(a.title)}</span><span class="post__text">${esc(a.description)}</span></a>`).join('\n      ')}
    </div>
  </div>
</section>

${faq(h.faq, h.faqTitle)}

<section class="cta-hx">
  <div class="cta-hx__media" data-speed="0.14">${photo(ctx, 'storz-tower-cart', '', { sizes: '100vw' })}</div>
  <svg class="pulse" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 96 H520 l10 -6 l10 6 H600 l8 10 l14 -78 l16 112 l10 -44 H1440"/><path class="blip" pathLength="1" d="M0 96 H520 l10 -6 l10 6 H600 l8 10 l14 -78 l16 112 l10 -44 H1440"/></svg>
  <div class="container cta-hx__row">
    <h2 class="rise">Equipamento parado? Fale com nossa equipe técnica.</h2>
    <div class="cta-hx__side rise">
      <a class="cta-hx__phone" href="tel:${site.phones[1].e164}" data-track="phone_click" data-place="home-cta">${esc(site.phones[1].display)}</a>
      <p>Segunda a sexta, das 8h às 18h. Envie marca, modelo e o defeito.</p>
      <a class="button button--whatsapp button--lg" href="${wa(site)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="home-cta">${icon('whatsapp', 20)} Falar no WhatsApp</a>
    </div>
  </div>
</section>`;

  return { title: h.title, description: h.description, body, jsonLd: [faqJsonLd(h.faq)].filter(Boolean) };
}

/* ---------------- Services ---------------- */
const serviceJsonLd = (site, s, description) => ({
  '@type': 'Service',
  name: s.heading,
  serviceType: s.name,
  provider: { '@id': `${site.url}/#organization` },
  areaServed: { '@type': 'Country', name: 'Brasil' },
  description,
});

export function maintenance(ctx) {
  const { site, services, families, copy } = ctx;
  const s = services.manutencao;
  const message = `Olá, EquimedPR! Vim pelo site e preciso de manutenção.\n\nEquipamento: \nMarca/modelo: \nDefeito: \n`;
  const body = `
${pageHeader(s.heading, s.lead, { eyebrow: 'Assistência técnica independente multimarcas', ctx, photoName: s.photo, photos: s.photos, photoAlt: 'Equipamentos atendidos na manutenção da EquimedPR', photoAlts: s.photoAlts })}
<section class="section container service-layout">
  <div class="prose">
    ${s.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    ${independence(site)}
  </div>
  ${aside(site, { message, place: 'manutencao' })}
</section>

<section class="section section--tint">
  <div class="container">
    ${sectionHead('01', s.familiesTitle, s.familiesLead)}
    <ul class="fams">
      ${families.filter((f) => f.maintenance).map((f) => familyCard(ctx, f, { href: maintenanceUrl(f) })).join('\n      ')}
    </ul>
  </div>
</section>

${stepsBlock(s.process.title, s.process.steps, '02')}

<section class="section container">
  <div class="panel">
    <span class="panel__icon">${icon('clipboard', 28)}</span>
    <div>
      <h2>${esc(s.preventive.title)}</h2>
      <p>${esc(s.preventive.text)}</p>
      <p><a class="button button--primary" href="${wa(site, 'Olá, EquimedPR! Gostaria de uma proposta de manutenção preventiva.\n\nEquipamentos: \nQuantidade: \n')}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="preventiva">${icon('whatsapp', 18)} Pedir proposta de preventiva</a></p>
    </div>
  </div>
</section>

${faq(s.faq)}
${ctaBar(site, { message, place: 'manutencao-cta' })}`;
  return {
    title: s.title, description: s.description, body,
    jsonLd: [serviceJsonLd(site, s, s.description), faqJsonLd(s.faq)].filter(Boolean),
    breadcrumbs: [{ name: s.name, href: '/manutencao/' }],
  };
}

// Cell technologies inside a battery: what each chemistry is and why a pack that fits the housing is
// not necessarily compatible.
const chemistry = (site, c, slug) => `
<section class="section section--tint chem" id="tecnologias">
  <div class="container">
    <div class="sx-head rise"><h2 class="sx-title chem__title">${esc(c.title)}</h2><p class="sx-lead">${esc(c.lead)}</p></div>
    <ul class="chem__grid rise">${c.items.map((i) => `
      <li class="chem__card"><p class="chem__code">${esc(i.code)}</p><h3 class="chem__name">${esc(i.name)}</h3><p>${esc(i.text)}</p></li>`).join('')}
    </ul>
    <div class="chem__why rise">
      <h3 class="chem__why-title">${esc(c.whyTitle)}</h3>
      <div class="chem__why-text">${c.why.map((p) => `<p>${esc(p)}</p>`).join('')}
        <p class="chem__close">${esc(c.close)}</p>
        <p><a class="button button--whatsapp" href="${wa(site, c.message)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="manutencao-${slug}-tecnologias">${icon('whatsapp', 20)} Enviar foto da etiqueta</a></p>
      </div>
    </div>
  </div>
</section>`;

export function maintenanceFamily(ctx, f) {
  const { site, brands, articles } = ctx;
  const m = f.maintenance;
  const message = `Olá, EquimedPR! Vim pelo site e preciso de manutenção em ${f.shortName.toLowerCase()}.\n\nMarca/modelo: \nDefeito: \n`;
  const related = articles.filter((a) => a.families.includes(f.slug)).slice(0, 3);
  const body = `
${pageHeader(m.title, f.lead, { eyebrow: 'Manutenção por família de equipamento', ctx, photoName: f.photo, photos: m.photos ?? f.photos, photoAlt: f.name })}
<section class="section container service-layout">
  <div class="prose">
    ${m.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>Defeitos mais comuns</h2>
    ${checklist(m.commonFailures)}
    <h2>O que fazemos</h2>
    ${checklist(m.whatWeDo)}
    <h2>Marcas e modelos atendidos</h2>
    ${modelCards(ctx, m.brands.map((b) => ({ slug: b.slug, name: b.brand, models: b.models })))}
    <p class="small">A lista não é exaustiva. Se o seu modelo não está aqui, pergunte pelo WhatsApp.</p>
    ${independence(site)}
    ${f.products.length ? `<p><a class="button button--ghost" href="${familyUrl(f)}">Ver ${f.shortName.toLowerCase()} para venda${rents(f) ? ' e locação' : ''} ${icon('arrow', 16)}</a></p>` : ''}
    ${landingLinks(ctx.services.manutencao.landings.filter((l) => l.family === f.slug))}
  </div>
  ${aside(site, { message, place: `manutencao-${f.slug}` })}
</section>
${m.chemistry ? chemistry(site, m.chemistry, f.slug) : ''}
${f.products.length ? `<section class="section container"><h2 class="section__title">Modelos com página própria</h2><p class="lead">Fotos, especificações e o que fazemos em cada um.</p><ul class="grid grid--3">${f.products.map((p) => productCard(ctx, p)).join('')}</ul></section>` : ''}
${related.length ? `<section class="section section--tint"><div class="container"><h2 class="section__title">Leitura relacionada</h2><ul class="grid grid--3">${related.map((a) => articleCard(a, { ctx })).join('')}</ul></div></section>` : ''}
${faq(m.faq)}
${ctaBar(site, { title: m.ctaTitle ?? `Precisa de manutenção em ${f.shortName.toLowerCase()}?`, ...(m.ctaText && { text: m.ctaText }), message, place: `manutencao-${f.slug}-cta` })}`;
  return {
    title: fitTitle(m.metaTitle), description: fitDescription(m.metaDescription), body,
    jsonLd: [
      { '@type': 'Service', name: m.title, serviceType: 'Manutenção', provider: { '@id': `${site.url}/#organization` }, areaServed: { '@type': 'Country', name: 'Brasil' }, description: m.metaDescription },
      faqJsonLd(m.faq),
    ].filter(Boolean),
    breadcrumbs: [{ name: 'Manutenção', href: '/manutencao/' }, { name: f.shortName, href: maintenanceUrl(f) }],
  };
}

// Buttons to the one-search pages (one page per search, e.g. "manutenção em perfurador Stryker").
const landingLinks = (list, base = '/manutencao/') => list.length ? `<h2>Páginas específicas</h2>
    <p>${list.map((l) => `<a class="button button--ghost" href="${base}${l.slug}/">${esc(l.name)} ${icon('arrow', 16)}</a>`).join(' ')}</p>` : '';

// One page per maintenance search ("manutenção em perfurador Stryker"). Built from the family's
// own content; no commercial terms (warranty, spare unit) until they are confirmed.
export function maintenanceLanding(ctx, l) {
  const { site, products, articles, families } = ctx;
  const what = l.name.charAt(0).toLowerCase() + l.name.slice(1); // keeps the brand capitalized
  const f = families.find((x) => x.slug === l.family);
  const message = `Olá, EquimedPR! Vim pelo site e preciso de ${what}.\n\nLinha/modelo: \nDefeito: \n`;
  const list = l.products.map((s) => products.find((p) => p.slug === s)).filter(Boolean);
  const related = l.articles.map((s) => articles.find((a) => a.slug === s)).filter(Boolean);
  const url = `/manutencao/${l.slug}/`;
  const body = `
${pageHeader(l.heading, l.lead, { eyebrow: 'Assistência técnica independente', ctx, photoName: l.photos[0], photos: l.photos, photoAlt: l.heading })}
<section class="section container service-layout">
  <div class="prose">
    ${l.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>Defeitos mais comuns</h2>
    ${checklist(l.failures)}
    <h2>O que fazemos</h2>
    ${checklist(l.work)}
    <h2>Linhas e modelos atendidos</h2>
    ${modelCards(ctx, [{ slug: 'stryker', name: 'Stryker', models: l.models }])}
    ${independence(site)}
    <p><a class="button button--ghost" href="${maintenanceUrl(f)}">Tudo sobre a manutenção de ${esc(f.shortName.toLowerCase())} ${icon('arrow', 16)}</a></p>
  </div>
  ${aside(site, { text: 'Informe a linha, o modelo e o defeito. Respondemos em horário comercial.', message, place: `manutencao-${l.slug}` })}
</section>
${list.length ? `<section class="section section--tint"><div class="container"><h2 class="section__title">Modelos com página própria</h2><ul class="grid grid--3">${list.map((p, i) => productCard(ctx, p, { eager: i < 3 })).join('')}</ul></div></section>` : ''}
${related.length ? `<section class="section container"><h2 class="section__title">Leitura relacionada</h2><ul class="grid grid--3">${related.map((a) => articleCard(a, { ctx })).join('')}</ul></section>` : ''}
${faq(l.faq)}
${ctaBar(site, { title: `Precisa de ${what}?`, message, place: `manutencao-${l.slug}-cta` })}`;
  return {
    title: fitTitle(l.title), description: fitDescription(l.description), body,
    jsonLd: [
      { '@type': 'Service', name: l.heading, serviceType: 'Manutenção', provider: { '@id': `${site.url}/#organization` }, areaServed: { '@type': 'Country', name: 'Brasil' }, description: l.description },
      faqJsonLd(l.faq),
    ].filter(Boolean),
    breadcrumbs: [{ name: 'Manutenção', href: '/manutencao/' }, { name: l.name, href: url }],
  };
}

export function rental(ctx) {
  const { site, services, products } = ctx;
  const s = services.locacao;
  const message = `Olá, EquimedPR! Vim pelo site e gostaria de um orçamento de locação.\n\nEquipamento: \nPeríodo ou procedimento: \nCidade: \n`;
  const list = products.filter((p) => p.services.includes('locacao')).slice(0, 6);
  const body = `
${pageHeader(s.heading, s.lead, { eyebrow: 'Por procedimento, por período ou como reserva', ctx, photoName: s.photo, photos: s.photos, photoAlt: 'Perfuradores e serras Stryker para locação', photoAlts: s.photoAlts })}
<section class="section container service-layout">
  <div class="prose">
    ${s.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>${esc(s.items.title)}</h2>
    ${checklist(s.items.list)}
    <p>${s.landings.map((l) => `<a class="button button--ghost" href="/locacao/${l.slug}/">${esc(l.name)} ${icon('arrow', 16)}</a>`).join(' ')}</p>
    <h2>${esc(s.modes.title)}</h2>
    <ul class="modes">${s.modes.list.map((m) => `<li><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></li>`).join('')}</ul>
  </div>
  ${aside(site, { text: 'Informe o equipamento, a data do procedimento ou o período e a cidade. Respondemos em horário comercial.', message, place: 'locacao' })}
</section>
<section class="section section--tint"><div class="container">
  <h2 class="section__title">Equipamentos com locação disponível</h2>
  <ul class="grid grid--3">${list.map((p, i) => productCard(ctx, p, { eager: i < 3 })).join('')}</ul>
  <p class="section__foot"><a class="button button--ghost" href="/equipamentos/">Todos os equipamentos ${icon('arrow', 16)}</a></p>
</div></section>
${faq(s.faq)}
${ctaBar(site, { title: 'Precisa de um equipamento para o próximo procedimento?', message, place: 'locacao-cta' })}`;
  return { title: s.title, description: s.description, body, jsonLd: [serviceJsonLd(site, s, s.description), faqJsonLd(s.faq)].filter(Boolean), breadcrumbs: [{ name: s.name, href: '/locacao/' }] };
}

// One page per rental search ("locação de perfurador Stryker", "locação de serra Stryker").
export function rentalLanding(ctx, l) {
  const { site, services, products } = ctx;
  const s = services.locacao;
  const message = `Olá, EquimedPR! Vim pelo site e gostaria de um orçamento de ${l.name.toLowerCase()}.\n\nLinha (System 5, 6 ou 7): \nPeríodo ou procedimento: \nCidade: \n`;
  const list = products.filter((p) => p.services.includes('locacao') && p.brandSlug === 'stryker' && l.match.some((m) => p.name.includes(m)));
  const url = `/locacao/${l.slug}/`;
  const body = `
${pageHeader(l.heading, l.lead, { eyebrow: 'Locação por procedimento ou período', ctx, photoName: l.photos[0], photos: l.photos, photoAlt: l.heading })}
<section class="section container service-layout">
  <div class="prose">
    ${l.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>${esc(s.modes.title)}</h2>
    <ul class="modes">${s.modes.list.map((m) => `<li><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></li>`).join('')}</ul>
    <p><a class="button button--ghost" href="/locacao/">Tudo sobre a locação ${icon('arrow', 16)}</a></p>
  </div>
  ${aside(site, { text: 'Informe o equipamento, a data do procedimento ou o período e a cidade. Respondemos em horário comercial.', message, place: `locacao-${l.slug}` })}
</section>
${list.length ? `<section class="section section--tint"><div class="container">
  <h2 class="section__title">Disponíveis para locação</h2>
  <ul class="grid grid--3">${list.map((p, i) => productCard(ctx, p, { eager: i < 3 })).join('')}</ul>
</div></section>` : ''}
${faq([...l.faq, ...s.faq])}
${ctaBar(site, { title: 'Precisa de um equipamento para o próximo procedimento?', message, place: `locacao-${l.slug}-cta` })}`;
  return { title: l.title, description: l.description, body, jsonLd: [serviceJsonLd(site, { heading: l.heading, name: 'Locação' }, l.description), faqJsonLd([...l.faq, ...s.faq])].filter(Boolean), breadcrumbs: [{ name: s.name, href: '/locacao/' }, { name: l.name, href: url }] };
}

export function sales(ctx) {
  const { site, services, products, families } = ctx;
  const s = services.venda;
  // A buyer is asked for the equipment, application and configuration (not serial number and defect).
  const message = `Olá, EquimedPR! Vim pelo site e tenho interesse em comprar um equipamento.\n\nEquipamento desejado: \nAplicação: \nConfiguração: \n`;
  const forSale = products.filter((p) => p.services.includes('venda'));
  const body = `
${pageHeader(s.heading, s.lead, { eyebrow: 'Seminovos e revisados, com garantia', ctx, photoName: s.photo, photos: s.photos, photoAlt: 'Perfuradores e serras Stryker revisados', photoAlts: s.photoAlts })}
<section class="section container service-layout">
  <div class="prose">
    ${s.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>${esc(s.items.title)}</h2>
    ${checklist(s.items.list)}
    <p class="notice">${icon('tag', 18)} <span>${esc(site.scopeNotice)}</span></p>
  </div>
  ${aside(site, { title: 'Solicite uma proposta', text: 'Informe o equipamento desejado, a aplicação e a configuração. Respondemos em horário comercial com a proposta.', message, place: 'venda' })}
</section>
${families.filter((f) => forSale.some((p) => p.family === f.slug)).map((f, fi) => `
<section class="section${fi % 2 ? '' : ' section--tint'}"><div class="container">
  <h2 class="section__title"><a href="${familyUrl(f)}">${esc(f.name)}</a></h2>
  <ul class="grid grid--3">${forSale.filter((p) => p.family === f.slug).map((p, i) => productCard(ctx, p, { eager: fi === 0 && i < 3 })).join('')}</ul>
</div></section>`).join('')}
${faq(s.faq)}
${ctaBar(site, { title: 'Não encontrou o modelo? Consulte-nos.', text: 'Informe o equipamento desejado, a aplicação e a configuração. Respondemos em horário comercial com a proposta.', message, place: 'venda-cta' })}`;
  return { title: s.title, description: s.description, body, jsonLd: [serviceJsonLd(site, s, s.description), faqJsonLd(s.faq)].filter(Boolean), breadcrumbs: [{ name: s.name, href: '/venda/' }] };
}

export function software(ctx) {
  const { site, services, products } = ctx;
  const s = services.software;
  const message = `Olá, EquimedPR! Vim pelo site e preciso de um serviço de eletrônica.\n\nEquipamento: \nMarca/modelo: \nSituação: (reparo / firmware / desbloqueio / desenvolvimento)\n`;
  const charger = products.find((p) => p.slug === 'carregador-de-bateria-inteligente');
  const body = `
${pageHeader(s.heading, s.lead, { eyebrow: 'Reparo, firmware e desenvolvimento', ctx, photoName: s.photo, photos: s.photos, photoAlt: 'Equipamentos eletrônicos atendidos pela EquimedPR', photoAlts: s.photoAlts })}
<section class="section container service-layout">
  <div class="prose">
    ${s.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
  </div>
  ${aside(site, { message, place: 'eletronica' })}
</section>
<section class="section section--tint"><div class="container">
  <ul class="grid grid--4">
    ${s.areas.map((a, i) => `<li class="card"><div class="card__link"><div class="card__body"><p class="card__brand">0${i + 1}</p><h2 class="card__title">${esc(a.title)}</h2><p class="card__text">${esc(a.text)}</p>${checklist(a.list)}</div></div></li>`).join('\n    ')}
  </ul>
</div></section>
<section class="section container">
  <div class="panel">
    <span class="panel__icon">${icon('battery', 28)}</span>
    <div>
      <h2>Carregador inteligente EquimedPR</h2>
      <p>${esc(charger.summary)}</p>
      <p><a class="button button--primary" href="${productUrl(charger)}">Ver o carregador inteligente ${icon('arrow', 16)}</a></p>
    </div>
  </div>
</section>
${faq(s.faq)}
${ctaBar(site, { title: 'Equipamento parado por falha eletrônica ou bloqueio?', message, place: 'eletronica-cta' })}`;
  return { title: s.title, description: s.description, body, jsonLd: [serviceJsonLd(site, s, s.description), faqJsonLd(s.faq)].filter(Boolean), breadcrumbs: [{ name: s.name, href: '/eletronica/' }] };
}

/* ---------------- Equipment ---------------- */
export function equipment(ctx) {
  const { site, copy, families, brands } = ctx;
  const c = copy.equipamentos;
  const body = `
${pageHeader(c.heading, c.lead)}
<section class="section container">
  ${sectionHead('01', c.familiesTitle)}
  <ul class="fams">
    ${families.map((f) => familyCard(ctx, f)).join('\n    ')}
  </ul>
</section>
<section class="section section--tint"><div class="container">
  ${sectionHead('02', c.brandsTitle)}
  <ul class="brand-grid">
    ${brands.filter((b) => b.focus).map((b) => brandTile(ctx, b)).join('\n    ')}
  </ul>
  <p class="section__foot"><a class="button button--ghost" href="/marcas/">Todas as marcas ${icon('arrow', 16)}</a></p>
  ${independence(site)}
</div></section>
${ctaBar(site)}`;
  return { title: c.title, description: c.description, body, breadcrumbs: [{ name: 'Equipamentos', href: '/equipamentos/' }] };
}

export function family(ctx, f) {
  const { site } = ctx;
  const title = fitTitle(f.name);
  const message = `Olá, EquimedPR! Vim pelo site e procuro ${f.shortName.toLowerCase()}.\n\nMarca/modelo: \nPreciso de: (manutenção / ${rents(f) ? 'locação / ' : ''}compra)\n`;
  const serviced = f.products.filter((p) => !p.services.includes('venda') && !p.services.includes('locacao'));
  const available = f.products.filter((p) => p.services.includes('venda') || p.services.includes('locacao'));
  const grid = (list, label) => list.length ? `
<section class="section container">
  <h2 class="section__title">${label}</h2>
  <ul class="grid grid--3">${list.map((p, i) => productCard(ctx, p, { level: 3, eager: i < 3 })).join('')}</ul>
</section>` : '';
  const body = `
${pageHeader(f.name, f.lead, { ctx, photoName: f.photo, photos: f.photos, photoAlt: f.name, eyebrow: 'Equipamentos atendidos', extra: f.maintenance ? `<p><a class="button button--primary" href="${maintenanceUrl(f)}">${icon('wrench', 18)} Manutenção de ${esc(f.shortName.toLowerCase())}</a></p>` : '' })}
${grid(available, rents(f) ? 'Disponíveis para venda ou locação' : 'Disponíveis para venda')}
${grid(serviced, 'Atendidos em manutenção')}
${f.maintenance ? `<section class="section section--tint"><div class="container">${sectionHead(null, 'Marcas e modelos atendidos em manutenção')}${modelCards(ctx, f.maintenance.brands.map((b) => ({ slug: b.slug, name: b.brand, models: b.models })))}<p><a class="button button--ghost" href="${maintenanceUrl(f)}">Defeitos comuns e o que fazemos ${icon('arrow', 16)}</a></p></div></section>` : ''}
${ctaBar(site, { title: `Não encontrou o modelo? Consulte-nos sobre ${f.shortName.toLowerCase()}.`, message, place: `familia-${f.slug}` })}`;
  const jsonLd = [{ '@type': 'ItemList', name: f.name, itemListElement: f.products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: site.url + productUrl(p), name: p.name })) }];
  return {
    title, description: fitDescription(f.description), body, jsonLd,
    breadcrumbs: [{ name: 'Equipamentos', href: '/equipamentos/' }, { name: f.shortName, href: familyUrl(f) }],
  };
}

export function product(ctx, p) {
  const { site } = ctx;
  const fullName = p.name;
  const title = fitTitle(fullName);
  const sells = p.services.includes('venda') || p.services.includes('locacao');
  const description = fitDescription(p.summary, sells ? (p.services.includes('locacao') ? ' Venda, locação e manutenção. EquimedPR, Curitiba.' : ' Venda e manutenção. EquimedPR, Curitiba.') : ' Manutenção pela EquimedPR, Curitiba.');
  const message = `Olá, EquimedPR! Vim pelo site e tenho interesse em:\n${fullName}\n${site.url}${productUrl(p)}\n\nPreciso de: (${p.services.map((s) => SERVICE_LABEL[s].toLowerCase()).join(' / ')})\n`;
  const related = p.familyRef.products.filter((x) => x.slug !== p.slug).slice(0, 3);
  const body = `
<article class="product container">
  <div class="product__side">
    ${p.image ? `<figure class="product__media frame">${img(ctx, `/assets/img/products/${p.image}.webp`, fullName, { lazy: false, sizes: '(min-width: 64rem) 40vw, 100vw' })}<figcaption>${p.condition === 'seminovo' ? 'Foto · equipamento seminovo do estoque EquimedPR' : p.condition === 'revisado' ? 'Foto · equipamento revisado do estoque EquimedPR' : p.condition === 'novo' ? 'Foto · produto EquimedPR' : 'Foto · equipamento atendido na bancada EquimedPR'}</figcaption></figure>` : `<figure class="product__media product__media--icon">${icon(p.familyRef.icon, 96)}<figcaption>Foto real em breve</figcaption></figure>`}
    ${USED.has(p.condition) ? `<div class="product__facts"><h2>Condição</h2><ul>${[`${conditionLabel(p)} em bancada`, 'Testado conforme a especificação da linha', `Garantia de ${site.warranty.used}`, 'Relatório de revisão acompanha o equipamento'].map((t) => `<li>${icon('check', 16)} <span>${t}</span></li>`).join('')}</ul></div>` : ''}
    ${independence(site)}
  </div>
  <div class="product__body">
    <p class="eyebrow"><a href="${familyUrl(p.familyRef)}">${esc(p.familyRef.name)}</a>${p.brandRef ? ` · <a href="${brandUrl(p.brandRef)}">${esc(p.brandRef.name)}</a>` : p.brand ? ` · ${esc(p.brand)}` : ''}</p>
    <h1>${esc(p.name)}</h1>
    ${p.model ? `<p class="product__model">${esc(p.model)}</p>` : ''}
    <ul class="status">
      ${p.services.includes('venda') ? `<li class="status__pill status__pill--ok">${icon('check', 16)} Disponível para venda</li>` : ''}
      ${p.services.includes('locacao') ? `<li class="status__pill status__pill--ok">${icon('check', 16)} Disponível para locação</li>` : ''}
      ${p.services.includes('manutencao') ? `<li class="status__pill status__pill--petrol">${icon('wrench', 16)} Atendido em manutenção</li>` : ''}
      ${USED.has(p.condition) ? `<li class="status__pill status__pill--warm">${icon('shield', 16)} ${conditionLabel(p)} · ${site.warranty.used} de garantia</li>` : ''}
    </ul>
    <div class="product__cta" data-fab-avoid>
      <a class="button button--whatsapp button--lg" href="${wa(site, message)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="produto">${icon('whatsapp', 20)} Solicitar orçamento pelo WhatsApp</a>
      <a class="button button--ghost button--lg" href="/contato/?produto=${encodeURIComponent(fullName)}">Enviar por e-mail</a>
    </div>
    <div class="prose">
      <p>${esc(p.summary)}</p>
      ${(p.paragraphs ?? []).map((t) => `<p>${esc(t)}</p>`).join('\n      ')}
      ${p.list ? `<h2>${esc(p.list.title)}</h2>${checklist(p.list.items)}` : ''}
      ${
        p.specs?.length
          ? `<h2>Especificações</h2>
      <table class="specs"><tbody>${p.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`
          : ''
      }
      ${p.familyRef.maintenance ? `<h2>Manutenção</h2><p>Atendemos ${esc(p.familyRef.shortName.toLowerCase())} desta linha em manutenção corretiva e preventiva. <a href="${maintenanceUrl(p.familyRef)}">Veja os defeitos mais comuns e o que fazemos</a>.</p>` : ''}
    </div>
  </div>
</article>
${
  related.length
    ? `<section class="section section--tint"><div class="container">
  <h2 class="section__title">Outros em ${esc(p.familyRef.shortName.toLowerCase())}</h2>
  <ul class="grid grid--3">${related.map((r) => productCard(ctx, r)).join('')}</ul>
</div></section>`
    : ''
}`;
  const image = p.image ? `${site.url}/assets/img/products/${p.image}.webp` : `${site.url}/assets/img/site/og-image.png`;
  const jsonLd = sells
    ? [{
        '@type': 'Product', name: fullName, image, description: p.summary,
        ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
        ...(p.model ? { model: p.model } : {}),
        category: p.familyRef.name,
        offers: {
          '@type': 'Offer', availability: 'https://schema.org/InStock',
          itemCondition: USED.has(p.condition) ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/NewCondition',
          priceCurrency: 'BRL', seller: { '@id': `${site.url}/#organization` }, url: site.url + productUrl(p),
        },
      }]
    : [{ '@type': 'Service', name: `Manutenção de ${fullName}`, serviceType: 'Manutenção', provider: { '@id': `${site.url}/#organization` }, areaServed: { '@type': 'Country', name: 'Brasil' }, description: p.summary }];
  return {
    title, description, body, jsonLd,
    ogType: sells ? 'product' : 'website',
    ogImage: p.image ? `/assets/img/products/${p.image}.webp` : undefined,
    breadcrumbs: [{ name: 'Equipamentos', href: '/equipamentos/' }, { name: p.familyRef.shortName, href: familyUrl(p.familyRef) }, { name: p.name, href: productUrl(p) }],
  };
}

/* ---------------- Brands ---------------- */
export function brandsPage(ctx) {
  const { site, copy, brands } = ctx;
  const b = copy.brands;
  const body = `
${pageHeader(b.heading, b.lead)}
<section class="section container">
  <h2 class="section__title">${esc(b.focusTitle)}</h2>
  <ul class="brand-grid">
    ${brands.filter((x) => x.focus).map((x) => brandTile(ctx, x)).join('\n    ')}
  </ul>
</section>
<section class="section section--tint"><div class="container">
  <h2 class="section__title">${esc(b.othersTitle)}</h2>
  <ul class="brand-grid brand-grid--compact">
    ${brands.filter((x) => !x.focus).map((x) => brandTile(ctx, x)).join('\n    ')}
  </ul>
  ${independence(site)}
</div></section>
${ctaBar(site)}`;
  return { title: b.title, description: b.description, body, breadcrumbs: [{ name: 'Equipamentos', href: '/equipamentos/' }, { name: 'Marcas', href: '/marcas/' }] };
}

export function brand(ctx, b) {
  const { site, families, products } = ctx;
  const fams = b.families.map((s) => families.find((f) => f.slug === s)).filter(Boolean);
  const list = products.filter((p) => p.brandSlug === b.slug);
  const message = `Olá, EquimedPR! Vim pelo site e tenho um equipamento ${b.name}.\n\nModelo: \nPreciso de: (manutenção / locação / compra / eletrônica)\n`;
  const title = fitTitle(b.focus ? `Assistência técnica ${b.name}: manutenção e equipamentos` : `Equipamentos ${b.name}: manutenção`);
  const description = fitDescription(b.description ?? `Assistência técnica independente em equipamentos ${b.name}: ${b.lead}`);
  const body = `
${pageHeader(b.focus ? `Assistência técnica em ${/^Equipamentos /.test(b.name) ? b.name.replace(/^Equipamentos /, 'equipamentos ') : `equipamentos ${b.name}`}` : `Equipamentos ${b.name}`, b.lead, { eyebrow: 'Assistência técnica independente', ctx, photoName: b.photo, photoAlt: b.photoAlt ?? b.name })}
<section class="section container service-layout">
  <div class="prose">
    ${(b.paragraphs ?? [`Atendemos equipamentos ${b.name} em manutenção, conforme a família do equipamento. Envie o modelo e o defeito pelo WhatsApp para a avaliação técnica.`]).map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    ${independence(site)}
    ${b.slug === 'stryker' ? landingLinks(ctx.services.manutencao.landings) + landingLinks(ctx.services.locacao.landings, '/locacao/').replace('<h2>Páginas específicas</h2>', '') : ''}
    ${fams.length ? `<h2>Famílias atendidas</h2><ul class="pills">${fams.map((f) => `<li><a href="${f.maintenance ? maintenanceUrl(f) : familyUrl(f)}">${esc(f.shortName)}</a></li>`).join('')}</ul>` : ''}
    ${(() => { const rows = fams.filter((f) => f.maintenance).map((f) => { const m = f.maintenance.brands.find((x) => x.slug === b.slug || (b.slug === 'conmed' && x.slug === 'linvatec') || (b.slug === 'nacionais-e-chineses' && x.slug === null && /nacionais/i.test(x.brand))); return m ? { head: `<a class="mcard__head mcard__head--icon" href="${maintenanceUrl(f)}" aria-label="${esc(f.shortName)}">${icon(f.icon, 26)}</a>`, name: f.shortName, models: m.models } : null; }).filter(Boolean); return rows.length ? `<h2>Modelos atendidos</h2>${modelCards(ctx, rows)}` : ''; })()}
  </div>
  ${aside(site, { message, place: `marca-${b.slug}` })}
</section>
${list.length ? `<section class="section section--tint"><div class="container"><h2 class="section__title">Equipamentos ${esc(b.name)} no site</h2><ul class="grid grid--3">${list.map((p, i) => productCard(ctx, p, { eager: i < 3 })).join('')}</ul></div></section>` : ''}
${ctaBar(site, { title: `Tem um equipamento ${b.name} parado?`, message, place: `marca-${b.slug}-cta` })}`;
  return {
    title, description, body,
    jsonLd: [{ '@type': 'Service', name: `Assistência técnica em equipamentos ${b.name}`, serviceType: 'Manutenção', provider: { '@id': `${site.url}/#organization` }, areaServed: { '@type': 'Country', name: 'Brasil' }, description }],
    breadcrumbs: [{ name: 'Equipamentos', href: '/equipamentos/' }, { name: 'Marcas', href: '/marcas/' }, { name: b.name, href: brandUrl(b) }],
  };
}

/* ---------------- Articles ---------------- */
export function articles(ctx) {
  const { site, copy, articles } = ctx;
  const c = copy.conteudo;
  const body = `
${pageHeader(c.heading, c.lead)}
<section class="section container">
  <ul class="grid grid--3">
    ${articles.map((a) => articleCard(a, { level: 2, ctx })).join('\n    ')}
  </ul>
</section>
${ctaBar(site)}`;
  return { title: c.title, description: c.description, body, breadcrumbs: [{ name: 'Conteúdo técnico', href: '/conteudo/' }] };
}

export function article(ctx, a) {
  const { site, families, articles } = ctx;
  const fams = a.families.map((s) => families.find((f) => f.slug === s)).filter(Boolean);
  const others = articles.filter((x) => x.slug !== a.slug).slice(0, 3);
  const body = `
<article class="article container">
  <header class="article__head">
    <p class="eyebrow"><a href="/conteudo/">Conteúdo técnico</a> · ${esc(a.readingMinutes)} min de leitura</p>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.description)}</p>
    <p class="small">Publicado em <time datetime="${a.date}">${new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</time> pela equipe técnica da EquimedPR.</p>
  </header>
  <div class="article__grid">
    <div class="prose">
      ${a.sections.map((s) => `<h2>${esc(s.h)}</h2>${(s.p ?? []).map((p) => `<p>${esc(p)}</p>`).join('')}${s.list ? `<ul>${s.list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}`).join('\n      ')}
      ${fams.length ? `<h2>Páginas relacionadas</h2><ul class="pills">${fams.map((f) => `<li><a href="${f.maintenance ? maintenanceUrl(f) : familyUrl(f)}">${esc(f.maintenance ? f.maintenance.title : f.name)}</a></li>`).join('')}</ul>` : ''}
    </div>
    ${aside(site, { title: 'Fale com a equipe técnica', text: 'Dúvida sobre o seu equipamento? Envie marca, modelo e o sintoma.', place: `artigo-${a.slug}` })}
  </div>
</article>
<section class="section section--tint"><div class="container"><h2 class="section__title">Mais conteúdo técnico</h2><ul class="grid grid--3">${others.map((x) => articleCard(x, { ctx })).join('')}</ul></div></section>
${ctaBar(site)}`;
  return {
    title: fitTitle(a.metaTitle), description: fitDescription(a.description), body, ogType: 'article',
    jsonLd: [{ '@type': 'TechArticle', headline: a.title, description: a.description, datePublished: a.date, dateModified: a.date, inLanguage: 'pt-BR', author: { '@id': `${site.url}/#organization` }, publisher: { '@id': `${site.url}/#organization` }, mainEntityOfPage: site.url + articleUrl(a) }],
    breadcrumbs: [{ name: 'Conteúdo técnico', href: '/conteudo/' }, { name: a.title, href: articleUrl(a) }],
  };
}

/* ---------------- About ---------------- */
export function about(ctx) {
  const { site, copy } = ctx;
  const a = copy.about;
  const body = `
${pageHeader(a.heading, a.lead, { ctx, photoName: 'luvas-bancada-solda-43', photoAlt: 'Técnico de luvas soldando um equipamento na bancada da EquimedPR' })}
<section class="section container service-layout">
  <div class="prose">
    ${a.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>${esc(copy.whySolutions.title)}</h2>
    <p><strong>${esc(copy.whySolutions.lead)}</strong></p>
    ${copy.whySolutions.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <p>${esc(copy.whySolutions.close)}</p>
    <h2>${esc(a.valuesTitle)}</h2>
    <ul class="modes">${a.values.map((v) => `<li><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join('')}</ul>
    ${independence(site)}
  </div>
  ${aside(site, { place: 'sobre' })}
</section>
${ctaBar(site)}`;
  return { title: a.title, description: a.description, body, jsonLd: [{ '@type': 'AboutPage', name: a.heading, url: `${site.url}/sobre/` }], breadcrumbs: [{ name: 'Sobre', href: '/sobre/' }] };
}

/* ---------------- Contact ---------------- */
export function contact(ctx) {
  const { site, copy } = ctx;
  const c = copy.contact;
  const a = site.address;
  const body = `
${pageHeader(c.heading, c.lead)}
<section class="section container contact-layout">
  <form class="contact-form" id="contact-form" method="post" data-whatsapp="${site.whatsapp.number}" data-email="${site.email}">
    <div class="field">
      <label for="f-nome">Nome</label>
      <input id="f-nome" name="nome" type="text" autocomplete="name" required minlength="2">
    </div>
    <div class="field">
      <label for="f-empresa">Empresa / hospital / clínica <span class="optional">(opcional)</span></label>
      <input id="f-empresa" name="empresa" type="text" autocomplete="organization">
    </div>
    <div class="field">
      <label for="f-telefone">Telefone / WhatsApp</label>
      <input id="f-telefone" name="telefone" type="tel" autocomplete="tel" inputmode="tel" required>
    </div>
    <div class="field">
      <label for="f-assunto">Preciso de</label>
      <select id="f-assunto" name="assunto" required>
        <option value="Manutenção">Manutenção / assistência técnica</option>
        <option value="Locação">Locação de perfuradores e serras</option>
        <option value="Compra">Compra de equipamento</option>
        <option value="Eletrônica">Eletrônica</option>
        <option value="Outro">Outro assunto</option>
      </select>
    </div>
    <div class="field">
      <label for="f-equipamento">Equipamento (marca e modelo; na manutenção, também o número de série)</label>
      <input id="f-equipamento" name="equipamento" type="text" placeholder="Ex.: Perfurador Stryker System 7">
    </div>
    <div class="field">
      <label for="f-mensagem">Mensagem</label>
      <textarea id="f-mensagem" name="mensagem" rows="5" required minlength="4" placeholder="Na manutenção, descreva o defeito. Na compra ou locação, a aplicação e a configuração desejada."></textarea>
    </div>
    <div class="contact-form__actions">
      <button class="button button--whatsapp button--lg" type="submit" value="whatsapp" name="via">${icon('whatsapp', 20)} Enviar pelo WhatsApp</button>
      <button class="button button--ghost button--lg" type="submit" value="email" name="via">Enviar por e-mail</button>
    </div>
    <p class="small">O envio abre o WhatsApp ou o seu programa de e-mail com a mensagem pronta. Este site não armazena os dados do formulário. <a href="/privacidade/">Política de privacidade</a>.</p>
    <noscript><p class="small">Com JavaScript desativado, envie diretamente para <a href="mailto:${site.email}">${esc(site.email)}</a> ou pelo <a href="${wa(site)}">WhatsApp</a>.</p></noscript>
  </form>
  <aside class="aside-card">
    <h2>Canais de atendimento</h2>
    <p>${icon('whatsapp', 18)} <a href="${wa(site)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-place="contato">WhatsApp ${esc(site.whatsapp.display)}</a></p>
    ${site.phones.map((p) => `<p>${icon('phone', 18)} <a href="tel:${p.e164}" data-track="phone_click">${esc(p.display)}</a></p>`).join('\n    ')}
    <p>${icon('mail', 18)} <a href="mailto:${site.email}" data-track="email_click">${esc(site.email)}</a></p>
    <p>${icon('clock', 18)} ${esc(site.openingHoursDisplay)}</p>
    <h2>Endereço</h2>
    <address>
      <p>${icon('pin', 18)} ${esc(a.street)}<br>${esc(a.neighborhood)}, ${esc(a.city)} - ${esc(a.state)}<br>CEP ${esc(a.postalCode)}</p>
    </address>
    <a class="button button--ghost button--block" href="${a.mapsUrl}" target="_blank" rel="noopener">${icon('map', 18)} Abrir no Google Maps</a>
    <p class="small">${icon('truck', 16)} Recebemos equipamentos de todo o Brasil por transportadora. Combine o envio pelo WhatsApp antes de despachar.</p>
  </aside>
</section>`;
  return {
    title: c.title, description: c.description, body,
    jsonLd: [{ '@type': 'ContactPage', name: c.heading, url: `${site.url}/contato/` }],
    breadcrumbs: [{ name: 'Contato', href: '/contato/' }],
  };
}

/* ---------------- Privacy ---------------- */
export function privacy(ctx) {
  const { site, copy } = ctx;
  const p = copy.privacy;
  const an = site.analytics ?? {};
  const body = `
${pageHeader(p.heading, 'Como tratamos os dados de quem entra em contato pelo site e quais cookies podem ser usados.')}
<section class="section container prose">
  <p class="small">Última atualização: <time datetime="${p.updated}">${new Date(p.updated + 'T12:00:00').toLocaleDateString('pt-BR')}</time>.</p>
  <h2>Quem somos</h2>
  <p>${esc(site.legalName)} (${esc(site.name)}), ${esc(site.address.street)}, ${esc(site.address.neighborhood)}, ${esc(site.address.city)} - ${esc(site.address.state)}, CEP ${esc(site.address.postalCode)}. Contato: <a href="mailto:${site.email}">${esc(site.email)}</a>.</p>
  <h2>Dados que recebemos</h2>
  <p>Este site não possui banco de dados nem armazena formulários. O formulário de contato monta uma mensagem e a abre no seu WhatsApp ou no seu programa de e-mail; os dados seguem diretamente para os nossos canais de atendimento (WhatsApp Business e e-mail), onde ficam guardados pelo tempo necessário para responder, orçar e executar o serviço, e pelos prazos legais de guarda de documentos fiscais e de garantia.</p>
  <p>Os dados tratados são os que você informa: nome, empresa, telefone, e-mail, equipamento e descrição do problema. A base legal é a execução de procedimentos preliminares ao contrato e o legítimo interesse em responder ao seu pedido (LGPD, art. 7º, V e IX).</p>
  <h2>Cookies e medição</h2>
  ${an.ga4MeasurementId || an.metaPixelId
    ? `<p>Com o seu consentimento, este site usa ${[an.ga4MeasurementId && 'o Google Analytics 4', an.metaPixelId && 'o Pixel da Meta'].filter(Boolean).join(' e ')} para medir visitas e a origem dos contatos (cliques em WhatsApp, telefone e formulário). Nenhum desses serviços é carregado antes de você aceitar no aviso de cookies, e a escolha pode ser alterada a qualquer momento abaixo.</p>
  <p><button class="button button--ghost" type="button" data-consent="reset">Alterar minha escolha de cookies</button></p>`
    : `<p>No momento este site não usa cookies de medição nem de publicidade. Se isso mudar, um aviso de consentimento será exibido e esta página será atualizada.</p>`}
  <p>Cookies estritamente necessários: o site guarda no seu navegador apenas a sua escolha sobre cookies, quando houver aviso de consentimento.</p>
  <h2>Compartilhamento</h2>
  <p>Não vendemos nem cedemos dados pessoais. Dados podem ser compartilhados com transportadoras (para envio e devolução de equipamentos) e com provedores de serviço essenciais (hospedagem, e-mail, WhatsApp), limitados ao necessário.</p>
  <h2>Seus direitos</h2>
  <p>Você pode pedir confirmação, acesso, correção, anonimização ou eliminação dos seus dados, e revogar o consentimento, pelo e-mail <a href="mailto:${site.email}">${esc(site.email)}</a>. Respondemos nos prazos previstos na LGPD (Lei 13.709/2018).</p>
  <h2>Links e marcas</h2>
  <p>Links externos (WhatsApp, Google Maps, Facebook) estão sujeitos às políticas dos respectivos serviços. ${esc(site.independenceNotice)}</p>
  <h2 id="creditos">Créditos de imagens</h2>
  <p>Fotos de produtos: acervo EquimedPR. Fotos de ambiente cirúrgico, usadas com atribuição conforme a licença de cada autor:</p>
  <ul>${ctx.credits.map((c) => `<li><a href="${c.source}" rel="noopener">${esc(c.title)}</a>, ${esc(c.author)}, ${c.licenseUrl ? `<a href="${c.licenseUrl}" rel="noopener">${esc(c.license)}</a>` : esc(c.license)}, via Wikimedia Commons.</li>`).join('')}</ul>
</section>`;
  return { title: p.title, description: p.description, body, breadcrumbs: [{ name: 'Privacidade', href: '/privacidade/' }] };
}

/* ---------------- 404 and redirects ---------------- */
export function notFound(ctx) {
  const { site } = ctx;
  const body = `
<section class="section container prose">
  <h1>Página não encontrada</h1>
  <p>O endereço pode ter mudado com o novo site. Use o menu ou os atalhos abaixo.</p>
  <p class="actions"><a class="button button--primary" href="/">Página inicial</a> <a class="button button--ghost" href="/equipamentos/">Equipamentos</a> <a class="button button--ghost" href="/manutencao/">Manutenção</a> <a class="button button--ghost" href="/contato/">Contato</a></p>
</section>`;
  return { title: `Página não encontrada | ${site.name}`, description: 'A página solicitada não existe.', body, noindex: true };
}

export function redirect(ctx, to, name) {
  const body = `
<section class="section container prose">
  <h1>Esta página mudou de endereço</h1>
  <p>Você será levado para <a href="${to}">${esc(name)}</a>.</p>
</section>`;
  return { title: `${name} | ${ctx.site.name}`, description: `O endereço desta página mudou. Novo endereço: ${to}.`, body, noindex: true, redirect: to, canonical: to };
}
