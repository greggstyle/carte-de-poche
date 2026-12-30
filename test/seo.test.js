'use strict';
/* Bases SEO et GEO du site. Se lance avec les autres tests : node --test test/*.test.js
   Échoue si un fichier pour les moteurs manque, si une page perd ses balises, si une donnée
   structurée n'est plus visible dans la page, ou si un prix écrit en dur n'est plus le prix normal.
   Aucun accès réseau ici : la comparaison avec le site en ligne est dans test/seo-live.test.js. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.cartedepoche.fr';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const exists = (f) => fs.existsSync(path.join(ROOT, f));
/* espaces insécables et signe euro, écrits en HTML ou en Unicode, ramenés à une forme simple */
const flat = (s) => s.replace(/&nbsp;|&#160;|&#xa0;|&#8239;|&#x202f;|[\u00a0\u202f]/gi, ' ').replace(/&euro;|&#8364;|&#x20ac;/gi, '€');
const esc = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');

/* toutes les pages HTML servies : la racine et ses sous-dossiers, hors outils et dépendances.
   Un fichier de validation Google (google<code>.html) n'est pas une page du site : il est ignoré. */
const SKIP = new Set(['node_modules', 'test', 'vendor', 'api', 'lib', 'media']);
function htmlFiles(dir) {
  let out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP.has(e.name)) out = out.concat(htmlFiles(rel)); }
    else if (e.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(e.name)) out.push(rel);
  }
  return out.sort();
}
/* adresse publique d'un fichier, avec cleanUrls de vercel.json : index.html -> son dossier, x.html -> /x */
function urlOf(file) {
  return SITE + '/' + file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
}
function tag(html, re) { const m = html.match(re); return m ? m[1] : null; }
const title = (h) => tag(h, /<title>([^<]*)<\/title>/i);
const meta = (h, attr, name) => tag(h, new RegExp('<meta\\s+' + attr + '="' + esc(name) + '"\\s+content="([^"]*)"', 'i'));
const canonical = (h) => tag(h, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
const noindex = (h) => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(h);
/* le texte que voit un visiteur : le corps de la page, sans scripts ni balises */
function visible(html) {
  const body = html.slice(html.search(/<body[\s>]/i));
  return flat(body.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&')).replace(/\s+/g, ' ');
}
const LD_RE = /<script type="application\/ld\+json" id="ld-site">([\s\S]*?)<\/script>/;
function ld(html) {
  const m = html.match(LD_RE);
  assert.ok(m, 'index.html : le bloc <script type="application/ld+json" id="ld-site"> manque');
  return JSON.parse(m[1]);
}
const node = (g, type) => g['@graph'].find((n) => n['@type'] === type);
/* largeur et hauteur d'un JPEG, lues dans son en-tête */
function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
/* Le prix normal de référence : celui que Greg note à côté de PRICE_STANDARD dans .env.example. */
function prixNormal() {
  const m = read('.env.example').match(/^PRICE_STANDARD=.*\(([0-9]+(?:,[0-9]{2})?) EUR TTC\)/m);
  assert.ok(m, '.env.example ne donne plus le prix normal à côté de PRICE_STANDARD, sous la forme « (4,99 EUR TTC) »');
  return m[1];
}
/* fichiers où tout montant en euros doit être le prix normal (les pages juridiques ont leurs propres montants) */
const PRIX_SURVEILLES = ['index.html', 'app/index.html', '404.html', 'llms.txt'];
/* un montant : « 4,99 € », « 4,99 EUR », « 5 euros », mais aussi « €4.99 » */
const MONTANT = /(\d+(?:[.,]\d{1,2})?)\s?(?:€|EUR\b|euros?\b)|(?:€|EUR)\s?(\d+(?:[.,]\d{1,2})?)/g;

/* Un chiffre se compare avec le mot qui le suit : « 7 tailles », « 3 mm », « 24 h ». Sinon le 7 de
   « 7 tailles » serait trouvé dans « 97432 ». La ponctuation coupe : un chiffre en fin de phrase est cherché seul.
   Renvoie ce que le texte annonce et que la page ne dit pas. */
const mots = (s) => flat(s).toLowerCase().replace(/[^0-9a-zà-ÿœ×]+/g, ' ').trim();
function chiffresAbsents(texte, page) {
  const hay = ' ' + mots(page) + ' ';
  const out = [];
  for (const bout of flat(texte).split(/[.;:!?,](?=\s|$)|[()«»\n]/)) {
    for (const m of mots(bout).matchAll(/(?<![0-9a-zà-ÿœ])\d+(?: [^ ]+)?/g)) if (!hay.includes(' ' + m[0] + ' ')) out.push(m[0]);
  }
  return out;
}

test('robots.txt : tout est ouvert et le plan du site est déclaré', () => {
  assert.ok(exists('robots.txt'), 'robots.txt manque à la racine');
  const lines = read('robots.txt').split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  assert.ok(lines.some((l) => /^user-agent:\s*\*$/i.test(l)), 'robots.txt : il manque « User-agent: * »');
  const closed = lines.filter((l) => /^disallow\s*:\s*\S/i.test(l));
  assert.deepEqual(closed, [], 'robots.txt ferme un chemin. L\u2019accueil lit son prix sur /api/pricing et le site veut être lu par les moteurs et les assistants IA : vois avec Greg avant de fermer quoi que ce soit');
  assert.ok(lines.includes('Sitemap: ' + SITE + '/sitemap.xml'), 'robots.txt ne déclare pas ' + SITE + '/sitemap.xml');
});

test('sitemap.xml : exactement les pages indexables, à leur adresse canonique', () => {
  assert.ok(exists('sitemap.xml'), 'sitemap.xml manque à la racine');
  const xml = read('sitemap.xml');
  assert.match(xml.trim(), /<\/urlset>$/, 'sitemap.xml doit se terminer par </urlset> : le fichier est coupé ou mal fermé');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const wanted = htmlFiles('').filter((f) => f !== '404.html' && !noindex(read(f))).map(urlOf).sort();
  assert.deepEqual(locs, wanted, 'sitemap.xml doit lister toutes les pages sans noindex, et seulement elles');
  const today = new Date().toISOString().slice(0, 10);
  for (const m of xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) {
    assert.match(m[1], /^\d{4}-\d{2}-\d{2}$/, 'sitemap.xml : lastmod doit être une date AAAA-MM-JJ');
    assert.ok(m[1] <= today, 'sitemap.xml : lastmod ' + m[1] + ' est dans le futur');
  }
});

test('chaque page a son titre, sa description, son adresse canonique et ses balises de partage', () => {
  const titles = new Map(), descs = new Map();
  for (const f of htmlFiles('')) {
    const h = read(f);
    assert.match(h, /<html lang="fr">/, f + ' : <html lang="fr"> manque');
    const t = title(h), d = meta(h, 'name', 'description');
    assert.ok(t && t.trim(), f + ' : pas de <title>');
    assert.ok(d && d.trim(), f + ' : pas de meta description');
    assert.ok(!titles.has(t), f + ' a le même titre que ' + titles.get(t)); titles.set(t, f);
    assert.ok(!descs.has(d), f + ' a la même description que ' + descs.get(d)); descs.set(d, f);
    assert.match(h, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/, f + ' : l\u2019icône doit être /favicon.svg');
    assert.ok(!/rel="icon" href="data:/.test(h), f + ' : icône en data:, que Google ne peut pas explorer');
    if (f === '404.html') {
      assert.ok(noindex(h), '404.html doit être en noindex');
      assert.equal(canonical(h), null, '404.html ne doit pas avoir de canonical');
      continue;
    }
    const url = urlOf(f);
    assert.equal(canonical(h), url, f + ' : canonical attendue ' + url);
    assert.equal(meta(h, 'property', 'og:url'), url, f + ' : og:url attendue ' + url);
    for (const p of ['og:title', 'og:description', 'og:type', 'og:site_name', 'og:locale']) assert.ok(meta(h, 'property', p), f + ' : ' + p + ' manque');
    assert.equal(meta(h, 'name', 'twitter:card'), 'summary_large_image', f + ' : twitter:card manque');
    const img = meta(h, 'property', 'og:image');
    assert.ok(img && img.startsWith(SITE + '/'), f + ' : og:image doit être une adresse complète sur ' + SITE);
    assert.ok(exists(img.slice(SITE.length + 1)), f + ' : og:image pointe vers un fichier absent (' + img + ')');
    const tw = meta(h, 'name', 'twitter:image');
    if (tw !== null) assert.ok(tw.startsWith(SITE + '/') && exists(tw.slice(SITE.length + 1)), f + ' : twitter:image pointe vers un fichier absent (' + tw + ')');
    if (!noindex(h)) {
      const df = flat(d);
      assert.ok(t.length <= 65, f + ' : titre de ' + t.length + ' caractères (65 au plus, sinon Google le coupe)');
      assert.ok(d.length >= 70 && d.length <= 170, f + ' : description de ' + d.length + ' caractères (entre 70 et 170)');
      assert.ok(!/gratuit/i.test(df) || /€|payant/i.test(df), f + ' : la description dit « gratuit » sans dire ce qui est payant');
      assert.ok(!/€/.test(df) || /24 h/.test(df), f + ' : la description donne un prix sans dire qu\u2019il vaut pour 24 h');
    }
  }
});

test('landing.css : le même numéro de version sur toutes les pages qui le chargent', () => {
  const seen = [];
  for (const f of htmlFiles('')) {
    for (const m of read(f).matchAll(/<link[^>]*href="\/landing\.css(?:\?v=([^"]*))?"/g)) seen.push([f, m[1] || '(aucun)']);
  }
  const home = seen.find((s) => s[0] === 'index.html');
  assert.ok(home, 'index.html ne charge plus /landing.css');
  for (const [f, v] of seen) {
    assert.equal(v, home[1], f + ' charge landing.css?v=' + v + ' alors que index.html charge landing.css?v=' + home[1] + ' : mets le même numéro partout, sinon une partie du site garde l\u2019ancien style en cache');
  }
});

test('favicon.svg et image de partage : présents, au bon format', () => {
  assert.ok(exists('favicon.svg'), 'favicon.svg manque à la racine');
  assert.match(read('favicon.svg'), /^<svg [^>]*viewBox="0 0 64 64"/, 'favicon.svg doit être un SVG carré');
  assert.ok(exists('media/og.jpg'), 'media/og.jpg manque');
  const buf = fs.readFileSync(path.join(ROOT, 'media/og.jpg'));
  assert.deepEqual(jpegSize(buf), { w: 1200, h: 630 }, 'media/og.jpg doit être un JPEG de 1200 x 630 pixels');
  assert.ok(buf.length < 300 * 1024, 'media/og.jpg pèse plus de 300 Ko');
  const home = read('index.html');
  assert.equal(meta(home, 'property', 'og:image:width'), '1200');
  assert.equal(meta(home, 'property', 'og:image:height'), '630');
  assert.ok(meta(home, 'property', 'og:image:alt'), 'index.html : og:image:alt manque');
});

test('404.html : liens vers l\u2019accueil et l\u2019app, aucune adresse relative', () => {
  assert.ok(exists('404.html'), '404.html manque à la racine');
  const h = read('404.html');
  assert.match(h, /href="\/"/, '404.html : pas de lien vers l\u2019accueil');
  assert.match(h, /href="\/app"/, '404.html : pas de lien vers /app');
  /* « //exemple.com » n'est pas une adresse du site : seul un « / » simple en tête est accepté */
  const rel = [...h.matchAll(/\s(?:href|src)=(?:"([^"]*)"|'([^']*)')/g)].map((m) => m[1] ?? m[2]).filter((u) => !/^(\/(?!\/)|https:\/\/|#)/.test(u));
  assert.deepEqual(rel, [], '404.html est servie à n\u2019importe quelle adresse : aucun lien relatif');
});

test('prix écrit en dur : partout le prix normal, et seulement lui', () => {
  const prix = prixNormal();
  for (const f of PRIX_SURVEILLES) {
    for (const m of flat(read(f)).matchAll(MONTANT)) assert.equal(m[1] || m[2], prix, f + ' écrit « ' + m[0] + ' » alors que le prix normal est ' + prix + ' €');
  }
  const home = read('index.html');
  const big = flat(tag(home, /id="price-big">([^<]*)</) || '');
  const faq = flat(tag(home, /id="faq-price">([^<]*)</) || '');
  assert.ok(big.startsWith(prix + ' € '), 'index.html : le texte de départ de price-big doit commencer par « ' + prix + ' € »');
  assert.equal(faq, prix + ' €', 'index.html : le texte de départ de faq-price doit être « ' + prix + ' € »');
  assert.ok(flat(meta(home, 'name', 'description') || '').includes(prix + ' €'), 'index.html : la description doit donner le prix normal, « ' + prix + ' € »');
  assert.ok(flat(meta(read('app/index.html'), 'name', 'description') || '').includes(prix + ' €'), 'app/index.html : la description doit donner le prix normal, « ' + prix + ' € »');
  const offer = node(ld(home), 'WebApplication').offers;
  assert.equal(offer.price, prix.replace(',', '.'), 'bloc ld-site : offers.price doit valoir ' + prix.replace(',', '.'));
  assert.equal(offer.priceCurrency, 'EUR', 'bloc ld-site : offers.priceCurrency doit valoir EUR');
  assert.ok(flat(read('llms.txt')).includes(prix + ' € TTC'), 'llms.txt doit donner le prix normal, « ' + prix + ' € TTC »');
  assert.ok(flat(read('cgv.html')).includes(prix + ' €'), 'cgv.html doit citer le prix normal');
});

/* Joue le script de prix de l'accueil dans une fausse page, avec la réponse voulue de /api/pricing.
   Renvoie les textes après coup. Aucun réseau : fetch est remplacé. */
function jouerPrix(html, reponse) {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('/api/pricing'));
  assert.ok(script, 'index.html : le script qui lit /api/pricing a disparu');
  const els = {};
  const el = (id) => els[id] || (els[id] = { id, hidden: false, textContent: '', innerHTML: '', dataset: {}, addEventListener() {}, setAttribute() {} });
  for (const id of ['price-big', 'price-sub', 'faq-price']) el(id).textContent = flat(tag(html, new RegExp('id="' + id + '">([^<]*)<')) || '');
  el('ld-site').textContent = html.match(LD_RE)[1];
  /* les lignes de la liste des prix qui parlent de paiement */
  const pay = (html.match(/<li data-pay>/g) || []).map((_, i) => el('pay-' + i));
  vm.runInNewContext(script, {
    document: { readyState: 'complete', getElementById: el, querySelectorAll: (s) => (s === '[data-pay]' ? pay : []), querySelector: () => null },
    window: { va() {}, addEventListener() {}, matchMedia: () => ({ matches: false }) },
    navigator: {}, dataLayer: [], gtag() {}, localStorage: { getItem: () => null, setItem() {} },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(reponse) })
  });
  return new Promise((ok) => setImmediate(() => ok({
    big: flat(el('price-big').textContent), sub: flat(el('price-sub').textContent), faq: flat(el('faq-price').textContent), ld: JSON.parse(el('ld-site').textContent),
    pay: pay.map((e) => e.hidden)
  })));
}

