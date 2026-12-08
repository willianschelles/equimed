# Virada do domínio: Heroku → Cloudflare

Situação em 04/12/2026 (`dig`, `heroku`):

| Item | Hoje |
|---|---|
| Registro | Registro.br (status ACTIVE) |
| Servidores DNS | PointDNS (`*.pointhq.com`), add-on de DNS do app Heroku |
| `www.equimedpr.com.br` | CNAME → `functional-jaguar-….herokudns.com` (app Heroku `equimedpr`, Django) |
| `equimedpr.com.br` (sem www) | **sem registro A**: não abre |
| MX / TXT | nenhum (o e-mail é Gmail, nada a migrar) |
| Custo atual | dyno Basic + Postgres essential-0, cerca de US$ 12/mês |

Destino: **Cloudflare Workers, só arquivos estáticos** (plano Free). Requisições a arquivos estáticos são grátis e
sem limite, e o serviço entrega 301 reais (arquivo `_redirects`), CDN, HTTPS e o redirecionamento do domínio sem www.
O DNS sai do Heroku de qualquer forma, porque a zona vive num add-on do app que vai ser apagado.

## O que já está pronto no repositório

- `wrangler.jsonc`: o Worker `equimedpr`, só com arquivos estáticos (sem código no servidor).
- `.github/workflows/deploy-cloudflare.yml`: a cada push na `main`, faz o build do domínio real e a auditoria de
  SEO. Publica na Cloudflare quando os secrets existirem; até lá, só avisa que pulou o deploy.
- O build gera `dist/_redirects` (301 de todos os 69 endereços do site antigo) e `dist/_headers` (`noindex` no
  endereço de teste `*.workers.dev` e cabeçalhos básicos de segurança).
- `tools/verify-deploy.mjs` (`npm run check:deploy`): confere de fora os redirects, o 404, robots, sitemap,
  cabeçalhos e, no domínio real, os redirecionamentos de sem-www e de http para `https://www`.
- O backup completo do app Heroku (código, config, banco, imagens do Cloudinary) foi feito em 04/12/2026 e fica
  fora deste repositório.

## Passo a passo

**1. Conta Cloudflare (plano Free)** com o e-mail da empresa e verificação em duas etapas. Um site futuro de
outra empresa vai para outra conta do mesmo login (*Create Account* no seletor de contas), com o próprio token.
Quem vai cuidar do site entra como membro (*Manage Account → Members*).

**2. Token e secrets do GitHub.**
- *My Profile → API Tokens → Create Token*, modelo **Edit Cloudflare Workers**. Em *Account Resources*, a conta
  deste site; em *Zone Resources*, *All zones from an account* → essa mesma conta (o passo 5 liga o domínio ao
  Worker com esse token, que não alcança os domínios de outras contas).
- O *Account ID* aparece em *Workers & Pages*, na coluna da direita.
- No terminal, dentro do repositório: `gh secret set CLOUDFLARE_API_TOKEN` e `gh secret set CLOUDFLARE_ACCOUNT_ID`.
- *Actions → Deploy (Cloudflare) → Run workflow*. O primeiro deploy cria o Worker e o endereço de teste
  `https://equimedpr.<subdominio-da-conta>.workers.dev`.

**3. Testar no endereço de teste.**
`node tools/verify-deploy.mjs --site https://equimedpr.<subdominio>.workers.dev` precisa terminar com 0 falhas.
Olhar também no celular. Esse endereço responde com `X-Robots-Tag: noindex`, então o Google não o indexa.

**4. Levar o DNS para a Cloudflare, sem mudar o site.**
- *Add a domain* → `equimedpr.com.br` → plano Free. Na revisão dos registros importados, deixar **só** o
  `www` CNAME → `functional-jaguar-jt62cl99qigo9zf7c0x8j835.herokudns.com` em **DNS only** (nuvem cinza), para o
  Heroku continuar servindo com o próprio certificado. Apagar qualquer outro registro importado.
