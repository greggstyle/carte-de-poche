# Contribuer à Carte de poche

Ce guide est pour Justine et toute personne qui veut améliorer **le site** (la page d'accueil et les pages d'information). **L'application (`/app`) et le paiement sont réservés à Greg.**

> `main` = la production : tout ce qui est fusionné dans `main` est en ligne sur https://www.cartedepoche.fr en quelques minutes, avec le paiement Stripe actif. On ne travaille donc jamais directement dans `main`.

## Qui peut toucher quoi

| zone | fichiers | règle |
|---|---|---|
| **Site (libre)** | `index.html` (accueil), `landing.css` (son style), `media/` (vidéo et images), `404.html` (page d'erreur), `favicon.svg` (icône) | tu modifies, tu proposes via une demande de fusion |
| **Site, fichiers pour les moteurs** | `robots.txt`, `sitemap.xml`, `llms.txt` | validés par Greg : ils règlent ce que Google et les assistants IA lisent de tout le site, app comprise |
| **Site, pages juridiques** | `cgv.html`, `mentions-legales.html`, `charte-ia.html` | la mise en page est libre ; le **fond** (prix, vendeur, rétractation, TVA, médiation, données) est validé par Greg |
| **App (réservé Greg)** | `app/`, `app.js`, `style.css`, `vendor/`, `api/`, `lib/`, `test/`, `vercel.json`, `.env.example` | **ne pas modifier** : génération de la carte, PDF, paiement, emails |

`.github/CODEOWNERS` demande automatiquement la validation de Greg dès qu'une demande de fusion touche une zone réservée ou une page juridique.

## À ne pas casser dans `index.html`

La page d'accueil lit le prix en vigueur sur le serveur et suit les clics. Tu peux changer les textes, les couleurs, les images et la mise en page, mais garde :

- les `id` suivis par le script en bas de page : `launch`, `price-big`, `price-sub`, `faq-price`, `consent`, `consent-yes`, `consent-no`, `consent-open`. Si un `id` disparaît, le prix ou la bannière de cookies s'arrête de marcher ;
- les attributs `data-cta="top"`, `data-cta="hero"`, `data-cta="bottom"` sur les boutons vers `/app` (ils servent au suivi des clics) ;
- les liens des boutons principaux vers `/app` ;
- les blocs Google Tag Manager et Vercel Analytics, ainsi que la bannière de consentement (obligation légale) ;
- **un seul prix écrit en dur, le prix normal** : il est écrit dans `price-big` et `faq-price`, dans la description de la page, dans le bloc `ld-site` et dans `llms.txt`, pour être lisible même sans JavaScript. Le script le remplace ensuite par le prix lu sur `/api/pricing`. Les tests échouent si un montant en euros du site n'est pas le prix normal noté dans `.env.example`. Tu ne changes donc jamais un montant toi-même : pour changer un tarif, demande à Greg ;
- le bloc `ld-site` dans l'en-tête (`<script type="application/ld+json" id="ld-site">`) : il décrit le site, l'éditeur et le prix aux moteurs de recherche. Chaque valeur doit rester vraie et visible dans la page. Si tu changes un chiffre dans la page (nombre de thèmes, de polices, de modèles), change-le aussi dans ce bloc et dans `llms.txt` : le test te le rappelle.

## Comment proposer un changement

1. **Crée une branche** à partir de `main`, nommée `site/ce-que-tu-changes` (par exemple `site/nouveau-titre`). Jamais de commit direct sur `main`.
2. **Modifie** uniquement les fichiers de la zone « site ».
3. **Teste en local** (voir plus bas) : ordinateur et téléphone.
4. **Pousse** ta branche et ouvre une **demande de fusion** (pull request) vers `main`. Explique en une phrase ce qui change et joins une capture avant/après.
5. **Aperçu automatique** : Vercel publie un lien d'aperçu sous ta demande de fusion. Vérifie-le sur ton téléphone.
6. **Validation** : Greg relit et fusionne. La fusion met en ligne.

## Tester en local

Il n'y a rien à installer pour le site : ce sont des fichiers statiques.

```
npx http-server . -p 8765
# puis ouvre http://localhost:8765/
```

En local, le prix reste affiché par défaut (l'API de paiement n'existe qu'en ligne) : c'est normal. Vérifie avant de demander la fusion :

- [ ] aucune erreur rouge dans la console du navigateur (F12) ;
- [ ] la page est correcte sur téléphone (largeur 375 px) et sur ordinateur ;
- [ ] les boutons « créer ma carte » mènent bien vers `/app` ;
- [ ] la bannière de consentement s'affiche toujours ;
- [ ] les images ont un texte alternatif et les textes restent lisibles (contraste) ;
- [ ] si tu as ajouté une page : elle a un titre, une description et une adresse canonique à elle, et elle figure dans `sitemap.xml` (les tests te le rappellent) ;
- [ ] si tu as changé le numéro après `landing.css?v=` : il est le même dans toutes les pages qui chargent ce fichier (les tests te le rappellent).

Si tu as touché une page juridique ou `index.html`, lance aussi les tests (Node 18 ou plus) :

```
node --test test/*.test.js
```

Ces tests tournent aussi tout seuls à chaque demande de fusion (`.github/workflows/tests.yml`).

## Règles de sécurité

- **Jamais** de clé API, de mot de passe ou de secret dans le dépôt (même dans un commentaire). Les clés Stripe, Resend et le secret d'accès vivent uniquement dans les variables d'environnement Vercel, gérées par Greg.
- Ne modifie pas `.env.example`, `vercel.json`, ni les variables d'environnement.
- N'ajoute pas de script externe (nouveau traceur, widget, police en ligne) sans en parler à Greg : cela peut obliger à revoir la bannière de consentement et la politique de confidentialité.
- Le dépôt est public : n'y mets aucune donnée personnelle de client.

## Changer le prix (Greg)

Le prix normal est écrit en dur à quelques endroits pour que Google et les assistants IA le lisent sans JavaScript. Pour le changer sans rien oublier :

1. change le prix dans Stripe et la variable `PRICE_STANDARD` sur Vercel ;
2. change le montant noté à côté de `PRICE_STANDARD` dans `.env.example` (forme « 4,99 EUR TTC ») ;
3. lance `node --test test/*.test.js` : le test « prix écrit en dur » nomme le premier fichier à corriger. Corrige et relance jusqu'au vert (`index.html` : description, `price-big`, `faq-price`, bloc `ld-site` ; `app/index.html` ; `llms.txt`) ;
4. `cgv.html`, article 3 : le prix fait partie du contrat. Il faut donc une nouvelle version datée des CGV et une nouvelle valeur de `CGV_VERSION` dans `lib/paywall.js`. Mets aussi `README.md` à jour ;
5. après la mise en ligne, lance `SEO_LIVE=1 node --test test/seo-live.test.js` : il compare la page en ligne au prix que Stripe demande vraiment.

Fais ces étapes le même jour : entre-temps, les pages annoncent un prix que Stripe ne demande plus. Le contrôle de l'étape 5 tourne aussi tout seul chaque jour (`.github/workflows/tests.yml`) et échoue si le site et Stripe ne disent plus la même chose.

## Des questions ?

Écris à Greg, ou ouvre une demande de fusion en brouillon (« Draft ») pour en discuter avant de finir.