test('accueil : le script suit /api/pricing, et retire le prix quand le paiement est coupé', async () => {
  const home = read('index.html'), prix = prixNormal(), num = Number(prix.replace(',', '.'));
  const depart = { big: flat(tag(home, /id="price-big">([^<]*)</)), sub: flat(tag(home, /id="price-sub">([^<]*)</)), faq: flat(tag(home, /id="faq-price">([^<]*)</)), ld: ld(home), pay: [false, false] };
  /* dans la liste des prix, les lignes qui parlent de paiement portent data-pay, et seulement elles */
  const liste = home.match(/<section class="price"[\s\S]*?<\/section>/)[0];
  for (const m of liste.matchAll(/<li( data-pay)?>([^<]*)<\/li>/g)) {
    assert.equal(Boolean(m[1]), /paiement|payer/i.test(m[2]), 'index.html : dans la liste des prix, une ligne parle de paiement si et seulement si elle porte data-pay (« ' + m[2] + ' »)');
  }
  /* prix normal : ce que le script écrit est exactement le texte de départ, donc aucun saut à l'écran */
  assert.deepEqual(await jouerPrix(home, { enabled: true, tier: 'standard', amount: num, currency: 'eur', hours: 24 }), depart, 'index.html : le texte de départ du prix n\u2019est plus celui que le script écrit pour le prix normal');
  /* autre prix chez Stripe : les textes et le bloc ld-site suivent */
  const autre = await jouerPrix(home, { enabled: true, tier: 'standard', amount: 7.5, currency: 'eur', hours: 24 });
  assert.ok(autre.big.startsWith('7,50 € '), 'index.html : price-big ne suit plus le prix de /api/pricing');
  assert.equal(autre.faq, '7,50 €', 'index.html : faq-price ne suit plus le prix de /api/pricing');
  assert.equal(node(autre.ld, 'WebApplication').offers.price, '7.5', 'index.html : le bloc ld-site ne suit plus le prix de /api/pricing');
  /* offre temporaire : les textes annoncent les deux prix, le bloc ld-site donne le prix en vigueur */
  const promo = await jouerPrix(home, { enabled: true, tier: 'launch', amount: 1.99, nextAmount: num, launchEnd: '2027-03-01T00:00:00+04:00', currency: 'eur', hours: 24 });
  assert.ok(/1,99 €/.test(promo.faq) && promo.faq.includes(prix + ' €'), 'index.html : pendant une offre temporaire, faq-price doit donner le prix de l\u2019offre et le prix normal');
  assert.equal(node(promo.ld, 'WebApplication').offers.price, '1.99', 'index.html : pendant une offre temporaire, le bloc ld-site ne suit plus le prix de /api/pricing');
  /* paiement coupé (coupe-circuit ou variable manquante) : tout est gratuit, plus aucun prix affiché, plus aucune ligne sur le paiement */
  for (const reason of ['paywall_off', 'missing:STRIPE_SECRET_KEY']) {
    const off = await jouerPrix(home, { enabled: false, reason });
    for (const k of ['big', 'sub', 'faq']) assert.ok(!/\d/.test(off[k]) && !/€/.test(off[k]), 'index.html : paiement coupé (' + reason + '), mais « ' + off[k] + ' » annonce encore un prix');
    assert.ok(!/"offers"|"price"/.test(JSON.stringify(off.ld)), 'index.html : paiement coupé (' + reason + '), mais le bloc ld-site garde un prix');
    assert.deepEqual(off.pay, [true, true], 'index.html : paiement coupé (' + reason + '), mais la liste des prix parle encore de paiement');
  }
  /* panne passagère de Stripe : le prix normal reste vrai, rien ne bouge */
  assert.deepEqual(await jouerPrix(home, { enabled: false, reason: 'stripe_error:500' }), depart, 'index.html : une panne de Stripe ne doit pas changer le prix affiché');
});

