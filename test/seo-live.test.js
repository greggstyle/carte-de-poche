'use strict';
/* Le site en ligne dit-il la même chose que le dépôt ? Ne tourne que sur demande :
     SEO_LIVE=1 node --test test/seo-live.test.js
   Sur un aperçu Vercel, avant de fusionner :
     SEO_LIVE=1 SEO_BASE=https://adresse-de-l-apercu.vercel.app node --test test/seo-live.test.js
   Sur un aperçu, deux écarts sont normaux et acceptés : Vercel ajoute l'en-tête « X-Robots-Tag: noindex »
   à toutes les pages, et le paiement peut y être coupé (variables Stripe absentes).
   Si l'aperçu répond 401 (aperçu protégé), lance le contrôle sur la production, après la fusion.
   Sans SEO_LIVE=1, tout est sauté : la suite habituelle reste sans réseau. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const LIVE = process.env.SEO_LIVE === '1';
const SITE = 'https://www.cartedepoche.fr';
const BASE = (process.env.SEO_BASE || SITE).replace(/\/$/, '');
const PROD = BASE === SITE;
const opt = { skip: LIVE ? false : 'hors ligne (SEO_LIVE=1 pour lancer)' };
const get = (p) => fetch(BASE + p, { redirect: 'manual', headers: { 'User-Agent': 'carte-de-poche-tests' } });
const type = (r) => r.headers.get('content-type') || '';
const robotsTag = (r) => r.headers.get('x-robots-tag') || '';

/* le prix normal noté par Greg à côté de PRICE_STANDARD dans .env.example, en nombre */
function prixNormal() {
  const m = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8').match(/^PRICE_STANDARD=.*\(([0-9]+(?:,[0-9]{2})?) EUR TTC\)/m);
  assert.ok(m, '.env.example ne donne plus le prix normal à côté de PRICE_STANDARD');
  return Number(m[1].replace(',', '.'));
}

test('en ligne : robots.txt, sitemap.xml et llms.txt répondent', opt, async () => {
  const robots = await get('/robots.txt');
  assert.equal(robots.status, 200, '/robots.txt répond ' + robots.status);
  assert.match(await robots.text(), /^Sitemap: https:\/\/www\.cartedepoche\.fr\/sitemap\.xml$/m, '/robots.txt ne déclare pas le plan du site');
  const map = await get('/sitemap.xml');
  assert.equal(map.status, 200, '/sitemap.xml répond ' + map.status);
  assert.match(type(map), /xml/, '/sitemap.xml n\u2019est pas servi comme du XML');
  const llms = await get('/llms.txt');
  assert.equal(llms.status, 200, '/llms.txt répond ' + llms.status);
  assert.match(type(llms), /text\/plain/, '/llms.txt n\u2019est pas servi en texte');
  assert.match(type(llms), /utf-8/i, '/llms.txt doit être servi en UTF-8, sinon les accents cassent');
  assert.match(robotsTag(llms), /noindex/i, '/llms.txt doit porter l\u2019en-tête X-Robots-Tag: noindex (bloc headers de vercel.json) : il est fait pour les assistants, pas pour les résultats de recherche');
  assert.ok((await llms.text()).startsWith('# Carte de poche'), '/llms.txt ne commence pas par son titre');
});

test('en ligne : chaque adresse du plan du site répond 200, sans noindex, avec la bonne canonique', opt, async () => {
  const xml = await (await get('/sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0, 'sitemap.xml ne liste aucune adresse');
  for (const loc of locs) {
    assert.ok(loc.startsWith(SITE + '/'), loc + ' n\u2019est pas sur ' + SITE);
    const r = await get(loc.slice(SITE.length));
    assert.equal(r.status, 200, loc + ' répond ' + r.status);
    /* sur un aperçu, Vercel ajoute lui-même cet en-tête : on ne le contrôle qu'en production */
    if (PROD) assert.ok(!/noindex/i.test(robotsTag(r)), loc + ' : en-tête X-Robots-Tag noindex');
    const h = await r.text();
    assert.ok(!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(h), loc + ' est en noindex');
    assert.ok(h.includes('<link rel="canonical" href="' + loc + '">'), loc + ' : la canonique n\u2019est pas ' + loc);
  }
});

test('en ligne : une adresse inconnue renvoie la page 404 du site, avec le statut 404', opt, async () => {
  const r = await get('/page-qui-n-existe-pas-' + Date.now());
  assert.equal(r.status, 404, 'une adresse inconnue répond ' + r.status + ' au lieu de 404');
  assert.match(await r.text(), /href="\/app"/, 'la page 404 ne propose pas de lien vers /app');
});

test('en ligne : le prix écrit dans la page est le prix réellement demandé', opt, async () => {
  const d = await (await get('/api/pricing')).json();
  /* sur un aperçu, le paiement peut être coupé faute de variables Stripe : rien à comparer */
  if (!PROD && d.enabled !== true) return;
  assert.equal(d.enabled, true, '/api/pricing répond enabled:false (' + (d.reason || 'sans raison') + ') : le paiement est coupé alors que la description, le HTML servi et llms.txt annoncent un prix');
  if (d.tier !== 'standard') return; /* offre temporaire : le script de la page affiche le prix réduit */
  assert.equal(d.amount, prixNormal(), 'Stripe demande ' + d.amount + ' € alors que .env.example et les pages annoncent ' + prixNormal() + ' €');
  const home = await (await get('/')).text();
  const m = home.match(/<script type="application\/ld\+json" id="ld-site">([\s\S]*?)<\/script>/);
  assert.ok(m, 'le bloc ld-site est absent de la page d\u2019accueil en ligne');
  const offer = JSON.parse(m[1])['@graph'].find((n) => n['@type'] === 'WebApplication').offers;
  assert.equal(Number(offer.price), d.amount, 'ld-site annonce ' + offer.price + ' alors que Stripe demande ' + d.amount);
  assert.equal(offer.priceCurrency, String(d.currency).toUpperCase(), 'ld-site : la devise ne correspond pas');
});

test('en ligne : icône et image de partage servies', opt, async () => {
  const ico = await get('/favicon.svg');
  assert.equal(ico.status, 200, '/favicon.svg répond ' + ico.status);
  assert.match(type(ico), /svg/, '/favicon.svg n\u2019est pas servi comme un SVG');
  const og = await get('/media/og.jpg');
  assert.equal(og.status, 200, '/media/og.jpg répond ' + og.status);
  assert.match(type(og), /image\/jpeg/, '/media/og.jpg n\u2019est pas servi comme un JPEG');
});