- No Registro.br (conta do titular do domínio): *equimedpr.com.br → DNS → Alterar servidores DNS* → os dois
  servidores que a Cloudflare mostrar.
- Esperar a zona ficar **Active** na Cloudflare (minutos a 24 h). Nada muda para quem visita: o DNS antigo e o
  novo apontam para o mesmo Heroku.

**5. Virada (minutos; de preferência à noite).**
1. Cloudflare → *DNS*: apagar o CNAME `www` que aponta para o Heroku.
2. Em `wrangler.jsonc`, descomentar `routes` e mudar `workers_dev` para `false`. Push na `main`: o deploy liga
   `www.equimedpr.com.br` ao Worker e cria o registro DNS e o certificado. O `www` fica fora do ar só entre o
   item 1 e o fim desse deploy (1 a 2 minutos). Se o deploy recusar o domínio por falta de permissão do token,
   o mesmo resultado sai pelo painel: *Workers & Pages → equimedpr → Settings → Domains & Routes → Add →
   Custom domain* → `www.equimedpr.com.br`.
Os itens 3 e 4 não mexem no `www` e podem ser feitos antes da virada, assim que a zona estiver Active: o domínio
sem www passa a redirecionar para o `www`, que ainda é o Heroku.
3. Domínio sem www: em *DNS*, criar `AAAA` `@` → `100::` **Proxied** (nuvem laranja; é um endereço reservado,
   a Cloudflare responde antes). Em *Rules → Redirect Rules → Create rule*, escolher *Custom filter expression*:
   - expressão: `(http.host eq "equimedpr.com.br")`
   - URL de destino *Dynamic*: `concat("https://www.equimedpr.com.br", http.request.uri.path)`
   - status 301, *Preserve query string* marcado.
4. *SSL/TLS → Edge Certificates*: ligar **Always Use HTTPS**.

**6. Conferir.**
`npm run check:deploy` (0 falhas) e `npm run check:seo:live`. No navegador: `https://www.equimedpr.com.br/`,
`https://equimedpr.com.br/` (vai para o www) e um endereço antigo como `https://www.equimedpr.com.br/about`
(vai para `/sobre/`).

**7. Google.**
- Search Console: *Adicionar propriedade → Domínio* → `equimedpr.com.br`. A verificação é um registro TXT, que a
  Cloudflare adiciona sozinha se for autorizada na tela do Google. Enviar o sitemap
  `https://www.equimedpr.com.br/sitemap.xml` e pedir a inspeção da home.
- Google Business Profile: conferir se o site é `https://www.equimedpr.com.br/`.

**8. Desligar o Heroku (depois de uma semana estável).**
- `heroku maintenance:on -a equimedpr` e `heroku ps:scale web=0 -a equimedpr` (o custo do dyno para aqui).
- Sem pendências, `heroku apps:destroy -a equimedpr --confirm equimedpr`. Os add-ons (Postgres, PointDNS,
  Cloudinary, SendGrid) são apagados junto, e as credenciais deles deixam de valer. Se o mesmo usuário ou senha
  do SendGrid ou do Cloudinary for usado em outro lugar, trocar lá também.

**9. GitHub.**
Apagar `.github/workflows/deploy.yml` (GitHub Pages), desligar *Settings → Pages* e tornar o repositório privado.
Depois disso, o `BASE_PATH` e o `publishCname` do build só servem para o preview local e podem sair.

## Se algo der errado

- Até o passo 4 inclusive, nada muda para quem visita.
- Depois do passo 5: recriar o CNAME `www` → `functional-jaguar-….herokudns.com` (DNS only) e tirar o domínio do
  Worker (*Workers & Pages → equimedpr → Settings → Domains & Routes*). O Heroku continua no ar até o passo 8.
- Em último caso, voltar os servidores DNS para os do PointDNS no Registro.br, enquanto o app Heroku existir.