test('données structurées : vraies, et visibles dans la page d\u2019accueil', () => {
  const home = read('index.html'), g = ld(home), txt = visible(home), low = txt.toLowerCase();
  assert.equal(g['@context'], 'https://schema.org');
  const site = node(g, 'WebSite'), org = node(g, 'Organization'), app = node(g, 'WebApplication');
  assert.ok(site && org && app, 'ld-site doit décrire WebSite, Organization et WebApplication');
  assert.equal(site.url, SITE + '/');
  assert.equal(app.url, SITE + '/app');
  assert.equal(app.offers.url, SITE + '/app');
  /* ni note ni avis, dans aucun bloc de données structurées d'aucune page : le site n'en a pas */
  const LD_ALL = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  for (const f of htmlFiles('')) {
    for (const m of read(f).matchAll(LD_ALL)) assert.ok(!/aggregateRating|ratingValue|"review"/.test(m[1]), f + ' : ni note ni avis dans les données structurées, le site n\u2019en a pas');
  }
  assert.equal([...home.matchAll(LD_ALL)].length, 1, 'index.html : un seul bloc de données structurées, le bloc ld-site');
  for (const s of [site.name, app.name, org.name, org.address.postalCode, org.address.addressLocality, org.address.addressRegion, app.creator.name]) {
    assert.ok(low.includes(String(s).toLowerCase()), 'ld-site annonce « ' + s + ' », absent du texte visible de la page');
  }
  assert.ok(txt.replace(/\s/g, '').includes(org.identifier.value), 'ld-site : le SIREN n\u2019est pas affiché dans la page');
  /* la licence annoncée est celle du fichier LICENSE, et la page le dit */
  assert.equal(app.license, 'https://spdx.org/licenses/MIT.html', 'ld-site : la licence annoncée doit être MIT');
  assert.ok(read('LICENSE').startsWith('MIT License') && /licence MIT/i.test(txt), 'ld-site annonce la licence MIT : le fichier LICENSE et le texte visible de la page doivent le dire aussi');
  /* « vCard » annoncé dans les fonctions : le mot doit rester dans le texte visible */
  if (/vcard/i.test(app.featureList.join(' '))) assert.ok(/vcard/i.test(txt), 'ld-site annonce « vCard », absent du texte visible de la page');
  /* chaque chiffre annoncé, avec le mot qui le suit, se retrouve dans le texte visible */
  const said = [app.description, app.operatingSystem, app.offers.description].concat(app.featureList).join('\n');
  assert.deepEqual(chiffresAbsents(said, txt), [], 'ld-site annonce des chiffres absents du texte visible de la page (chiffre et mot suivant)');
  /* chaque adresse citée est soit un fichier du site, soit un lien présent dans la page */
  const urls = JSON.stringify(g).match(/https:\/\/[^"]+/g).filter((u) => !/^https:\/\/(schema\.org|spdx\.org)/.test(u));
  for (const u of urls) {
    if (u.startsWith(SITE + '/media/')) assert.ok(exists(u.slice(SITE.length + 1)), 'ld-site cite ' + u + ', fichier absent');
    else if (!u.startsWith(SITE)) assert.ok(home.includes('href="' + u + '"'), 'ld-site cite ' + u + ', qui n\u2019est pas lié dans la page');
  }
});

test('llms.txt : résumé en Markdown, liens valides, rien de périmé', () => {
  assert.ok(exists('llms.txt'), 'llms.txt manque à la racine');
  const t = read('llms.txt');
  assert.ok(t.startsWith('# Carte de poche\n'), 'llms.txt doit commencer par le titre « # Carte de poche »');
  assert.match(t, /^> \S/m, 'llms.txt : il manque le résumé en citation (ligne qui commence par « > »)');
  const mine = [...t.matchAll(/https:\/\/www\.cartedepoche\.fr(\/[^\s)]*)?/g)].map((m) => m[1] || '/');
  assert.ok(mine.includes('/') && mine.includes('/app'), 'llms.txt doit pointer vers l\u2019accueil et vers /app');
  const known = new Set(htmlFiles('').map((f) => urlOf(f).slice(SITE.length)).concat('/api/pricing'));
  for (const p of mine) assert.ok(known.has(p), 'llms.txt pointe vers ' + p + ', qui n\u2019existe pas');
  assert.ok(!/lancement|1,99/.test(t), 'llms.txt parle encore de l\u2019offre de lancement');
  /* chaque chiffre du résumé, avec le mot qui le suit, se retrouve dans le texte de l'accueil ou de l'app */
  const pages = visible(read('index.html')) + ' ' + visible(read('app/index.html'));
  assert.deepEqual(chiffresAbsents(t.replace(/https?:\/\/\S+/g, ' '), pages), [], 'llms.txt annonce des chiffres que ni l\u2019accueil ni l\u2019app n\u2019affichent (chiffre et mot suivant) : corrige le fichier qui a tort');
});

test('app : le script ne remplace plus le titre de la page et ne choisit plus la langue à la place du visiteur', () => {
  const app = read('app.js');
  assert.ok(!/document\.title\s*=/.test(app), 'app.js réécrit document.title : le titre de app/index.html serait remplacé au chargement');
  assert.ok(!/navigator\s*(\.|\[\s*['"])\s*(language|languages|userLanguage)/.test(app), 'app.js choisit la langue selon le navigateur : les robots verraient /app en anglais sous un titre français');
  assert.match(app, /^var lang = 'fr';$/m, 'app.js : la langue de départ doit rester le français (l\u2019anglais passe par le bouton EN ou par ?lang=en)');
  assert.match(app, /sp\.get\('lang'\)/, 'app.js : le paramètre ?lang= a disparu, l\u2019anglais ne serait plus accessible par un lien');
  assert.match(app, /lang\s*=\s*l\s*;/, 'app.js : le paramètre ?lang= est lu mais ne change plus la langue');
  assert.match(app, /lang\s*=\s*b\.dataset\.lang/, 'app.js : le clic sur le bouton FR ou EN ne change plus la langue');
  assert.match(read('app/index.html'), /data-lang="en"/, 'app/index.html : le bouton EN a disparu');
});

test('vercel.json : JSON valide, adresses propres, noindex sur les seuls fichiers techniques', () => {
  const v = JSON.parse(read('vercel.json'));
  assert.equal(v.cleanUrls, true, 'vercel.json : cleanUrls doit rester à true, les adresses canoniques en dépendent');
  const no = v.headers.filter((h) => h.headers.some((x) => /^x-robots-tag$/i.test(x.key) && /noindex/i.test(x.value)));
  assert.equal(no.length, 1, 'vercel.json : un seul bloc doit poser X-Robots-Tag noindex');
  const re = new RegExp('^' + no[0].source + '$');
  for (const p of ['/llms.txt', '/CONTRIBUTING.md', '/LICENSE', '/lib/paywall.js', '/test/seo.test.js']) assert.ok(re.test(p), 'vercel.json : ' + p + ' doit porter noindex');
  for (const p of ['/', '/app', '/app/', '/robots.txt', '/sitemap.xml', '/favicon.svg', '/media/og.jpg', '/cgv', '/mentions-legales', '/charte-ia', '/api/pricing', '/app.js', '/style.css', '/landing.css']) {
    assert.ok(!re.test(p), 'vercel.json : ' + p + ' ne doit pas porter noindex');
  }
});

test('accueil : boutons suivis intacts, vidéo sans lecture forcée', () => {
  const h = read('index.html');
  for (const w of ['top', 'hero', 'bottom']) assert.ok(h.includes('href="/app" data-cta="' + w + '"'), 'index.html : le bouton data-cta="' + w + '" vers /app a disparu');
  const video = tag(h, /(<video[^>]*>)/);
  assert.ok(video, 'index.html : la vidéo a disparu');
  assert.ok(!/\sautoplay/.test(video), 'index.html : la vidéo ne doit plus avoir l\u2019attribut autoplay (le script la lance, sauf mouvement réduit ou économie de données)');
  assert.match(video, /preload="none"/, 'index.html : la vidéo doit garder preload="none"');
  assert.match(video, /poster="\/media\/poster\.jpg"/, 'index.html : la vidéo doit garder son image d\u2019attente');
  assert.match(h, /prefers-reduced-motion: reduce/, 'index.html : le script ne tient plus compte du mouvement réduit');
  assert.match(h, /saveData/, 'index.html : le script ne tient plus compte de l\u2019économie de données');
});

test('CONTRIBUTING.md et CODEOWNERS couvrent les fichiers pour les moteurs', () => {
  const guide = read('CONTRIBUTING.md'), owners = read('.github/CODEOWNERS');
  for (const p of ['/robots.txt', '/sitemap.xml', '/llms.txt']) assert.ok(owners.includes(p + ' '), 'CODEOWNERS ne couvre pas ' + p);
  for (const w of ['robots.txt', 'sitemap.xml', 'llms.txt', '404.html', 'favicon.svg', 'ld-site']) assert.ok(guide.includes('\x60' + w + '\x60'), 'CONTRIBUTING.md ne cite pas ' + w);
});
