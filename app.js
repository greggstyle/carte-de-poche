/* Carte de poche : logique de l'application.
   Tout tourne dans le navigateur : aucune donnée n'est envoyée à un serveur. */
(function(){
"use strict";
var $ = function(s){ return document.querySelector(s); };
var $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
var cv = $('#cv'), ctx = cv.getContext('2d');

/* ---------- analytics (Vercel Web Analytics, sans cookie) ----------
   Seuls des événements anonymes sont envoyés : jamais les textes de la carte. */
function track(name, data){
  try{ if(typeof window.va==='function') window.va('event', {name:name, data:data||{}}); }catch(e){}
  try{ var ev=Object.assign({event:name}, data||{}); (window.dataLayer=window.dataLayer||[]).push(ev); }catch(e){}
}

/* ---------- consentement (Google Consent Mode v2) ----------
   GTM se charge toujours, mais le consentement est refusé par défaut (voir index.html) :
   aucune balise Google ne dépose de cookie avant « Accepter ». Choix mémorisé 6 mois. */
var CONSENT_KEY='carte-de-poche/consent';
function readConsent(){
  try{ var c=JSON.parse(localStorage.getItem(CONSENT_KEY)||'null'); if(c && c.until>Date.now()) return c.value; }catch(e){}
  return null;
}
function writeConsent(v){ try{ localStorage.setItem(CONSENT_KEY, JSON.stringify({value:v, until:Date.now()+1000*60*60*24*182})); }catch(e){} }
function grantConsent(){
  try{
    if(typeof window.gtag==='function') window.gtag('consent','update',{analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    (window.dataLayer=window.dataLayer||[]).push({event:'consent_granted'});
  }catch(e){}
}
function denyConsent(){
  try{ (window.dataLayer=window.dataLayer||[]).push({event:'consent_denied'}); }catch(e){}
}
function showConsent(show){ var el=$('#consent'); if(el) el.hidden=!show; }
(function(){
  var c=readConsent();
  if(c==='granted') grantConsent();
  else if(c===null) showConsent(true);
  var yes=$('#consent-yes'), no=$('#consent-no'), open=$('#consent-open');
  if(yes) yes.addEventListener('click', function(){ writeConsent('granted'); showConsent(false); grantConsent(); });
  if(no)  no.addEventListener('click', function(){ writeConsent('denied'); showConsent(false); denyConsent(); });
  if(open) open.addEventListener('click', function(){ showConsent(true); });
})();

/* ---------- i18n ---------- */
var I18N = {
  fr: {
    'title':'Carte de poche',
    'tagline':'Une carte de contact à montrer sur écran ou à imprimer, avec un QR qui ajoute vraiment la fiche au répertoire.',
    'sec.identity':'Identité','sec.contact':'Contact','sec.images':'Images','sec.qr':'Le QR','sec.format':'Format','sec.share':'Partager',
    'f.name':'Nom','f.role':'Rôle','f.company':'Société','f.phrase':'Phrase',
    'f.phone':'Téléphone','f.email':'Email','f.web':'Site web','f.address':'Adresse','f.freetext':'Texte à encoder',
    'z.intro':'Ajoute tes images si tu veux, tout est facultatif. Appuie sur une case pour choisir un fichier, ou glisse-le dessus.','z.photo':'Photo','z.photo.hint':'Ta photo, en rond au-dessus du nom','z.photo.aria':'Charger une photo','z.photo.clear':'Retirer la photo',
    'z.logo':'Logo','z.logo.hint':'Ton logo, en haut de la carte','z.logo.aria':'Charger le logo principal','z.logo.clear':'Retirer le logo',
    'z.partner':'Partenaire','z.partner.hint':'Un label ou partenaire, petit dans le coin','z.partner.aria':'Charger le logo partenaire','z.partner.clear':'Retirer le logo partenaire',
    'z.bg':'Fond','z.bg.hint':'Une image derrière la carte, assombrie pour rester lisible','z.bg.aria':'Charger une image de fond','z.bg.clear':'Retirer l\u2019image de fond',
    'bg.color':'Sans image de fond, la carte prend la couleur ci-dessous.',
    'bg.image':'Image de fond active : voile sombre et texte blanc appliqués. Retire-la pour revenir à la couleur.',
    'bg.quota':'Mémoire du navigateur pleine : les images restent utilisables maintenant mais seront à recharger à la prochaine visite.',
    'picker':'personnalisée','picker.aria':'Couleur de fond personnalisée',
    'qr.group':'Contenu du QR code',
    'qr.vcard':'Fiche contact','qr.vcard.note':'Au scan, ta fiche s\u2019ajoute directement aux contacts du téléphone, accents compris.',
    'qr.tel':'Téléphone','qr.tel.note':'Le scan ouvre le clavier d\u2019appel avec le numéro pré-rempli.',
    'qr.email':'Email','qr.email.note':'Le scan ouvre un nouveau mail à cette adresse.',
    'qr.web':'Site web','qr.web.note':'Le scan ouvre l\u2019adresse dans le navigateur.',
    'qr.text':'Texte libre','qr.text.note':'Le scan affiche simplement le texte.',
    'qr.dim':'QR : ',
    'fmt.group':'Format de sortie','fmt.phone':'Téléphone','fmt.story':'Story','fmt.square':'Carré',
    'wall.label':'Mode fond d\u2019écran','wall.note':'Laisse de la place en haut pour l\u2019heure et en bas pour les boutons de l\u2019écran verrouillé. L\u2019heure affichée dans l\u2019aperçu sert juste à te repérer : elle n\u2019apparaît pas sur l\u2019image téléchargée.','fmt.preset':'Modèle de téléphone','fmt.group.other':'Autres Android','fmt.screen':'Mon écran','fmt.screen.label':'Mon écran','fmt.custom':'Personnalisé',
    'fmt.note':'Choisis ton modèle, ou « Mon écran » pour générer la carte pile à la résolution de l\u2019appareil que tu utilises.',
    'fmt.note.screen':'Résolution détectée sur cet appareil. Sur un ordinateur, c\u2019est celle du moniteur : ouvre cette page sur ton téléphone pour avoir la sienne.',
    'preview':'Aperçu de la carte','mini.open':'Agrandir l\u2019aperçu','mini.close':'Fermer',
    'dl':'Télécharger le PNG','share.btn':'Partager',
    'st.prep':'Préparation du PNG…','st.saved':'PNG enregistré : ','st.err':'Impossible de générer l\u2019image.',
    'st.shared':'Carte partagée.','st.share.cancel':'Partage annulé.',
    'st.fallback':'Téléchargement bloqué ici : clic droit (ou appui long) sur l\u2019aperçu → « Enregistrer l\u2019image ».',
    'share.note':'Envoie ce lien à ton équipe : chacun arrive avec les champs pré-remplis (société, site, couleur…), puis ajoute son nom et le logo.',
    'share.label':'Lien de pré-remplissage','share.copy':'Copier le lien',
    'share.copied':'Lien copié.','share.copyfail':'Copie impossible ici : sélectionne le lien et copie-le à la main.',
    'reset':'Tout effacer','nav.home':'Retour à l\u2019accueil','reset.confirm':'Effacer les textes, les images et les réglages mémorisés sur cet appareil ?',
    'foot.privacy':'Le contenu de ta carte reste dans ton navigateur : rien n\u2019est envoyé à un serveur. Mesure d\u2019audience (Vercel Analytics, Google Tag Manager / Analytics).',
    'row.tel':'TÉL','row.mail':'MAIL','row.web':'WEB','row.adr':'ADR',
    'extra.add':'Ajouter une ligne','extra.note':'Facultatif : Instagram, LinkedIn, horaires, 2e numéro… Jusqu\u2019à 3 lignes.','extra.label':'Intitulé','extra.value':'Texte','extra.label.ph':'Insta','extra.value.ph':'@atelier.vacoa','extra.del':'Retirer cette ligne','extra.full':'3 lignes maximum, pour que la carte reste lisible.',
    'consent.title':'Un cookie pour mesurer l\u2019audience ?',
    'consent.body':'Google Analytics nous aide à savoir combien de personnes utilisent la carte. Rien n\u2019est déposé si tu refuses, et l\u2019app marche pareil.',
    'consent.yes':'Accepter','consent.no':'Refuser','consent.manage':'Cookies',
    'sec.typo':'Typographie','typo.font':'Police','typo.size':'Taille du texte',
    'typo.note':'La disposition ne change pas : seules la police et sa taille.',
    'size.0':'Plus petit','size.1':'Petit','size.2':'Normal','size.3':'Grand','size.4':'Plus grand','size.5':'Très grand','size.6':'Énorme',
    'print.title':'Impression','print.paper':'Papier','print.a4':'Centrer sur une page A4',
    'print.btn':'Télécharger le PDF','print.share':'Partager le PDF',
    'print.note':'PDF imprimeur : 300 dpi, 3 mm de fond perdu, traits de coupe. Couleurs RVB, ton imprimeur convertit en CMJN.',
    'paper.card55':'Carte de visite 55 × 85 mm','paper.a6':'A6 105 × 148 mm','paper.screen':'Format écran à 300 dpi',
    'st.pdfprep':'Préparation du PDF…','st.pdfsaved':'PDF enregistré : ','st.pdferr':'Impossible de générer le PDF.',
    'sec.theme':'Thème','theme.intro':'Pas d’idée ? Choisis ton métier : la couleur et la police se règlent d’un coup.','theme.diy':'Tu préfères ton propre style ? Choisis ta couleur dans {color} et ta police dans {font}. Tu peux aussi partir d’un thème et le modifier.','theme.diy.color':'Images','theme.diy.font':'Typographie','theme.custom':'Style personnalisé : ta couleur et ta police à toi.',
    'theme.craft':'Artisanat & bâtiment','theme.health':'Santé & soins','theme.beauty':'Beauté & bien-être','theme.law':'Droit, finance & conseil','theme.tech':'Tech & numérique','theme.shop':'Commerce & boutiques',
    'theme.food':'Restauration & hôtellerie','theme.estate':'Immobilier','theme.creative':'Création & communication','theme.tourism':'Tourisme & loisirs','theme.sport':'Sport & coaching',
    'theme.education':'Éducation & formation','theme.events':'Événementiel & culture','theme.nature':'Nature, agriculture & animaux','theme.transport':'Transport & automobile','theme.services':'Services à la personne & associations',
    'sec.verso':'Dos de la carte','verso.none':'Rien','verso.logo':'Mon logo','verso.slogan':'Une phrase','verso.text':'Ta phrase',
    'verso.intro':'Seulement pour imprimer en recto-verso. Choisis ce qui s\u2019affiche au dos de ta carte.',
    'verso.note.none':'Le dos reste vide. Ton PDF fait 1 page.',
    'verso.note.logo':'Ton logo en grand, sur la même couleur que le devant. Ton PDF fait 2 pages.',
    'verso.note.slogan':'La phrase de ton choix, sur la même couleur que le devant. Ton PDF fait 2 pages.',
    'verso.see':'Voir le dos','verso.seefront':'Revoir le devant',
    'verso.nologo':'Pas encore de logo : le dos affiche le nom de ta société. Ajoute ton logo dans Images. Ton PDF fait 2 pages.',
    'face.recto':'Devant','face.verso':'Dos','foot.home':'Accueil','foot.legal':'Mentions légales','foot.ai':'Charte IA','foot.cgv':'CGV',
    'pay.bar.ready':'Ta carte est prête.','pay.bar.locked':'Pour la télécharger : {price} pour 24 h.','pay.bar.launch':'Prix de lancement jusqu\u2019au {date}, puis {next}.',
    'pay.bar.24h':'Pendant 24 h après le paiement, tu télécharges ta carte autant de fois que tu veux, sur cet appareil : image PNG, PDF pour l\u2019imprimeur et partage. Les fichiers téléchargés restent à toi.',
    'pay.bar.unlocked':'C\u2019est payé : tu peux télécharger ta carte autant de fois que tu veux jusqu\u2019à {time}.','pay.unlock':'Télécharger ma carte · {price}','pay.tomorrow':'demain, {time}',
    'pay.title':'Télécharger ma carte',
    'pay.body':'{price} TTC, payé une seule fois. Pendant 24 h à partir du paiement, tu télécharges ta carte autant de fois que tu veux sur cet appareil : image PNG, PDF pour l\u2019imprimeur et partage. Les fichiers téléchargés restent à toi. Pas de compte, pas d\u2019abonnement, rien à résilier.',
    'pay.launch':'Prix de lancement jusqu\u2019au {date}, ensuite {next}.','pay.instead':'au lieu de ',
    'pay.consent':'Je demande l\u2019accès immédiat au service numérique et je reconnais perdre mon droit de rétractation dès que l\u2019accès est fourni. J\u2019ai lu les <a href="/cgv" target="_blank" rel="noopener">conditions générales de vente</a>.',
    'pay.go':'Payer {price}','pay.later':'Plus tard',
    'pay.secure':'Paiement sécurisé par Stripe. Aucune donnée de ta carte de visite n\u2019est envoyée.',
    'pay.err':'Le paiement n\u2019a pas pu démarrer, réessaie dans un instant.',
    'pay.changed':'Le prix vient de changer, vérifie le nouveau montant.',
    'pay.canceled':'Paiement annulé, rien n\u2019a été débité.',
    'pay.ok':'Paiement reçu : tu peux télécharger ta carte autant de fois que tu veux jusqu\u2019à {time}.',
    'pay.unlockerr':'Impossible de confirmer le paiement. Si tu as été débité, écris-nous avec l\u2019heure du paiement.',
    'pay.preview':'cartedepoche.fr · aperçu'
  },
  en: {
    'title':'Pocket card',
    'tagline':'A contact card to show on screen or print, with a QR code that really adds you to the address book.',
    'sec.identity':'Identity','sec.contact':'Contact','sec.images':'Images','sec.qr':'The QR','sec.format':'Format','sec.share':'Share',
    'f.name':'Name','f.role':'Role','f.company':'Company','f.phrase':'Tagline',
    'f.phone':'Phone','f.email':'Email','f.web':'Website','f.address':'Address','f.freetext':'Text to encode',
    'z.intro':'Add images if you like, all optional. Tap a box to pick a file, or drop it on top.','z.photo':'Photo','z.photo.hint':'Your photo, in a circle above your name','z.photo.aria':'Upload a photo','z.photo.clear':'Remove the photo',
    'z.logo':'Logo','z.logo.hint':'Your logo, at the top of the card','z.logo.aria':'Upload the main logo','z.logo.clear':'Remove the logo',
    'z.partner':'Partner','z.partner.hint':'A label or partner, small in the corner','z.partner.aria':'Upload the partner logo','z.partner.clear':'Remove the partner logo',
    'z.bg':'Background','z.bg.hint':'An image behind the card, darkened to stay readable','z.bg.aria':'Upload a background image','z.bg.clear':'Remove the background image',
    'bg.color':'Without a background image, the card takes the colour below.',
    'bg.image':'Background image active: dark veil and white text applied. Remove it to go back to the colour.',
    'bg.quota':'Browser storage is full: images still work now but will need to be loaded again on your next visit.',
    'picker':'custom','picker.aria':'Custom background colour',
    'qr.group':'QR code content',
    'qr.vcard':'Contact card','qr.vcard.note':'Scanning adds your details straight to the phone\u2019s contacts, accents included.',
    'qr.tel':'Phone','qr.tel.note':'Scanning opens the dialer with the number filled in.',
    'qr.email':'Email','qr.email.note':'Scanning opens a new email to this address.',
    'qr.web':'Website','qr.web.note':'Scanning opens the address in the browser.',
    'qr.text':'Free text','qr.text.note':'Scanning simply shows the text.',
    'qr.dim':'QR: ',
    'fmt.group':'Output format','fmt.phone':'Phone','fmt.story':'Story','fmt.square':'Square',
    'wall.label':'Wallpaper mode','wall.note':'Leaves room at the top for the clock and at the bottom for the lock-screen buttons. The time shown in the preview is only a guide: it is not on the downloaded image.','fmt.preset':'Phone model','fmt.group.other':'Other Android','fmt.screen':'My screen','fmt.screen.label':'My screen','fmt.custom':'Custom',
    'fmt.note':'Pick your model, or \u201cMy screen\u201d to generate the card at the exact resolution of the device you are using.',
    'fmt.note.screen':'Resolution detected on this device. On a computer that is the monitor\u2019s: open this page on your phone to get its own.',
    'preview':'Card preview','mini.open':'Enlarge preview','mini.close':'Close',
    'dl':'Download PNG','share.btn':'Share',
    'st.prep':'Preparing the PNG…','st.saved':'PNG saved: ','st.err':'Could not generate the image.',
    'st.shared':'Card shared.','st.share.cancel':'Share cancelled.',
    'st.fallback':'Download blocked here: right-click (or long-press) the preview → \u201cSave image\u201d.',
    'share.note':'Send this link to your team: everyone lands with the fields pre-filled (company, website, colour…), then adds their name and the logo.',
    'share.label':'Pre-fill link','share.copy':'Copy link',
    'share.copied':'Link copied.','share.copyfail':'Cannot copy here: select the link and copy it by hand.',
    'reset':'Clear everything','nav.home':'Back to home','reset.confirm':'Clear the texts, images and settings stored on this device?',
    'foot.privacy':'Your card\u2019s content stays in your browser: nothing is sent to a server. Audience measurement (Vercel Analytics, Google Tag Manager / Analytics).',
    'row.tel':'TEL','row.mail':'MAIL','row.web':'WEB','row.adr':'ADDR',
    'extra.add':'Add a line','extra.note':'Optional: Instagram, LinkedIn, opening hours, 2nd number… Up to 3 lines.','extra.label':'Label','extra.value':'Text','extra.label.ph':'Insta','extra.value.ph':'@atelier.vacoa','extra.del':'Remove this line','extra.full':'3 lines maximum, so the card stays readable.',
    'consent.title':'A cookie to measure audience?',
    'consent.body':'Google Analytics helps us know how many people use the card. Nothing is stored if you decline, and the app works the same.',
    'consent.yes':'Accept','consent.no':'Decline','consent.manage':'Cookies',
    'sec.typo':'Typography','typo.font':'Font','typo.size':'Text size',
    'typo.note':'The layout does not change: only the font and its size.',
    'size.0':'Smallest','size.1':'Small','size.2':'Normal','size.3':'Large','size.4':'Larger','size.5':'Very large','size.6':'Huge',
    'print.title':'Print','print.paper':'Paper','print.a4':'Centre on an A4 page',
    'print.btn':'Download PDF','print.share':'Share PDF',
    'print.note':'Print-ready PDF: 300 dpi, 3 mm bleed, crop marks. RGB colours, your printer converts to CMYK.',
    'paper.card55':'Business card 55 × 85 mm','paper.a6':'A6 105 × 148 mm','paper.screen':'Screen format at 300 dpi',
    'st.pdfprep':'Preparing the PDF…','st.pdfsaved':'PDF saved: ','st.pdferr':'Could not generate the PDF.',
    'sec.theme':'Theme','theme.intro':'No idea yet? Pick your trade: colour and font are set in one go.','theme.diy':'Prefer your own style? Pick your colour in {color} and your font in {font}. You can also start from a theme and tweak it.','theme.diy.color':'Images','theme.diy.font':'Typography','theme.custom':'Custom style: your own colour and font.',
    'theme.craft':'Crafts & building','theme.health':'Health & care','theme.beauty':'Beauty & wellness','theme.law':'Law, finance & consulting','theme.tech':'Tech & digital','theme.shop':'Retail & shops',
    'theme.food':'Food & hospitality','theme.estate':'Real estate','theme.creative':'Creative & communication','theme.tourism':'Tourism & leisure','theme.sport':'Sport & coaching',
    'theme.education':'Education & training','theme.events':'Events & culture','theme.nature':'Nature, farming & animals','theme.transport':'Transport & automotive','theme.services':'Personal services & non-profits',
    'sec.verso':'Back of the card','verso.none':'Nothing','verso.logo':'My logo','verso.slogan':'A line of text','verso.text':'Your text',
    'verso.intro':'Only for double-sided printing. Choose what appears on the back of your card.',
    'verso.note.none':'The back stays blank. Your PDF has 1 page.',
    'verso.note.logo':'Your logo, large, on the same colour as the front. Your PDF has 2 pages.',
    'verso.note.slogan':'The text of your choice, on the same colour as the front. Your PDF has 2 pages.',
    'verso.see':'See the back','verso.seefront':'Back to the front',
    'verso.nologo':'No logo yet: the back shows your company name. Add your logo in Images. Your PDF has 2 pages.',
    'face.recto':'Front','face.verso':'Back','foot.home':'Home','foot.legal':'Legal notice','foot.ai':'AI charter','foot.cgv':'Terms of sale',
    'pay.bar.ready':'Your card is ready.','pay.bar.locked':'To download it: {price} for 24 h.','pay.bar.launch':'Launch price until {date}, then {next}.',
    'pay.bar.24h':'For 24 h after payment, download your card as many times as you like on this device: PNG image, print PDF and sharing. The files you download are yours to keep.',
    'pay.bar.unlocked':'Paid: download your card as many times as you like until {time}.','pay.unlock':'Download my card · {price}','pay.tomorrow':'tomorrow, {time}',
    'pay.title':'Download my card',
    'pay.body':'{price} incl. tax, paid once. For 24 h from payment, download your card as many times as you like on this device: PNG image, print PDF and sharing. The files you download are yours to keep. No account, no subscription, nothing to cancel.',
    'pay.launch':'Launch price until {date}, then {next}.','pay.instead':'instead of ',
    'pay.consent':'I ask for immediate access to the digital service and acknowledge that I lose my right of withdrawal once access is provided. I have read the <a href="/cgv" target="_blank" rel="noopener">terms of sale</a>.',
    'pay.go':'Pay {price}','pay.later':'Later',
    'pay.secure':'Secure payment by Stripe. None of your card\u2019s content is sent.',
    'pay.err':'The payment could not start, please try again in a moment.',
    'pay.changed':'The price just changed, please check the new amount.',
    'pay.canceled':'Payment cancelled, nothing was charged.',
    'pay.ok':'Payment received: download your card as many times as you like until {time}.',
    'pay.unlockerr':'Could not confirm the payment. If you were charged, write to us with the time of payment.',
    'pay.preview':'cartedepoche.fr · preview'
  }
};
var lang = 'fr';
function t(k){ var d=I18N[lang]||I18N.fr; return (k in d) ? d[k] : (I18N.fr[k]||k); }

/* ---------- formats & presets ---------- */
var FORMATS = {
  phone:  {w:1206, h:2622},
  story:  {w:1080, h:1920},
  square: {w:1080, h:1080}
};
/* Résolutions natives (pixels), fiches constructeurs : voir README. */
var PRESETS = [
  /* Apple */
  {id:'iphone-duo',        g:'apple',   label:'iPhone Duo (fermé)',                         w:1398, h:2034},
  {id:'iphone-duo-open',   g:'apple',   label:'iPhone Duo (déplié)',                        w:1878, h:2670},
  {id:'iphone-18-pro-max', g:'apple',   label:'iPhone 18 Pro Max',                          w:1320, h:2868},
  {id:'iphone-18-pro',     g:'apple',   label:'iPhone 18 Pro',                              w:1206, h:2622},
  {id:'iphone-17-pro-max', g:'apple',   label:'iPhone 17 Pro Max',                          w:1320, h:2868},
  {id:'iphone-17-pro',     g:'apple',   label:'iPhone 17 Pro',                              w:1206, h:2622},
  {id:'iphone-17',         g:'apple',   label:'iPhone 17',                                  w:1206, h:2622},
  {id:'iphone-air',        g:'apple',   label:'iPhone Air',                                 w:1260, h:2736},
  {id:'iphone-16-pro-max', g:'apple',   label:'iPhone 16 Pro Max',                          w:1320, h:2868},
  {id:'iphone-16-pro',     g:'apple',   label:'iPhone 16 Pro',                              w:1206, h:2622},
  {id:'iphone-16-plus',    g:'apple',   label:'iPhone 16 Plus / 15 Plus / 15 Pro Max / 14 Pro Max', w:1290, h:2796},
  {id:'iphone-16',         g:'apple',   label:'iPhone 16 / 15 / 15 Pro / 14 Pro',           w:1179, h:2556},
  {id:'iphone-16e',        g:'apple',   label:'iPhone 17e / 16e / 14 / 13 / 13 Pro / 12 / 12 Pro', w:1170, h:2532},
  {id:'iphone-14-plus',    g:'apple',   label:'iPhone 14 Plus / 13 Pro Max / 12 Pro Max',   w:1284, h:2778},
  {id:'iphone-13-mini',    g:'apple',   label:'iPhone 13 mini / 12 mini',                   w:1080, h:2340},
  {id:'iphone-11-pro-max', g:'apple',   label:'iPhone 11 Pro Max / XS Max',                 w:1242, h:2688},
  {id:'iphone-11-pro',     g:'apple',   label:'iPhone 11 Pro / XS / X',                     w:1125, h:2436},
  {id:'iphone-11',         g:'apple',   label:'iPhone 11 / XR',                             w:828,  h:1792},
  {id:'iphone-se',         g:'apple',   label:'iPhone SE / 8 / 7',                          w:750,  h:1334},
  /* Google */
  {id:'pixel-10-pro-xl',   g:'google',  label:'Pixel 11 Pro XL / 10 Pro XL / 9 Pro XL / 8 Pro',         w:1344, h:2992},
  {id:'pixel-10-pro',      g:'google',  label:'Pixel 11 Pro / 10 Pro / 9 Pro',                       w:1280, h:2856},
  {id:'pixel-9',           g:'google',  label:'Pixel 11 / 10 / 10a / 9 / 9a',                          w:1080, h:2424},
  {id:'pixel-8',           g:'google',  label:'Pixel 8 / 8a / 7 / 7a',                      w:1080, h:2400},
  {id:'pixel-7-pro',       g:'google',  label:'Pixel 7 Pro',                                w:1440, h:3120},
  /* Samsung */
  {id:'galaxy-s25-ultra',  g:'samsung', label:'Galaxy S26 Ultra / S26+ / S25 Ultra / S25+ / S24 Ultra / S24+', w:1440, h:3120},
  {id:'galaxy-s24',        g:'samsung', label:'Galaxy S26 / S25 / S24 / S23',                     w:1080, h:2340},
  {id:'galaxy-s23-ultra',  g:'samsung', label:'Galaxy S23 Ultra',                           w:1440, h:3088},
  {id:'galaxy-a',          g:'samsung', label:'Galaxy A57 / A56 / A55 / A37 / A36 / A35 / A16 / A15',   w:1080, h:2340},
  {id:'galaxy-z-flip7',    g:'samsung', label:'Galaxy Z Flip8 / Flip7',                       w:1080, h:2520},
  {id:'galaxy-z-flip6',    g:'samsung', label:'Galaxy Z Flip6 / Flip5',                     w:1080, h:2640},
  {id:'galaxy-z-fold8-ultra-open', g:'samsung', label:'Galaxy Z Fold8 Ultra (déplié)',          w:2504, h:2256},
  {id:'galaxy-z-fold8',    g:'samsung', label:'Galaxy Z Fold8 (fermé)',                     w:1248, h:1972},
  {id:'galaxy-z-fold8-open', g:'samsung', label:'Galaxy Z Fold8 (déplié)',                  w:1848, h:2448},
  {id:'galaxy-z-fold7',    g:'samsung', label:'Galaxy Z Fold8 Ultra / Fold7 (fermé)',                     w:1080, h:2520},
  {id:'galaxy-z-fold7-open', g:'samsung', label:'Galaxy Z Fold7 (déplié)',                  w:1968, h:2184},
  {id:'galaxy-z-fold6',    g:'samsung', label:'Galaxy Z Fold6 (fermé)',                     w:968,  h:2376},
  {id:'galaxy-z-fold6-open', g:'samsung', label:'Galaxy Z Fold6 (déplié)',                  w:1856, h:2160},
  /* Autres */
  {id:'oneplus-13',        g:'other',   label:'OnePlus 13 / 12',                            w:1440, h:3168},
  {id:'xiaomi-15',         g:'other',   label:'Xiaomi 15 / 14',                             w:1200, h:2670},
  {id:'nothing-phone-2',   g:'other',   label:'Nothing Phone (2)',                          w:1080, h:2412},
  {id:'fairphone-5',       g:'other',   label:'Fairphone 5',                                w:1224, h:2700},
  {id:'android',           g:'other',   label:'Android',                                    w:1080, h:2400}
];
var PRESET_GROUPS = [['apple','Apple'],['google','Google Pixel'],['samsung','Samsung Galaxy'],['other','fmt.group.other']];
var QRMODES = ['vcard','tel','email','web','text'];
var SWATCHES = [
  ['#101215','Encre'],['#1b3a5c','Bleu nuit'],['#24443a','Vert bouteille'],['#6e2233','Bordeaux'],
  ['#9c5a2d','Cuivre'],['#c9a227','Laiton'],['#d9d4c7','Lin'],['#f2f2ef','Papier']
];

/* Paires de polices (Google Fonts, OFL). title = nom et phrase, body = rôle et contacts. */
var FONTS = {
  editorial: {label:'Éditorial', title:'Fraunces',           body:'Archivo',        gt:'serif',      gb:'sans-serif',
              g:'family=Fraunces:ital,opsz,wght@0,9..144,300..800;1,9..144,300..700&family=Archivo:wght@400;500;600'},
  classic:   {label:'Classique', title:'Playfair Display',   body:'Source Sans 3',  gt:'serif',      gb:'sans-serif',
              g:'family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Source+Sans+3:wght@400;600'},
  modern:    {label:'Moderne',   title:'Inter',              body:'Inter',          gt:'sans-serif', gb:'sans-serif',
              g:'family=Inter:ital,wght@0,400;0,600;1,400'},
  elegant:   {label:'Élégant',   title:'Cormorant Garamond', body:'Montserrat',     gt:'serif',      gb:'sans-serif',
              g:'family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Montserrat:wght@400;500'},
  bold:      {label:'Brut',      title:'Space Grotesk',      body:'Space Grotesk',  gt:'sans-serif', gb:'sans-serif',
              g:'family=Space+Grotesk:wght@400;600'},
  friendly:  {label:'Rond',      title:'Nunito',             body:'Nunito',         gt:'sans-serif', gb:'sans-serif',
              g:'family=Nunito:ital,wght@0,400;0,700;1,400'},
  literary:  {label:'Littéraire', title:'Lora',               body:'Lato',           gt:'serif',      gb:'sans-serif',
              g:'family=Lora:ital,wght@0,400..700;1,400..700&family=Lato:wght@400;700'},
  geometric: {label:'Géométrique', title:'Poppins',           body:'Poppins',        gt:'sans-serif', gb:'sans-serif',
              g:'family=Poppins:ital,wght@0,400;0,500;0,600;1,400'},
  script:    {label:'Manuscrit', title:'Dancing Script',     body:'Work Sans',      gt:'serif',      gb:'sans-serif',
              g:'family=Dancing+Script:wght@400..700&family=Work+Sans:wght@400;500;600'},
  mono:      {label:'Technique', title:'IBM Plex Mono',      body:'IBM Plex Sans',  gt:'sans-serif', gb:'sans-serif',
              g:'family=IBM+Plex+Mono:ital,wght@0,400;0,600;1,400&family=IBM+Plex+Sans:wght@400;500;600'}
};
var SIZES = [0.85, 0.92, 1, 1.1, 1.22, 1.38, 1.55];

/* Impression : 300 dpi, fond perdu 3 mm, traits de coupe. */
var DPI=300, PX_PER_MM=DPI/25.4, PT_PER_MM=72/25.4, BLEED_MM=3, MARGIN_MM=8, MARK_GAP_MM=4, MARK_LEN_MM=4;
var PAPERS = { card55:{w:55,h:85}, a6:{w:105,h:148}, screen:null };

/* Thèmes par métier : un raccourci couleur + police, tout reste modifiable après. */
var THEMES = [
  {id:'craft',     bg:'#3b2f2a', font:'bold'},
  {id:'health',    bg:'#2f6f6a', font:'friendly'},
  {id:'beauty',    bg:'#d9c7c0', font:'elegant'},
  {id:'law',       bg:'#1b3a5c', font:'classic'},
  {id:'tech',      bg:'#0f172a', font:'modern'},
  {id:'shop',      bg:'#a16207', font:'geometric'},
  {id:'food',      bg:'#6e2233', font:'elegant'},
  {id:'estate',    bg:'#24443a', font:'editorial'},
  {id:'creative',  bg:'#f2f2ef', font:'editorial'},
  {id:'tourism',   bg:'#0b6e8f', font:'friendly'},
  {id:'sport',     bg:'#c2410c', font:'geometric'},
  {id:'education', bg:'#3d4f7c', font:'literary'},
  {id:'events',    bg:'#efe6d6', font:'script'},
  {id:'nature',    bg:'#4a6b2a', font:'friendly'},
  {id:'transport', bg:'#374151', font:'mono'},
  {id:'services',  bg:'#7c4a6e', font:'friendly'}
];
var VERSO_MODES=['none','logo','slogan'];

var EXTRA_MAX = 3;
var DEFAULTS = {
  name:'Camille Ravine',
  role:'Directrice de création',
  company:'Atelier Vacoa',
  phrase:'Identités visuelles & impression - Saint-Pierre.',
  phone:'+262 692 45 18 07',
  email:'camille@atelier-vacoa.re',
  web:'atelier-vacoa.re',
  address:'12 rue François de Mahy, 97410 Saint-Pierre',
  freetext:'Atelier ouvert du mardi au samedi, 9h-17h.'
};

var state = {
  fields: Object.assign({}, DEFAULTS),
  format: 'phone',
  phone: {preset:'iphone-16-pro', w:1206, h:2622},   /* dimensions du format "Téléphone" */
  qrMode: 'vcard',
  bgColor: '#101215',
  font: 'editorial',
  textScale: 1,
  paper: 'card55',
  a4: false,
  verso: {mode:'none', text:''},
  extra: [],          /* lignes de contact en plus : [{label, value}], 3 max */
  wallpaper: false,   /* mode fond d'écran : place réservée pour l'heure et les boutons de l'écran verrouillé */
  face: 'recto',
  images: {photo:null, logo:null, partner:null, bg:null},     /* objets Image */
  imageData: {photo:null, logo:null, partner:null, bg:null}   /* dataURL persistés */
};
var quotaHit = false;

function dims(){
  if(state.format==='phone') return {w:state.phone.w, h:state.phone.h};
  return FORMATS[state.format];
}
function phoneLabel(){
  var p=state.phone;
  if(p.preset==='screen') return t('fmt.screen.label');
  if(p.preset==='custom') return t('fmt.custom');
  for(var i=0;i<PRESETS.length;i++) if(PRESETS[i].id===p.preset) return PRESETS[i].label;
  return t('fmt.phone');
}
function screenSize(){
  var dpr = window.devicePixelRatio || 1;
  var w = Math.round(screen.width*dpr), h = Math.round(screen.height*dpr);
  if(!(w>0 && h>0)) return null;
  return {w:w, h:h};
}

/* ---------- typographie ---------- */
function TF(){ var f=FONTS[state.font]||FONTS.editorial; return '"'+f.title+'",'+(f.gt==='serif'?'Georgia,serif':'Arial,sans-serif'); }
function BF(){ var f=FONTS[state.font]||FONTS.editorial; return '"'+f.body+'",'+(f.gb==='serif'?'Georgia,serif':'Arial,sans-serif'); }
function fs(W,r){ return Math.round(W*r*state.textScale); }
var fontLinks={};
function ensureFont(id, cb){
  var f=FONTS[id]; if(!f) return;
  /* La feuille Google Fonts doit être chargée AVANT document.fonts.load : sinon les @font-face
     n'existent pas encore, load() se résout tout de suite sans rien charger, et la carte est
     dessinée avec la police de secours (cas d'un lien ?theme= ou ?font= ouvert directement). */
  if(!fontLinks[id]){
    var l=document.createElement('link'); l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?'+f.g+'&display=swap';
    fontLinks[id]=new Promise(function(ok){ l.onload=ok; l.onerror=ok; });
    document.head.appendChild(l);
  }
  if(document.fonts && document.fonts.load){
    fontLinks[id].then(function(){
      return Promise.all([
        document.fonts.load('600 100px "'+f.title+'"'),
        document.fonts.load('italic 400 100px "'+f.title+'"'),
        document.fonts.load('400 100px "'+f.body+'"')
      ]);
    }).then(function(){ if(cb) cb(); }).catch(function(){});
  }
}

/* ---------- persistence ---------- */
var KEY = 'carte-de-poche/v2', KEY_V1 = 'carte-de-poche/v1';
var IMG_KEYS = ['photo','logo','partner','bg'];
function readJSON(k){ try{ var r=localStorage.getItem(k); return r ? JSON.parse(r) : null; }catch(e){ return null; } }
function applySaved(d){
  if(!d) return;
  if(d.fields) for(var k in DEFAULTS){ if(typeof d.fields[k]==='string') state.fields[k]=d.fields[k]; }
  if(FORMATS[d.format]) state.format=d.format;
  if(d.phone && d.phone.w>0 && d.phone.h>0) state.phone={preset:String(d.phone.preset||'custom'), w:+d.phone.w, h:+d.phone.h};
  if(QRMODES.indexOf(d.qrMode)>=0) state.qrMode=d.qrMode;
  if(typeof d.bgColor==='string' && /^#[0-9a-f]{6}$/i.test(d.bgColor)) state.bgColor=d.bgColor;
  if(d.lang==='fr'||d.lang==='en') lang=d.lang;
  if(FONTS[d.font]) state.font=d.font;
  if(SIZES.indexOf(+d.textScale)>=0) state.textScale=+d.textScale;
  if(d.paper in PAPERS) state.paper=d.paper;
  if(typeof d.a4==='boolean') state.a4=d.a4;
  if(d.verso && VERSO_MODES.indexOf(d.verso.mode)>=0) state.verso={mode:d.verso.mode, text:String(d.verso.text||'')};
  if(typeof d.wallpaper==='boolean') state.wallpaper=d.wallpaper;
  if(Array.isArray(d.extra)) state.extra=d.extra.slice(0,EXTRA_MAX).filter(function(x){ return x && typeof x==='object'; }).map(function(x){ return {label:String(x.label||'').slice(0,12), value:String(x.value||'')}; });
  if(d.images) IMG_KEYS.forEach(function(k){ if(typeof d.images[k]==='string' && d.images[k].indexOf('data:image/')===0) state.imageData[k]=d.images[k]; });
}
function load(){
  var d=readJSON(KEY);
  if(!d){ d=readJSON(KEY_V1); if(d){ applySaved(d); try{ localStorage.removeItem(KEY_V1); }catch(e){} return; } }
  applySaved(d);
}
function save(){
  var base={v:2, fields:state.fields, format:state.format, phone:state.phone, qrMode:state.qrMode, bgColor:state.bgColor, lang:lang, font:state.font, textScale:state.textScale, paper:state.paper, a4:state.a4, verso:state.verso, extra:state.extra, wallpaper:state.wallpaper};
  var full=Object.assign({images:state.imageData}, base);
  try{ localStorage.setItem(KEY, JSON.stringify(full)); quotaHit=false; }
  catch(e){
    quotaHit=true;
    try{ localStorage.setItem(KEY, JSON.stringify(base)); }catch(e2){}
  }
  syncQuotaNote();
}
function syncQuotaNote(){
  var n=$('#quota-note');
  var hasImg = IMG_KEYS.some(function(k){ return !!state.imageData[k]; });
  n.hidden = !(quotaHit && hasImg);
  n.textContent = t('bg.quota');
}

/* ---------- URL de pré-remplissage ---------- */
var URL_FIELDS = ['name','role','company','phrase','phone','email','web','address','freetext'];
function applyParams(){
  var sp; try{ sp=new URLSearchParams(location.search); }catch(e){ return false; }
  var touched=false;
  var anyField = URL_FIELDS.some(function(k){ return sp.has(k); });
  if(anyField){ URL_FIELDS.forEach(function(k){ state.fields[k]=''; }); }
  URL_FIELDS.forEach(function(k){ if(sp.has(k)){ state.fields[k]=String(sp.get(k)).slice(0,500); touched=true; } });
  var c=sp.get('color'); if(c && /^#?[0-9a-f]{6}$/i.test(c)){ state.bgColor='#'+c.replace('#','').toLowerCase(); touched=true; }
  var f=sp.get('format'); if(f && FORMATS[f]){ state.format=f; touched=true; }
  var q=sp.get('qr'); if(q && QRMODES.indexOf(q)>=0){ state.qrMode=q; touched=true; }
  var pr=sp.get('preset');
  if(pr){
    for(var i=0;i<PRESETS.length;i++) if(PRESETS[i].id===pr){ state.phone={preset:pr,w:PRESETS[i].w,h:PRESETS[i].h}; state.format='phone'; touched=true; }
  }
  var w=parseInt(sp.get('w'),10), h=parseInt(sp.get('h'),10);
  if(w>=200 && h>=200 && w<=6000 && h<=6000){ state.phone={preset:'custom',w:w,h:h}; state.format='phone'; touched=true; }
  var fo=sp.get('font'); if(fo && FONTS[fo]){ state.font=fo; touched=true; }
  var sz=parseFloat(sp.get('size')); if(SIZES.indexOf(sz)>=0){ state.textScale=sz; touched=true; }
  var th=sp.get('theme'); if(th){ for(var ti=0;ti<THEMES.length;ti++) if(THEMES[ti].id===th){ state.bgColor=THEMES[ti].bg; state.font=THEMES[ti].font; touched=true; } }
  if(c && /^#?[0-9a-f]{6}$/i.test(c)) state.bgColor='#'+c.replace('#','').toLowerCase();
  if(fo && FONTS[fo]) state.font=fo;
  var vm=sp.get('verso'); if(vm && VERSO_MODES.indexOf(vm)>=0){ state.verso.mode=vm; touched=true; }
  if(sp.has('versotext')){ state.verso.text=String(sp.get('versotext')).slice(0,300); touched=true; }
  var pa=sp.get('paper'); if(pa && (pa in PAPERS)){ state.paper=pa; touched=true; }
  if(sp.has('a4')){ state.a4 = sp.get('a4')==='1'; touched=true; }
  var l=sp.get('lang'); if(l==='fr'||l==='en'){ lang=l; touched=true; }
  /* essai de la page d'accueil : le nom et le numéro tapés là-bas arrivent par le navigateur (sessionStorage), jamais par l'adresse */
  try{
    var es=JSON.parse(sessionStorage.getItem('carte-de-poche/essai')||'null'); sessionStorage.removeItem('carte-de-poche/essai');
    if(es && !anyField && typeof es.name==='string' && es.name.trim()){
      URL_FIELDS.forEach(function(k){ state.fields[k]=''; });
      state.fields.name=es.name.slice(0,500);
      if(typeof es.phone==='string') state.fields.phone=es.phone.slice(0,500);
      touched=true;
    }
  }catch(e){}
  return touched;
}
function buildShareUrl(){
  var sp=new URLSearchParams();
  URL_FIELDS.forEach(function(k){ var v=String(state.fields[k]||'').trim(); if(v) sp.set(k,v); });
  sp.set('color', state.bgColor.replace('#',''));
  if(state.qrMode!=='vcard') sp.set('qr', state.qrMode);
  if(state.format!=='phone') sp.set('format', state.format);
  else if(state.phone.preset==='custom' || state.phone.preset==='screen'){ sp.set('w', state.phone.w); sp.set('h', state.phone.h); }
  else if(state.phone.preset!=='iphone-16-pro') sp.set('preset', state.phone.preset);
  if(state.font!=='editorial') sp.set('font', state.font);
  if(state.textScale!==1) sp.set('size', String(state.textScale));
  if(state.paper!=='card55') sp.set('paper', state.paper);
  if(state.a4) sp.set('a4','1');
  if(state.verso.mode!=='none'){ sp.set('verso', state.verso.mode); if(state.verso.text) sp.set('versotext', state.verso.text); }
  sp.set('lang', lang);
  return location.origin + location.pathname + '?' + sp.toString();
}
function syncShareUrl(){ $('#share-url').value = buildShareUrl(); }

/* ---------- helpers ---------- */
function lum(hex){
  var h = hex.replace('#','');
  if(h.length===3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  var r=parseInt(h.substr(0,2),16)/255, g=parseInt(h.substr(2,2),16)/255, b=parseInt(h.substr(4,2),16)/255;
  var f=function(c){ return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4); };
  return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
}
function rr(c,x,y,w,h,r){
  c.beginPath();
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function drawCover(c,img,x,y,w,h){
  var ir=img.naturalWidth/img.naturalHeight, br=w/h, sw,sh,sx,sy;
  if(ir>br){ sh=img.naturalHeight; sw=sh*br; sx=(img.naturalWidth-sw)/2; sy=0; }
  else { sw=img.naturalWidth; sh=sw/br; sx=0; sy=(img.naturalHeight-sh)/2; }
  c.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}
function drawContain(c,img,cx,cy,maxW,maxH,align){
  var r=img.naturalWidth/img.naturalHeight, w=maxW, h=w/r;
  if(h>maxH){ h=maxH; w=h*r; }
  var x = align==='left' ? cx : (align==='right' ? cx-w : cx-w/2);
  c.drawImage(img,x,cy,w,h);
  return {w:w,h:h};
}
function fitFont(c,text,maxW,start,min,fam,weight,italic){
  var s=start;
  while(s>min){
    c.font=(italic?'italic ':'')+weight+' '+s+'px '+fam;
    if(c.measureText(text).width<=maxW) break;
    s-=Math.max(1,Math.round(s*0.03));
  }
  c.font=(italic?'italic ':'')+weight+' '+s+'px '+fam;
  return s;
}
/* Taille qui fait tenir `text` dans maxW (jamais plus grande que `size`, jamais sous 35 %).
   fontOf(s) donne la police CSS, track = espacement des lettres en fraction de la taille. */
function fitSize(c,text,maxW,size,fontOf,track){
  var s=size, min=size*0.35;
  for(;;){
    c.font=fontOf(s); c.letterSpacing=track ? (s*track)+'px' : '0px';
    var w=c.measureText(text).width; c.letterSpacing='0px';
    if(w<=maxW || s<=min) return s;
    s=Math.max(min, s*0.95);
  }
}
function wrap(c,text,maxW){
  var words=String(text).split(/\s+/), lines=[], cur='';
  for(var i=0;i<words.length;i++){
    var tt = cur ? cur+' '+words[i] : words[i];
    if(c.measureText(tt).width>maxW && cur){ lines.push(cur); cur=words[i]; }
    else cur=tt;
  }
  if(cur) lines.push(cur);
  return lines;
}

/* ---------- vCard / payload ---------- */
function esc(v){ return String(v||'').replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'); }
function normUrl(u){
  u=String(u||'').trim(); if(!u) return '';
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : 'https://'+u;
}
function vcard(){
  var f=state.fields, parts=String(f.name||'').trim().split(/\s+/);
  var last = parts.length>1 ? parts[parts.length-1] : (parts[0]||'');
  var first = parts.length>1 ? parts.slice(0,-1).join(' ') : '';
  var L=['BEGIN:VCARD','VERSION:3.0'];
  L.push('N:'+esc(last)+';'+esc(first)+';;;');
  if(f.name) L.push('FN:'+esc(f.name));
  if(f.company) L.push('ORG:'+esc(f.company));
  if(f.role) L.push('TITLE:'+esc(f.role));
  if(f.phone) L.push('TEL;TYPE=CELL,VOICE:'+esc(f.phone));
  if(f.email) L.push('EMAIL;TYPE=INTERNET,PREF:'+esc(f.email));
  if(f.web) L.push('URL:'+esc(normUrl(f.web)));
  if(f.address) L.push('ADR;TYPE=WORK:;;'+esc(f.address)+';;;;');
  var notes=[]; if(f.phrase) notes.push(f.phrase);
  state.extra.forEach(function(x){
    var v=String(x.value||'').trim(), lab=String(x.label||'').trim(); if(!v) return;
    if(/^(https?:\/\/|www\.)/i.test(v) || /^[^\s@]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) L.push('URL'+(lab?';TYPE='+esc(lab.replace(/[^\w-]/g,'')||'other'):'')+':'+esc(normUrl(v)));
    else notes.push(lab ? lab+' : '+v : v);
  });
  if(notes.length) L.push('NOTE:'+esc(notes.join('\n')));
  L.push('END:VCARD');
  return L.join('\r\n');
}
function payload(){
  var f=state.fields;
  switch(state.qrMode){
    case 'tel':   return f.phone ? 'tel:'+String(f.phone).replace(/[^\d+]/g,'') : '';
    case 'email': return f.email ? 'mailto:'+String(f.email).trim() : '';
    case 'web':   return normUrl(f.web);
    case 'text':  return String(f.freetext||'').trim();
    default:      return vcard();
  }
}

/* ---------- QR ---------- */
var qrCache = {key:null, qr:null};
function makeQR(text){
  if(!text || typeof qrcode!=='function') return null;
  if(qrCache.key===text) return qrCache.qr;
  try{
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var q = qrcode(0,'M');
    q.addData(text,'Byte');
    q.make();
    qrCache = {key:text, qr:q};
    return q;
  }catch(e){ qrCache={key:text,qr:null}; return null; }
}
function drawQR(c,qr,x,y,size){
  rr(c,x,y,size,size,size*0.055);
  c.fillStyle='#ffffff'; c.fill();
  if(!qr) return;
  var n=qr.getModuleCount(), quiet=4;
  var cell=Math.floor(size/(n+quiet*2));
  if(cell<1) cell=1;
  var total=cell*(n+quiet*2);
  var ox=Math.round(x+(size-total)/2)+quiet*cell;
  var oy=Math.round(y+(size-total)/2)+quiet*cell;
  c.fillStyle='#000000';
  for(var r=0;r<n;r++) for(var col=0;col<n;col++){
    if(qr.isDark(r,col)) c.fillRect(ox+col*cell, oy+r*cell, cell, cell);
  }
}

/* ---------- render ---------- */
function palette(){
  var onImage = !!state.images.bg;
  var light = onImage ? true : (lum(state.bgColor) < 0.5);
  return {
    fg: light ? '#ffffff' : '#14161a',
    mid: light ? 'rgba(255,255,255,0.80)' : 'rgba(20,22,26,0.72)',
    dim: light ? 'rgba(255,255,255,0.62)' : 'rgba(20,22,26,0.55)',
    hair: light ? 'rgba(255,255,255,0.26)' : 'rgba(20,22,26,0.20)'
  };
}
function contactRows(){
  var f=state.fields, rows=[];
  if(f.phone)   rows.push([t('row.tel'), f.phone]);
  if(f.email)   rows.push([t('row.mail'), f.email]);
  if(f.web)     rows.push([t('row.web'), f.web]);
  if(f.address) rows.push([t('row.adr'), f.address]);
  state.extra.forEach(function(x){ if(String(x.value).trim()) rows.push([String(x.label||'').trim().toUpperCase() || '\u00b7', String(x.value).trim()]); });
  return rows;
}

function renderInto(canvas, W, H, bleed, square, face){
  var prev=ctx, c=canvas.getContext('2d');
  var TW=W+2*bleed, TH=H+2*bleed;
  if(canvas.width!==TW||canvas.height!==TH){ canvas.width=TW; canvas.height=TH; }
  ctx=c;
  var p=palette(), f=state.fields, im=state.images;
  c.clearRect(0,0,TW,TH);
  /* le fond couvre toute la surface, fond perdu compris */
  if(im.bg){ drawCover(c,im.bg,0,0,TW,TH); c.fillStyle='rgba(8,10,12,0.48)'; c.fillRect(0,0,TW,TH); }
  else { c.fillStyle=state.bgColor; c.fillRect(0,0,TW,TH); }
  c.save(); c.translate(bleed,bleed);
  if(face==='verso'){ renderVerso(W,H,p,f,im); if(canvas===cv) drawPreviewMark(W,H,p); c.restore(); ctx=prev; return; }
  if(im.partner){
    var pad=W*0.055;
    drawContain(c,im.partner,W-pad,pad,W*0.20,W*0.075,'right');
  }
  var qr = makeQR(payload());
  if(square) renderSquare(W,H,p,f,im,qr);
  else renderTall(W,H,p,f,im,qr);
  if(canvas===cv) drawPreviewMark(W,H,p);
  c.restore();
  ctx=prev;
}
function drawPreviewMark(W,H,p){
  if(!paywallLocked()) return;
  var s=Math.max(10,Math.round(W*0.022));
  ctx.save(); ctx.font='500 '+s+'px "IBM Plex Mono",monospace'; ctx.fillStyle=p.dim; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.fillText(t('pay.preview'), W/2, H-Math.round(W*0.035)); ctx.restore();
}
function renderVerso(W,H,p,f,im){
  var cx=W/2, mode=state.verso.mode, blocks=[];
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  if(mode==='logo' && im.logo){
    var r=im.logo.naturalWidth/im.logo.naturalHeight, lw=W*0.55, lh=lw/r;
    if(lh>H*0.32){ lh=H*0.32; lw=lh*r; }
    blocks.push({h:lh, gap:1.0, draw:function(y){ ctx.drawImage(im.logo, cx-lw/2, y, lw, lh); }});
  } else if(mode==='slogan'){
    var txt=String(state.verso.text||f.phrase||'').trim();
    if(txt){
      var ps=fs(W,0.048);
      ctx.font='italic 400 '+ps+'px '+TF();
      var lines=wrap(ctx,txt,W*0.74);
      blocks.push({h:lines.length*ps*1.3, gap:1.0, draw:function(y){
        ctx.font='italic 400 '+ps+'px '+TF(); ctx.fillStyle=p.fg; ctx.textAlign='center';
        for(var i=0;i<lines.length;i++) ctx.fillText(lines[i], cx, y+ps+i*ps*1.3);
      }});
    }
    if(im.logo){
      var r2=im.logo.naturalWidth/im.logo.naturalHeight, lw2=Math.min(W*0.30, r2*W*0.09), lh2=lw2/r2;
      if(lh2>W*0.09){ lh2=W*0.09; lw2=lh2*r2; }
      blocks.unshift({h:lh2, gap:1.2, draw:function(y){ ctx.drawImage(im.logo, cx-lw2/2, y, lw2, lh2); }});
    }
  }
  if(f.company && !(mode==='logo' && im.logo)){
    var cs=fs(W,0.028);
    blocks.push({h:cs*1.4, gap:0, draw:function(y){
      ctx.font='500 '+cs+'px "IBM Plex Mono",monospace'; ctx.fillStyle=p.dim; ctx.textAlign='center';
      ctx.letterSpacing=(cs*0.16)+'px'; ctx.fillText(String(f.company).toUpperCase(), cx, y+cs); ctx.letterSpacing='0px';
    }});
  }
  if(f.web && mode!=='none'){
    var ws=fs(W,0.024);
    blocks.push({h:ws*1.3, gap:0.6, draw:function(y){
      ctx.font='400 '+ws+'px '+BF(); ctx.fillStyle=p.dim; ctx.textAlign='center'; ctx.fillText(f.web, cx, y+ws);
    }});
  }
  stack(blocks, H, W*0.06);
}
function render(){
  var D=dims();
  renderInto(cv, D.w, D.h, 0, state.format==='square', state.face);
  if(state.face!=='verso' && wallOn(D.w, D.h)) drawLockOverlay(D.w, D.h, palette());
}

/* Carte verticale. Toutes les tailles partent d'une largeur de référence U (= W en temps normal).
   Sur un écran large ou presque carré (ordinateur, pliable déplié), le contenu dépasserait en hauteur :
   on réduit alors U pour que tout tienne, et le bloc reste centré. */
/* Mode fond d'écran : sur l'écran verrouillé, la date et l'heure occupent le haut (≈ 27 % de la hauteur)
   et les boutons lampe / appareil photo le bas (≈ 13 %). La carte se range entre les deux. */
var WALL_TOP=0.27, WALL_BOTTOM=0.13;
function wallOn(W,H){ return state.wallpaper && state.format==='phone' && W===state.phone.w && H===state.phone.h; }
function renderTall(W,H,p,f,im,qr){
  var top=0, Hc=H;
  if(wallOn(W,H)){ top=Math.round(H*WALL_TOP); Hc=H-top-Math.round(H*WALL_BOTTOM); }
  var U=W, b=tallBlocks(U,W,Hc,p,f,im,qr), m=tallHeight(b,U), room=Hc*0.92;
  if(m>room){ U=W*room/m; b=tallBlocks(U,W,Hc,p,f,im,qr); }
  if(top){ ctx.save(); ctx.translate(0,top); }
  layout(b, Hc, U, top ? 0.9 : 0.82);
  if(top) ctx.restore();
}
/* aperçu seulement : date, heure et boutons de l'écran verrouillé, pour se repérer (jamais exporté) */
function drawLockOverlay(W,H,p){
  var c=cv.getContext('2d'), now=new Date();
  var sys='-apple-system,"SF Pro Display","Helvetica Neue",Inter,Arial,sans-serif';
  c.save(); c.globalAlpha=0.9; c.fillStyle=p.fg; c.textAlign='center'; c.textBaseline='alphabetic';
  var ds=Math.round(W*0.042), ts=Math.round(W*0.215);
  var date; try{ date=now.toLocaleDateString(lang==='fr'?'fr-FR':'en-GB',{weekday:'long',day:'numeric',month:'long'}); }catch(e){ date=''; }
  c.font='600 '+ds+'px '+sys; c.fillText(date.charAt(0).toUpperCase()+date.slice(1), W/2, H*0.085);
  c.font='600 '+ts+'px '+sys; c.fillText('9:41', W/2, H*0.085+ts*0.98);
  var r=W*0.058, y=H*0.915;
  c.globalAlpha=0.35; c.fillStyle=p.fg;
  [W*0.17, W*0.83].forEach(function(x){ c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); });
  c.globalAlpha=0.7; var bw=W*0.36, bh=Math.max(4,W*0.012);
  c.beginPath(); if(c.roundRect) c.roundRect(W/2-bw/2, H*0.978-bh/2, bw, bh, bh/2); else c.rect(W/2-bw/2, H*0.978-bh/2, bw, bh); c.fill();
  c.restore();
}
function tallHeight(blocks,U){
  var t=0; for(var i=0;i<blocks.length;i++){ t+=blocks[i].h; if(i<blocks.length-1) t+=blocks[i].gap*U*0.022; } return t;
}
function tallBlocks(W,Wfull,H,p,f,im,qr){
  var maxW = W*0.80, cx = Wfull/2;
  var blocks=[];

  if(im.logo){
    var lw = Math.min(W*0.42, im.logo.naturalWidth/im.logo.naturalHeight*(W*0.11));
    var lh = lw/(im.logo.naturalWidth/im.logo.naturalHeight);
    if(lh>W*0.11){ lh=W*0.11; lw=lh*(im.logo.naturalWidth/im.logo.naturalHeight); }
    blocks.push({h:lh, gap:1.0, draw:function(y){ ctx.drawImage(im.logo, cx-lw/2, y, lw, lh); }});
  }
  if(im.photo){
    var d=W*0.32;
    blocks.push({h:d, gap:1.0, draw:function(y){
      ctx.save(); ctx.beginPath(); ctx.arc(cx,y+d/2,d/2,0,Math.PI*2); ctx.closePath(); ctx.clip();
      drawCover(ctx,im.photo,cx-d/2,y,d,d); ctx.restore();
      ctx.beginPath(); ctx.arc(cx,y+d/2,d/2,0,Math.PI*2);
      ctx.strokeStyle=p.hair; ctx.lineWidth=W*0.004; ctx.stroke();
    }});
  }
  if(f.name){
    var ns = fitFont(ctx, f.name, maxW, fs(W,0.088), fs(W,0.040), TF(), 600, false);
    blocks.push({h:ns*1.02, gap:0.30, draw:function(y){
      ctx.font='600 '+ns+'px '+TF();
      ctx.fillStyle=p.fg; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText(f.name, cx, y+ns*0.80);
    }});
  }
  if(f.role){
    var rs=fitSize(ctx, f.role, maxW, fs(W,0.036), function(s){ return '400 '+s+'px '+BF(); });
    blocks.push({h:rs*1.25, gap:0.16, draw:function(y){
      ctx.font='400 '+rs+'px '+BF();
      ctx.fillStyle=p.mid; ctx.textAlign='center';
      ctx.fillText(f.role, cx, y+rs*0.95);
    }});
  }
  if(f.company){
    var cs=fitSize(ctx, String(f.company).toUpperCase(), maxW, fs(W,0.026), function(s){ return '500 '+s+'px "IBM Plex Mono",monospace'; }, 0.14);
    blocks.push({h:cs*1.4, gap:0.85, draw:function(y){
      ctx.font='500 '+cs+'px "IBM Plex Mono",monospace';
      ctx.fillStyle=p.dim; ctx.textAlign='center';
      ctx.save(); ctx.letterSpacing = (cs*0.14)+'px';
      ctx.fillText(String(f.company).toUpperCase(), cx, y+cs);
      ctx.restore(); ctx.letterSpacing='0px';
    }});
  }
  if(f.phrase){
    var ps=fs(W,0.031);
    ctx.font='italic 400 '+ps+'px '+TF();
    var plines=wrap(ctx,f.phrase,W*0.68);
    blocks.push({h:plines.length*ps*1.34, gap:1.15, draw:function(y){
      ctx.font='italic 400 '+ps+'px '+TF();
      ctx.fillStyle=p.mid; ctx.textAlign='center';
      for(var i=0;i<plines.length;i++) ctx.fillText(plines[i], cx, y+ps*1.0+i*ps*1.34);
    }});
  }

  var qs=Math.round(W*0.46);
  blocks.push({h:qs, gap:1.0, draw:function(y){ drawQR(ctx,qr,cx-qs/2,y,qs); }});

  var rows=contactRows();
  if(rows.length){
    var vs=fs(W,0.028), ls=fs(W,0.020);
    (function(){
      var widest=0, k;
      for(k=0;k<rows.length;k++){
        ctx.font='500 '+ls+'px "IBM Plex Mono",monospace'; ctx.letterSpacing=(ls*0.12)+'px';
        var lw0=Math.max(ctx.measureText(rows[k][0]).width, ls*0.62*rows[k][0].length); ctx.letterSpacing='0px';
        ctx.font='400 '+vs+'px '+BF();
        widest=Math.max(widest, lw0+W*0.024+ctx.measureText(rows[k][1]).width);
      }
      var room=W*0.88; if(widest>room){ var r=Math.max(0.35, room/widest); vs*=r; ls*=r; }
    })();
    var lineH=vs*1.85;
    blocks.push({h:rows.length*lineH, gap:0, draw:function(y){
      for(var i=0;i<rows.length;i++){
        var lab=rows[i][0], val=rows[i][1];
        ctx.font='500 '+ls+'px "IBM Plex Mono",monospace';
        ctx.letterSpacing=(ls*0.12)+'px';
        var lw2=Math.max(ctx.measureText(lab).width, ls*0.62*lab.length);
        ctx.letterSpacing='0px';
        ctx.font='400 '+vs+'px '+BF();
        var vw=ctx.measureText(val).width;
        var gap=W*0.024, tot=lw2+gap+vw, sx=cx-tot/2, by=y+vs*0.95+i*lineH;
        ctx.textAlign='left';
        ctx.font='500 '+ls+'px "IBM Plex Mono",monospace';
        ctx.letterSpacing=(ls*0.12)+'px';
        ctx.fillStyle=p.dim; ctx.fillText(lab, sx, by);
        ctx.letterSpacing='0px';
        ctx.font='400 '+vs+'px '+BF();
        ctx.fillStyle=p.fg; ctx.fillText(val, sx+lw2+gap, by);
      }
      ctx.textAlign='center';
    }});
  }

  return blocks;
}

function stack(blocks,H,unit){
  if(!blocks.length) return;
  var total=0,i;
  for(i=0;i<blocks.length;i++){ total+=blocks[i].h; if(i<blocks.length-1) total+=blocks[i].gap*unit; }
  var y=(H-total)/2;
  for(i=0;i<blocks.length;i++){ blocks[i].draw(y); y+=blocks[i].h; if(i<blocks.length-1) y+=blocks[i].gap*unit; }
}
function layout(blocks,H,W,fill){
  if(!blocks.length) return;
  var sumH=0, sumG=0, i;
  for(i=0;i<blocks.length;i++){ sumH+=blocks[i].h; if(i<blocks.length-1) sumG+=blocks[i].gap; }
  var minGap=W*0.022, target=H*fill;
  var free=target-sumH;
  if(free < minGap*sumG) free = minGap*sumG;
  var span=sumH+free, y=(H-span)/2;
  for(i=0;i<blocks.length;i++){
    blocks[i].draw(y);
    y+=blocks[i].h;
    if(i<blocks.length-1) y += sumG>0 ? free*(blocks[i].gap/sumG) : 0;
  }
}

function renderSquare(W,H,p,f,im,qr){
  var lx=W*0.075, lw=W*0.40, rx=W*0.545, rw=W*0.385;

  ctx.strokeStyle=p.hair; ctx.lineWidth=Math.max(1,W*0.0016);
  ctx.beginPath(); ctx.moveTo(W*0.495,H*0.16); ctx.lineTo(W*0.495,H*0.84); ctx.stroke();

  ctx.textAlign='left'; ctx.textBaseline='alphabetic';

  var left=[];
  if(im.logo){
    var r0=im.logo.naturalWidth/im.logo.naturalHeight, lgw=Math.min(lw*0.75, r0*(W*0.075)), lgh=lgw/r0;
    if(lgh>W*0.075){ lgh=W*0.075; lgw=lgh*r0; }
    left.push({h:lgh, gap:1.0, draw:function(y){ ctx.drawImage(im.logo, lx, y, lgw, lgh); }});
  }
  if(im.photo){
    var d=W*0.17;
    left.push({h:d, gap:1.0, draw:function(y){
      ctx.save(); ctx.beginPath(); ctx.arc(lx+d/2,y+d/2,d/2,0,Math.PI*2); ctx.clip();
      drawCover(ctx,im.photo,lx,y,d,d); ctx.restore();
      ctx.beginPath(); ctx.arc(lx+d/2,y+d/2,d/2,0,Math.PI*2);
      ctx.strokeStyle=p.hair; ctx.lineWidth=W*0.004; ctx.stroke();
    }});
  }
  if(f.name){
    ctx.textAlign='left';
    var ns=fitFont(ctx,f.name,lw,fs(W,0.062),Math.round(W*0.022),TF(),600,false);
    left.push({h:ns*1.02, gap:0.30, draw:function(y){
      ctx.font='600 '+ns+'px '+TF(); ctx.textAlign='left';
      ctx.fillStyle=p.fg; ctx.fillText(f.name, lx, y+ns*0.80);
    }});
  }
  if(f.role){
    var rs=fitSize(ctx, f.role, lw, fs(W,0.028), function(s){ return '400 '+s+'px '+BF(); });
    left.push({h:rs*1.25, gap:0.16, draw:function(y){
      ctx.font='400 '+rs+'px '+BF(); ctx.textAlign='left';
      ctx.fillStyle=p.mid; ctx.fillText(f.role, lx, y+rs*0.95);
    }});
  }
  if(f.company){
    var cs=fitSize(ctx, String(f.company).toUpperCase(), lw, fs(W,0.020), function(s){ return '500 '+s+'px "IBM Plex Mono",monospace'; }, 0.14);
    left.push({h:cs*1.4, gap:0.75, draw:function(y){
      ctx.font='500 '+cs+'px "IBM Plex Mono",monospace'; ctx.textAlign='left';
      ctx.letterSpacing=(cs*0.14)+'px'; ctx.fillStyle=p.dim;
      ctx.fillText(String(f.company).toUpperCase(), lx, y+cs);
      ctx.letterSpacing='0px';
    }});
  }
  if(f.phrase){
    var ps=fs(W,0.024);
    ctx.font='italic 400 '+ps+'px '+TF();
    var pl=wrap(ctx,f.phrase,lw);
    left.push({h:pl.length*ps*1.35, gap:0, draw:function(y){
      ctx.font='italic 400 '+ps+'px '+TF(); ctx.textAlign='left';
      ctx.fillStyle=p.mid;
      for(var i=0;i<pl.length;i++) ctx.fillText(pl[i], lx, y+ps+i*ps*1.35);
    }});
  }

  var right=[], qs=Math.round(rw*0.86);
  right.push({h:qs, gap:1.0, draw:function(y){ drawQR(ctx,qr,rx,y,qs); }});
  var rows=contactRows();
  if(rows.length){
    var vs=fs(W,0.022), ls=fs(W,0.016);
    (function(){
      var r=1, k;
      for(k=0;k<rows.length;k++){
        var words=String(rows[k][1]).split(/\s+/);
        for(var j=0;j<words.length;j++){ var s1=fitSize(ctx, words[j], rw, vs, function(s){ return '400 '+s+'px '+BF(); }); r=Math.min(r, s1/vs); }
      }
      vs*=r; ls*=r;
    })();
    var pre=[];
    ctx.font='400 '+vs+'px '+BF();
    for(var i=0;i<rows.length;i++) pre.push(wrap(ctx,rows[i][1],rw));
    var totalH=0;
    for(i=0;i<rows.length;i++) totalH += ls*1.5 + pre[i].length*vs*1.30 + vs*0.55;
    right.push({h:totalH, gap:0, draw:function(y){
      var yy=y;
      for(var i=0;i<rows.length;i++){
        ctx.font='500 '+ls+'px "IBM Plex Mono",monospace'; ctx.textAlign='left';
        ctx.letterSpacing=(ls*0.14)+'px'; ctx.fillStyle=p.dim;
        ctx.fillText(rows[i][0], rx, yy+ls);
        ctx.letterSpacing='0px';
        yy += ls*1.5;
        ctx.font='400 '+vs+'px '+BF(); ctx.fillStyle=p.fg;
        for(var j=0;j<pre[i].length;j++) ctx.fillText(pre[i][j], rx, yy+vs*0.9+j*vs*1.30);
        yy += pre[i].length*vs*1.30 + vs*0.55;
      }
    }});
  }

  stack(left, H, W*0.055);
  stack(right, H, W*0.055);
  ctx.textAlign='left';
}

/* ---------- UI ---------- */
var raf=null;
function schedule(){ if(raf) cancelAnimationFrame(raf); raf=requestAnimationFrame(function(){ raf=null; render(); syncMini(); syncShareUrl(); }); }

/* ---------- aperçu flottant (mobile) ----------
   Une vignette de la carte reste en bas à droite quand l'aperçu principal sort de l'écran.
   Elle passe en haut pendant la saisie (le clavier occupe le bas), et s'ouvre en grand au toucher
   sans faire défiler la page : on revient exactement où on était. */
var mini=$('#mini'), miniCv=$('#mini-cv'), miniFull=$('#mini-full'), miniBig=$('#mini-big');
var mq=window.matchMedia('(max-width:980px)'), stageOut=false, typing=false;
function syncMini(){
  if(!mq.matches) return;
  var W=cv.width, H=cv.height, maxW=78, maxH=150, k=Math.min(maxW/W, maxH/H);
  var w=Math.round(W*k), h=Math.round(H*k), dpr=Math.min(window.devicePixelRatio||1, 3);
  if(miniCv.width!==Math.round(w*dpr) || miniCv.height!==Math.round(h*dpr)){
    miniCv.width=Math.round(w*dpr); miniCv.height=Math.round(h*dpr);
    miniCv.style.width=w+'px'; miniCv.style.height=h+'px';
  }
  var c=miniCv.getContext('2d'); c.imageSmoothingQuality='high';
  c.clearRect(0,0,miniCv.width,miniCv.height); c.drawImage(cv,0,0,miniCv.width,miniCv.height);
}
function showMini(){
  var on = mq.matches && stageOut && miniFull.hidden;
  if(on && mini.hidden){ mini.hidden=false; syncMini(); void mini.offsetWidth; }
  mini.classList.toggle('on', on);
  mini.classList.toggle('top', typing);
  mini.tabIndex = on ? 0 : -1;
}
function openMini(){
  miniBig.width=cv.width; miniBig.height=cv.height; miniBig.getContext('2d').drawImage(cv,0,0);
  miniFull.hidden=false; document.body.style.overflow='hidden'; showMini();
  $('#mini-close').focus(); track('mini_preview', {});
}
function closeMini(){
  miniFull.hidden=true; document.body.style.overflow=''; showMini(); mini.focus({preventScroll:true});
}
if('IntersectionObserver' in window){
  new IntersectionObserver(function(es){ stageOut = !es[0].isIntersecting; showMini(); }, {threshold:0.15}).observe($('.stage'));
}
mini.addEventListener('click', openMini);
$('#mini-close').addEventListener('click', closeMini);
miniFull.addEventListener('click', function(e){ if(e.target===miniFull) closeMini(); });
document.addEventListener('keydown', function(e){ if(e.key==='Escape' && !miniFull.hidden) closeMini(); });
document.addEventListener('focusin', function(e){ var el=e.target; typing = !!el && (el.tagName==='TEXTAREA' || (el.tagName==='INPUT' && /^(text|email|tel|url|search|number)$/.test(el.type))); showMini(); });
document.addEventListener('focusout', function(){ setTimeout(function(){ var el=document.activeElement; typing = !!el && (el.tagName==='TEXTAREA' || (el.tagName==='INPUT' && /^(text|email|tel|url|search|number)$/.test(el.type))); showMini(); }, 0); });
if(mq.addEventListener) mq.addEventListener('change', function(){ syncMini(); showMini(); });

function buildSeg(host, keys, labelOf, current, onPick){
  host.innerHTML='';
  keys.forEach(function(k){
    var b=document.createElement('button');
    b.type='button'; b.textContent=labelOf(k); b.dataset.k=k;
    b.setAttribute('aria-pressed', String(k===current()));
    b.addEventListener('click', function(){
      onPick(k);
      Array.prototype.forEach.call(host.children,function(c){ c.setAttribute('aria-pressed', String(c.dataset.k===k)); });
    });
    host.appendChild(b);
  });
}
function syncSeg(host, current){
  Array.prototype.forEach.call(host.children,function(c){ c.setAttribute('aria-pressed', String(c.dataset.k===current)); });
}

function updateDim(){
  var D=dims(), label = state.format==='phone' ? t('fmt.phone')+' · '+phoneLabel() : t('fmt.'+state.format);
  $('#dim').textContent = label+' · '+D.w+' × '+D.h+(state.face==='verso'?' · '+t('face.verso'):'');
  $('#phone-row').hidden = state.format!=='phone';
  $('#wall-row').hidden = state.format!=='phone';
  $('#f-wall').checked = !!state.wallpaper;
  $('#fmt-note').textContent = (state.format==='phone' && state.phone.preset==='screen') ? t('fmt.note.screen') : t('fmt.note');
  syncPresetSelect(); syncPaperSelect();
}
$('#f-wall').addEventListener('change', function(){ state.wallpaper=this.checked; save(); schedule(); track('wallpaper', {on:state.wallpaper}); });
function updateQrNote(){
  $('#qr-note').textContent = t('qr.'+state.qrMode+'.note');
  $('#freetext-wrap').hidden = state.qrMode!=='text';
  $('#mode-dim').textContent = t('qr.dim')+t('qr.'+state.qrMode);
}

/* thème actif : couleur + police correspondent à un thème */
function activeTheme(){
  for(var i=0;i<THEMES.length;i++) if(THEMES[i].bg.toLowerCase()===state.bgColor.toLowerCase() && THEMES[i].font===state.font) return THEMES[i].id;
  return null;
}
function syncVerso(){
  var m=state.verso.mode;
  $('#verso-text-wrap').hidden = m!=='slogan';
  $('#face').hidden = m==='none';
  var n=$('#verso-note'); n.textContent = (m==='logo' && !state.images.logo) ? t('verso.nologo') : t('verso.note.'+m);
  var sb=$('#verso-see'); if(sb){ sb.hidden = m==='none'; sb.textContent = state.face==='verso' ? t('verso.seefront') : t('verso.see'); }
}
$('#f-verso-text').addEventListener('input', function(){ state.verso.text=this.value; save(); schedule(); });
/* « Voir le dos » : bascule l'aperçu ; sur mobile, si l'aperçu est hors écran, l'ouvre en grand */
$('#verso-see').addEventListener('click', function(e){
  e.preventDefault();
  state.face = state.face==='verso' ? 'recto' : 'verso';
  syncSeg($('#face'), state.face); updateDim(); syncVerso(); schedule();
  if(state.face==='verso' && mq.matches && stageOut){ requestAnimationFrame(function(){ requestAnimationFrame(openMini); }); }
  track('see_back', {face:state.face});
});

/* presets */
function syncPresetSelect(){
  var sel=$('#f-preset'), p=state.phone; sel.innerHTML='';
  PRESET_GROUPS.forEach(function(gr){
    var og=document.createElement('optgroup'); og.label = gr[1].indexOf('fmt.')===0 ? t(gr[1]) : gr[1];
    PRESETS.forEach(function(q){
      if(q.g!==gr[0]) return;
      var o=document.createElement('option'); o.value=q.id; o.textContent=q.label+' \u00b7 '+q.w+' \u00d7 '+q.h; og.appendChild(o);
    });
    sel.appendChild(og);
  });
  var os=document.createElement('option'); os.value='screen';
  os.textContent = t('fmt.screen.label') + (p.preset==='screen' ? ' \u00b7 '+p.w+' \u00d7 '+p.h : '');
  sel.appendChild(os);
  if(p.preset==='custom'){
    var oc=document.createElement('option'); oc.value='custom'; oc.textContent=t('fmt.custom')+' \u00b7 '+p.w+' \u00d7 '+p.h; sel.appendChild(oc);
  }
  sel.value = p.preset;
}
function pickScreen(){
  var s=screenSize(); if(!s) return false;
  state.phone={preset:'screen',w:s.w,h:s.h}; state.format='phone';
  syncSeg($('#formats'),'phone'); save(); updateDim(); schedule();
  track('my_screen', {w:s.w, h:s.h});
  return true;
}
$('#f-preset').addEventListener('change', function(){
  var id=this.value;
  if(id==='screen'){ if(!pickScreen()) syncPresetSelect(); return; }
  for(var i=0;i<PRESETS.length;i++) if(PRESETS[i].id===id){ state.phone={preset:id,w:PRESETS[i].w,h:PRESETS[i].h}; }
  state.format='phone'; syncSeg($('#formats'),'phone'); save(); updateDim(); schedule();
  track('preset', {preset:id});
});
$('#myscreen').addEventListener('click', pickScreen);

/* champs texte */
$$('[data-field]').forEach(function(el){
  var k=el.dataset.field;
  el.addEventListener('input', function(){ state.fields[k]=el.value; save(); schedule(); });
});
/* ---------- lignes en plus (bouton +) ---------- */
function buildExtra(){
  var host=$('#extra-rows'); if(!host) return; host.textContent='';
  state.extra.forEach(function(x,i){
    var row=document.createElement('div'); row.className='extra-row';
    function field(key,val,ph,max,onIn){
      var w=document.createElement('div'); w.className='f';
      var id='f-extra-'+key+'-'+i, lb=document.createElement('label'); lb.htmlFor=id; lb.textContent=t('extra.'+key);
      var inp=document.createElement('input'); inp.id=id; inp.type='text'; inp.autocomplete='off'; inp.value=val; inp.placeholder=t(ph); if(max) inp.maxLength=max;
      inp.addEventListener('input', function(){ onIn(inp.value); save(); schedule(); });
      w.appendChild(lb); w.appendChild(inp); return w;
    }
    row.appendChild(field('label', x.label, 'extra.label.ph', 12, function(v){ x.label=v; }));
    row.appendChild(field('value', x.value, 'extra.value.ph', 0, function(v){ x.value=v; }));
    var del=document.createElement('button'); del.type='button'; del.className='extra-del'; del.innerHTML='&times;'; del.setAttribute('aria-label', t('extra.del')); del.title=t('extra.del');
    del.addEventListener('click', function(){ state.extra.splice(i,1); save(); buildExtra(); schedule(); var b=$('#add-row'); if(b) b.focus(); });
    row.appendChild(del); host.appendChild(row);
  });
  var full=state.extra.length>=EXTRA_MAX;
  $('#add-row').hidden=full;
  $('#extra-note').textContent = full ? t('extra.full') : t('extra.note');
}
$('#add-row').addEventListener('click', function(){
  if(state.extra.length>=EXTRA_MAX) return;
  state.extra.push({label:'', value:''}); save(); buildExtra();
  var inp=$('#f-extra-label-'+(state.extra.length-1)); if(inp) inp.focus();
  track('extra_line', {n:state.extra.length});
});
function syncFields(){ $$('[data-field]').forEach(function(el){ el.value = state.fields[el.dataset.field]||''; }); var vt=$('#f-verso-text'); if(vt) vt.value=state.verso.text||''; }

/* pastilles de fond */
(function(){
  var host=$('#swatches');
  SWATCHES.forEach(function(s){
    var b=document.createElement('button');
    b.type='button'; b.className='sw'; b.style.background=s[0]; b.title=s[1];
    b.setAttribute('aria-label', s[1]);
    b.addEventListener('click', function(){
      state.bgColor=s[0]; $('#picker').value=s[0]; save(); syncSwatches(); schedule();
    });
    host.appendChild(b);
  });
  var wrapEl=document.createElement('span'); wrapEl.className='picker';
  var inp=document.createElement('input'); inp.type='color'; inp.id='picker'; inp.value=state.bgColor;
  inp.setAttribute('data-i18n-aria','picker.aria');
  var lab=document.createElement('span'); lab.setAttribute('data-i18n','picker');
  inp.addEventListener('input', function(){ state.bgColor=inp.value; save(); syncSwatches(); schedule(); });
  wrapEl.appendChild(inp); wrapEl.appendChild(lab); host.appendChild(wrapEl);
})();
/* phrase « ton propre style » : {color} et {font} deviennent des liens qui amènent à la bonne section */
function buildThemeDiy(){
  var el=$('#theme-diy'); if(!el) return; el.textContent='';
  var targets={color:['#swatches','theme.diy.color'], font:['#sec-typo','theme.diy.font']};
  t('theme.diy').split(/(\{color\}|\{font\})/).forEach(function(part){
    var m=/^\{(color|font)\}$/.exec(part);
    if(!m){ el.appendChild(document.createTextNode(part)); return; }
    var a=document.createElement('a'), tg=targets[m[1]]; a.href=tg[0]; a.textContent=t(tg[1]);
    a.addEventListener('click', function(e){
      var dest=$(tg[0]); if(!dest) return; e.preventDefault();
      var smooth=!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      dest.scrollIntoView({behavior:smooth?'smooth':'auto', block:'center'});
      dest.classList.toggle('flash', false); void dest.offsetWidth; dest.classList.toggle('flash', true);
    });
    el.appendChild(a);
  });
}
function syncSwatches(){
  var th=$('#themes'); if(th && th.children.length) syncSeg(th, activeTheme());
  $$('.sw').forEach(function(b,i){
    b.setAttribute('aria-pressed', String(SWATCHES[i][0].toLowerCase()===state.bgColor.toLowerCase()));
  });
  $('#bg-note').textContent = state.images.bg ? t('bg.image') : t('bg.color');
  /* « Style personnalisé » : aucun thème ne correspond, et ce n'est plus le réglage de départ */
  var tc=$('#theme-custom'); if(tc){ tc.hidden = !!activeTheme() || (state.bgColor.toLowerCase()==='#101215' && state.font==='editorial'); tc.textContent=t('theme.custom'); }
  var pk=$('#picker'); if(pk) pk.value=state.bgColor;
}

/* images : chargement, réduction, mémorisation */
var MAX_SIDE = 1600;
function shrink(img, type){
  var w=img.naturalWidth, h=img.naturalHeight;
  if(!(w>0 && h>0)) return null;
  var keepAlpha = /png|svg|webp|gif/i.test(type||'');
  var s = Math.min(1, MAX_SIDE/Math.max(w,h));
  if(s===1 && /png|jpe?g/i.test(type||'') && img.src.indexOf('data:')===0) return img.src;
  var c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
  var x=c.getContext('2d'); x.drawImage(img,0,0,c.width,c.height);
  try{ return keepAlpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg',0.9); }catch(e){ return null; }
}
function setImage(key, dataUrl, zone, cb){
  var img=new Image();
  img.onload=function(){
    if(!(img.naturalWidth>0 && img.naturalHeight>0)){ if(cb) cb(false); return; }
    state.images[key]=img;
    if(zone){ zone.querySelector('.z-thumb').src=dataUrl; zone.classList.add('filled'); }
    if(cb) cb(true);
  };
  img.onerror=function(){ if(cb) cb(false); };
  img.src=dataUrl;
}
$$('.zone').forEach(function(z){
  var key=z.dataset.zone, input=z.querySelector('input[type=file]');
  var thumb=z.querySelector('.z-thumb'), clear=z.querySelector('.z-clear');

  function accept(file){
    if(!file || !/^image\//.test(file.type)) return;
    var fr=new FileReader();
    fr.onload=function(){
      var raw=new Image();
      raw.onload=function(){
        var small = shrink(raw, file.type) || fr.result;
        state.imageData[key]=small;
        setImage(key, small, z, function(){ save(); syncSwatches(); syncVerso(); schedule(); track('image', {zone:key}); });
      };
      raw.onerror=function(){};
      raw.src=fr.result;
    };
    fr.readAsDataURL(file);
  }
  z.addEventListener('click', function(e){ if(e.target===clear) return; input.click(); });
  z.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); input.click(); } });
  input.addEventListener('change', function(){ accept(input.files && input.files[0]); input.value=''; });
  z.addEventListener('dragover', function(e){ e.preventDefault(); z.classList.add('over'); });
  z.addEventListener('dragleave', function(){ z.classList.remove('over'); });
  z.addEventListener('drop', function(e){
    e.preventDefault(); z.classList.remove('over');
    accept(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
  });
  clear.addEventListener('click', function(e){
    e.stopPropagation();
    state.images[key]=null; state.imageData[key]=null; thumb.removeAttribute('src'); z.classList.remove('filled');
    save(); syncSwatches(); syncVerso(); schedule();
  });
});
function restoreImages(){
  IMG_KEYS.forEach(function(k){
    var d=state.imageData[k]; if(!d) return;
    var z=document.querySelector('.zone[data-zone="'+k+'"]');
    setImage(k, d, z, function(ok){ if(!ok){ state.imageData[k]=null; } syncSwatches(); schedule(); });
  });
}

/* ---------- PDF imprimeur (écrit sans bibliothèque) ---------- */
function paperSpec(){
  var D=dims();
  if(state.paper==='screen') return {px:D.w, py:D.h, wmm:D.w/PX_PER_MM, hmm:D.h/PX_PER_MM, square:state.format==='square', tag:Math.round(D.w/PX_PER_MM)+'x'+Math.round(D.h/PX_PER_MM)};
  var P=PAPERS[state.paper];
  return {px:Math.round(P.w*PX_PER_MM), py:Math.round(P.h*PX_PER_MM), wmm:P.w, hmm:P.h, square:false, tag:state.paper==='a6'?'a6':P.w+'x'+P.h};
}
function deflateBytes(bytes){
  if(typeof CompressionStream!=='function') return Promise.resolve(null);
  try{
    var cs=new CompressionStream('deflate'), w=cs.writable.getWriter();
    w.write(bytes); w.close();
    return new Response(cs.readable).arrayBuffer().then(function(b){ return new Uint8Array(b); }).catch(function(){ return null; });
  }catch(e){ return Promise.resolve(null); }
}
function canvasImageData(canvas){
  var c=canvas.getContext('2d'), w=canvas.width, h=canvas.height, d=c.getImageData(0,0,w,h).data;
  var rgb=new Uint8Array(w*h*3), j=0;
  for(var i=0;i<d.length;i+=4){ rgb[j++]=d[i]; rgb[j++]=d[i+1]; rgb[j++]=d[i+2]; }
  return deflateBytes(rgb).then(function(z){
    if(z) return {bytes:z, filter:'FlateDecode'};
    return new Promise(function(res){ canvas.toBlob(function(b){ res(b); }, 'image/jpeg', 0.95); })
      .then(function(b){ return b.arrayBuffer(); }).then(function(ab){ return {bytes:new Uint8Array(ab), filter:'DCTDecode'}; });
  });
}
function n2(x){ return (Math.round(x*100)/100).toString(); }
function pdfStr(s){ return '('+String(s||'').replace(/[^\x20-\x7e]/g,'').replace(/[\\()]/g,function(m){ return '\\'+m; })+')'; }
function buildPdf(pages, title){
  /* pages: [{imgW, imgH, img{bytes,filter}, pageW, pageH, imgX, imgY, imgWpt, imgHpt, trim, bleed, marks}] */
  var enc=new TextEncoder(), parts=[], offsets=[], len=0, n=0;
  function push(s){ var b=(typeof s==='string')?enc.encode(s):s; parts.push(b); len+=b.length; }
  function obj(body, stream){ n++; offsets.push(len); push(n+' 0 obj\n'); push(body); if(stream){ push('\nstream\n'); push(stream); push('\nendstream'); } push('\nendobj\n'); return n; }
  var box=function(b){ return '['+n2(b[0])+' '+n2(b[1])+' '+n2(b[0]+b[2])+' '+n2(b[1]+b[3])+']'; };
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  /* numérotation : 1 catalogue, 2 pages, puis 3 objets par page, puis info */
  var kids=[]; for(var i=0;i<pages.length;i++) kids.push((3+i*3)+' 0 R');
  obj('<< /Type /Catalog /Pages 2 0 R >>');
  obj('<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>');
  pages.forEach(function(o,i){
    var pageNo=3+i*3, contentNo=pageNo+1, imgNo=pageNo+2;
    var content='q '+n2(o.imgWpt)+' 0 0 '+n2(o.imgHpt)+' '+n2(o.imgX)+' '+n2(o.imgY)+' cm /Im1 Do Q\n0 G 0.25 w\n';
    o.marks.forEach(function(m){ content+=n2(m[0])+' '+n2(m[1])+' m '+n2(m[2])+' '+n2(m[3])+' l S\n'; });
    var cb=enc.encode(content);
    obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+n2(o.pageW)+' '+n2(o.pageH)+'] /TrimBox '+box(o.trim)+' /BleedBox '+box(o.bleed)+' /Resources << /XObject << /Im1 '+imgNo+' 0 R >> >> /Contents '+contentNo+' 0 R >>');
    obj('<< /Length '+cb.length+' >>', cb);
    obj('<< /Type /XObject /Subtype /Image /Width '+o.imgW+' /Height '+o.imgH+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /'+o.img.filter+' /Length '+o.img.bytes.length+' >>', o.img.bytes);
  });
  var infoNo=obj('<< /Title '+pdfStr(title)+' /Producer (Carte de poche) /Creator (cartedepoche.fr) >>');
  var xref=len, pad=function(x){ return ('0000000000'+x).slice(-10); };
  var x='xref\n0 '+(n+1)+'\n0000000000 65535 f \n';
  for(i=0;i<offsets.length;i++) x+=pad(offsets[i])+' 00000 n \n';
  x+='trailer\n<< /Size '+(n+1)+' /Root 1 0 R /Info '+infoNo+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  push(x);
  return new Blob(parts, {type:'application/pdf'});
}
function makePdf(){
  var S=paperSpec(), bleedPx=Math.round(BLEED_MM*PX_PER_MM);
  var faces=['recto']; if(state.verso.mode!=='none') faces.push('verso');
  var canvases=faces.map(function(face){ var off=document.createElement('canvas'); renderInto(off, S.px, S.py, bleedPx, S.square, face); return off; });
  var off=canvases[0], imgW=off.width, imgH=off.height;
  var imgWmm=imgW/PX_PER_MM, imgHmm=imgH/PX_PER_MM, bmm=bleedPx/PX_PER_MM;
  var tw=S.wmm, th=S.hmm, M=MARGIN_MM, scale=1, pageW, pageH, ox, oy, reduced=false;
  if(state.a4){
    pageW=210; pageH=297;
    var bw=tw+2*M, bh=th+2*M, fit=Math.min((pageW-10)/bw,(pageH-10)/bh);
    if(fit<1){ scale=fit; reduced=true; }
    ox=(pageW-tw*scale)/2; oy=(pageH-th*scale)/2;
  } else { pageW=tw+2*M; pageH=th+2*M; ox=M; oy=M; }
  var twS=tw*scale, thS=th*scale, bS=bmm*scale;
  var g=MARK_GAP_MM, L=MARK_LEN_MM, marks=[], x0=ox, y0=oy, x1=ox+twS, y1=oy+thS;
  [[x0,y0,-1,-1],[x1,y0,1,-1],[x0,y1,-1,1],[x1,y1,1,1]].forEach(function(c){
    marks.push([c[0]+c[2]*g, c[1], c[0]+c[2]*(g+L), c[1]]);
    marks.push([c[0], c[1]+c[3]*g, c[0], c[1]+c[3]*(g+L)]);
  });
  var pt=function(mm){ return mm*PT_PER_MM; };
  return Promise.all(canvases.map(canvasImageData)).then(function(imgs){
    var pages=imgs.map(function(img){ return {
      imgW:imgW, imgH:imgH, img:img,
      pageW:pt(pageW), pageH:pt(pageH),
      imgX:pt(ox-bS), imgY:pt(oy-bS), imgWpt:pt(imgWmm*scale), imgHpt:pt(imgHmm*scale),
      trim:[pt(ox),pt(oy),pt(twS),pt(thS)], bleed:[pt(ox-bS),pt(oy-bS),pt(twS+2*bS),pt(thS+2*bS)],
      marks:marks.map(function(m){ return m.map(pt); })
    }; });
    var blob=buildPdf(pages, state.fields.name||t('title'));
    var img=imgs[0];
    var base=(state.fields.name||'carte').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')||'carte';
    var name=base+'-impression-'+S.tag+(state.a4?'-a4':'')+(reduced?'-reduit':'')+(faces.length>1?'-recto-verso':'')+'.pdf';
    return {blob:blob, name:name, lossless:img.filter==='FlateDecode'};
  });
}
function syncPaperSelect(){
  var sel=$('#f-paper'); if(!sel) return; sel.innerHTML='';
  Object.keys(PAPERS).forEach(function(k){
    var o=document.createElement('option'); o.value=k;
    var D=dims();
    o.textContent = t('paper.'+k) + (k==='screen' ? ' ('+Math.round(D.w/PX_PER_MM)+' × '+Math.round(D.h/PX_PER_MM)+' mm)' : '');
    sel.appendChild(o);
  });
  sel.value=state.paper;
  var a4=$('#f-a4'); if(a4) a4.checked=!!state.a4;
}
(function(){
  var sel=$('#f-paper'), a4=$('#f-a4'), btn=$('#pdf'), sh=$('#pdfshare');
  if(!sel||!btn) return;
  sel.addEventListener('change', function(){ state.paper=sel.value; save(); syncShareUrl(); });
  a4.addEventListener('change', function(){ state.a4=a4.checked; save(); syncShareUrl(); });
  btn.addEventListener('click', function(){
    var st=$('#status'); btn.disabled=true; st.textContent=t('st.pdfprep');
    makePdf().then(function(r){
      var url=URL.createObjectURL(r.blob), el=document.createElement('a'); el.href=url; el.download=r.name; el.rel='noopener';
      document.body.appendChild(el); el.click(); el.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
      st.textContent=t('st.pdfsaved')+r.name+' ('+Math.round(r.blob.size/1024)+' Ko).';
      track('pdf', {paper:state.paper, a4:state.a4?1:0, lossless:r.lossless?1:0, verso:state.verso.mode});
    }).catch(function(){ st.textContent=t('st.pdferr'); }).then(function(){ btn.disabled=false; });
  });
  var canSharePdf=false;
  try{ if(navigator.canShare && typeof File==='function') canSharePdf=navigator.canShare({files:[new File([new Uint8Array([37,80,68,70])],'x.pdf',{type:'application/pdf'})]}); }catch(e){}
  if(sh){
    sh.hidden=!canSharePdf;
    sh.addEventListener('click', function(){
      var st=$('#status'); sh.disabled=true; st.textContent=t('st.pdfprep');
      makePdf().then(function(r){
        var file=new File([r.blob], r.name, {type:'application/pdf'});
        return navigator.share({files:[file], title:state.fields.name||t('title')}).then(function(){ st.textContent=t('st.shared'); track('pdf_share', {paper:state.paper}); });
      }).catch(function(err){ st.textContent=(err&&err.name==='AbortError')?t('st.share.cancel'):t('st.pdferr'); }).then(function(){ sh.disabled=false; });
    });
  }
})();

/* téléchargement & partage */
function filename(){
  var base=(state.fields.name||'carte').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')||'carte';
  var D=dims();
  return base+'-'+state.format+'-'+D.w+'x'+D.h+(state.face==='verso'?'-verso':'')+'.png';
}
/* L'image exportée est redessinée à part : l'aperçu peut porter des repères (heure de l'écran
   verrouillé, mention « aperçu ») qui ne doivent jamais se retrouver dans le fichier. */
function toBlob(cb){
  try{
    var D=dims(), off=document.createElement('canvas');
    renderInto(off, D.w, D.h, 0, state.format==='square', state.face);
    off.toBlob(function(b){ cb(b||null); }, 'image/png');
  }catch(e){ cb(null); }
}
$('#dl').addEventListener('click', function(){
  var btn=this, st=$('#status'), name=filename();
  btn.disabled=true; st.textContent=t('st.prep');
  toBlob(function(blob){
    btn.disabled=false;
    if(!blob){ st.textContent=t('st.err'); return; }
    try{
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a'); a.href=url; a.download=name; a.rel='noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
      var D=dims(); st.textContent=t('st.saved')+name+' ('+D.w+' × '+D.h+').';
      track('download', {format:state.format, preset:state.format==='phone'?state.phone.preset:state.format, qr:state.qrMode, lang:lang});
    }catch(e){ st.textContent=t('st.fallback'); }
  });
});
var canShareFiles=false;
try{
  if(navigator.canShare && typeof File==='function'){
    canShareFiles = navigator.canShare({files:[new File([new Uint8Array([137,80,78,71])], 'x.png', {type:'image/png'})]});
  }
}catch(e){ canShareFiles=false; }
$('#share').hidden = !canShareFiles;
$('#share').addEventListener('click', function(){
  var btn=this, st=$('#status'), name=filename();
  btn.disabled=true; st.textContent=t('st.prep');
  toBlob(function(blob){
    if(!blob){ btn.disabled=false; st.textContent=t('st.err'); return; }
    var file=new File([blob], name, {type:'image/png'});
    navigator.share({files:[file], title:state.fields.name||t('title')}).then(function(){
      st.textContent=t('st.shared');
      track('share', {format:state.format, preset:state.format==='phone'?state.phone.preset:state.format, qr:state.qrMode, lang:lang});
    }).catch(function(err){
      st.textContent = (err && err.name==='AbortError') ? t('st.share.cancel') : t('st.fallback');
    }).then(function(){ btn.disabled=false; });
  });
});

/* lien de pré-remplissage */
$('#copy').addEventListener('click', function(){
  var url=buildShareUrl(), st=$('#share-status'), inp=$('#share-url');
  inp.value=url;
  var done=function(){ st.textContent=t('share.copied'); track('copy_link', {qr:state.qrMode, lang:lang}); };
  var fail=function(){ st.textContent=t('share.copyfail'); inp.focus(); inp.select(); };
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fail);
  else fail();
});
$('#share-url').addEventListener('focus', function(){ this.select(); });

/* reset */
$('#reset').addEventListener('click', function(){
  if(!window.confirm(t('reset.confirm'))) return;
  try{ localStorage.removeItem(KEY); localStorage.removeItem(KEY_V1); }catch(e){}
  location.href = location.pathname;
});

/* langue */
function applyI18n(){
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(function(el){ el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-aria]').forEach(function(el){ el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  buildThemeDiy();
  buildExtra();
  $$('#lang button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.lang===lang)); });
  buildSeg($('#formats'), Object.keys(FORMATS), function(k){ return t('fmt.'+k); }, function(){return state.format;}, function(k){ state.format=k; save(); updateDim(); schedule(); track('format', {format:k}); });
  buildSeg($('#qrmode'), QRMODES, function(k){ return t('qr.'+k); }, function(){return state.qrMode;}, function(k){ state.qrMode=k; save(); updateQrNote(); schedule(); track('qr_mode', {mode:k}); });
  buildSeg($('#fonts'), Object.keys(FONTS), function(k){ return FONTS[k].label; }, function(){return state.font;}, function(k){
    state.font=k; save(); schedule(); ensureFont(k, schedule); syncSwatches(); track('font', {font:k});
  });
  Array.prototype.forEach.call($('#fonts').children, function(b){ var f=FONTS[b.dataset.k]; b.style.fontFamily='"'+f.title+'",'+(f.gt==='serif'?'serif':'sans-serif'); });
  buildSeg($('#sizes'), SIZES.map(String), function(k){ return 'A'; }, function(){return String(state.textScale);}, function(k){
    state.textScale=parseFloat(k); save(); schedule(); track('text_size', {size:k});
  });
  Array.prototype.forEach.call($('#sizes').children, function(b,i){ b.style.fontSize=(0.7+i*0.12)+'rem'; b.setAttribute('aria-label', t('size.'+i)); b.title=t('size.'+i); });
  buildSeg($('#themes'), THEMES.map(function(x){ return x.id; }), function(k){ return t('theme.'+k); }, function(){ return activeTheme(); }, function(k){
    var th=THEMES.filter(function(x){ return x.id===k; })[0]; if(!th) return;
    state.bgColor=th.bg; state.font=th.font; save(); syncSwatches(); syncSeg($('#fonts'), state.font); schedule(); ensureFont(th.font, schedule); track('theme', {theme:k});
  });
  Array.prototype.forEach.call($('#themes').children, function(b){ var th=THEMES.filter(function(x){ return x.id===b.dataset.k; })[0]; var dot=document.createElement('i'); dot.className='dot'; dot.style.background=th.bg; b.insertBefore(dot, b.firstChild); });
  buildSeg($('#verso-mode'), VERSO_MODES, function(k){ return t('verso.'+k); }, function(){ return state.verso.mode; }, function(k){
    state.verso.mode=k; save(); syncVerso(); if(k==='none' && state.face==='verso'){ state.face='recto'; syncSeg($('#face'),'recto'); } schedule(); track('verso', {mode:k});
  });
  buildSeg($('#face'), ['recto','verso'], function(k){ return t('face.'+k); }, function(){ return state.face; }, function(k){ state.face=k; updateDim(); syncVerso(); schedule(); });
  syncVerso();
  updateDim(); updateQrNote(); syncSwatches(); syncQuotaNote(); syncPaperSelect(); syncPaybar(); syncGate();
  $('#status').textContent=''; $('#share-status').textContent='';
}
$$('#lang button').forEach(function(b){
  b.addEventListener('click', function(){ lang=b.dataset.lang; save(); applyI18n(); schedule(); track('lang', {lang:lang}); });
});

/* ---------- paiement : téléchargements débloqués 24 h ----------
   Actif seulement si /api/pricing répond enabled:true (variables Stripe présentes côté serveur).
   Sans backend (fork, test local) : tout reste gratuit. Aucune donnée de carte n'est envoyée. */
var paywall={enabled:false, tier:'standard', amount:0, nextAmount:0, launchEnd:null};
var PASS_KEY='carte-de-poche/pass', passTimer=null;
function readPass(){ try{ var p=JSON.parse(localStorage.getItem(PASS_KEY)||'null'); if(p && typeof p.token==='string' && p.exp>Date.now()) return p; }catch(e){} return null; }
function writePass(p){ try{ localStorage.setItem(PASS_KEY, JSON.stringify(p)); }catch(e){} armPassTimer(); }
function clearPass(){ try{ localStorage.removeItem(PASS_KEY); }catch(e){} }
function armPassTimer(){
  if(passTimer) clearTimeout(passTimer);
  var p=readPass(); if(!p) return;
  passTimer=setTimeout(function(){ clearPass(); syncPaybar(); schedule(); }, Math.min(p.exp-Date.now()+500, 2147483000));
}
function paywallLocked(){ return paywall.enabled && !readPass(); }
function fmtMoney(n){ try{ return new Intl.NumberFormat(lang==='fr'?'fr-FR':'en-GB',{style:'currency',currency:'EUR',minimumFractionDigits:(n%1?2:0),maximumFractionDigits:2}).format(n); }catch(e){ return n+' €'; } }
function fmtDate(iso){ try{ return new Date(iso).toLocaleDateString(lang==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'long',year:'numeric'}); }catch(e){ return iso; } }
function fmtUntil(ms){ var d=new Date(ms), n=new Date(); return d.toDateString()===n.toDateString() ? fmtTime(ms) : fill(t('pay.tomorrow'),{time:fmtTime(ms)}); }
function fmtTime(ms){ try{ return new Date(ms).toLocaleTimeString(lang==='fr'?'fr-FR':'en-GB',{hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
function isLaunch(){ return paywall.tier==='launch' && !!paywall.launchEnd && paywall.nextAmount>paywall.amount; }
function priceHtml(){
  var now=fmtMoney(paywall.amount);
  if(!isLaunch()) return now;
  return '<s><span class="sr">'+t('pay.instead')+'</span>'+fmtMoney(paywall.nextAmount)+'</s> '+now;
}
function fill(s,v){ return String(s).replace(/\{(\w+)\}/g,function(m,k){ return (k in v)?v[k]:m; }); }

function syncPaybar(){
  var bar=$('#paybar'); if(!bar) return;
  if(!paywall.enabled){ bar.hidden=true; return; }
  bar.hidden=false;
  var p=readPass(), txt=$('#paybar-text'), btn=$('#paybar-btn');
  if(p){ txt.textContent='\u2713 '+fill(t('pay.bar.unlocked'),{time:fmtUntil(p.exp)}); btn.hidden=true; bar.classList.add('ok'); }
  else {
    var s='<span class="pay-lead"><strong>'+t('pay.bar.ready')+'</strong> '+fill(t('pay.bar.locked'),{price:priceHtml()})+'</span>';
    if(isLaunch()) s+='<span class="pay-launch">'+fill(t('pay.bar.launch'),{date:fmtDate(paywall.launchEnd), next:fmtMoney(paywall.nextAmount)})+'</span>';
    s+='<span class="pay-help">'+t('pay.bar.24h')+'</span>';
    txt.innerHTML=s; btn.textContent=fill(t('pay.unlock'),{price:fmtMoney(paywall.amount)}); btn.hidden=false; bar.classList.remove('ok');
  }
}
function loadPricing(){
  return fetch('/api/pricing',{headers:{Accept:'application/json'}}).then(function(r){ return r.ok?r.json():{enabled:false}; })
    .catch(function(){ return {enabled:false}; })
    .then(function(d){
      paywall={enabled:!!d.enabled, tier:d.tier||'standard', amount:+d.amount||0, nextAmount:+d.nextAmount||0, launchEnd:d.launchEnd||null};
      syncPaybar(); syncGate(); schedule();
      return paywall;
    });
}

/* accès : le jeton est revérifié côté serveur à chaque téléchargement */
function ensureAccess(){
  if(!paywall.enabled) return Promise.resolve(true);
  var p=readPass(); if(!p) return Promise.resolve(false);
  return fetch('/api/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:p.token})})
    .then(function(r){ if(r.status===401){ clearPass(); syncPaybar(); schedule(); return false; } return true; })
    .catch(function(){ return true; }); /* hors ligne : on fait confiance à l'expiration locale */
}
function guardButton(btn){
  if(!btn) return;
  btn.addEventListener('click', function(e){
    if(!paywall.enabled) return;
    if(btn.dataset.pass==='1'){ delete btn.dataset.pass; track('paid_download',{tier:(readPass()&&paywall.tier)||'standard'}); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    ensureAccess().then(function(ok){ if(ok){ btn.dataset.pass='1'; btn.click(); } else openGate(); });
  }, true);
}
['#dl','#share','#pdf','#pdfshare'].forEach(function(s){ guardButton($(s)); });

/* fenêtre de paiement */
var gateFrom=null;
function syncGate(){
  var g=$('#gate'); if(!g) return;
  var price=fmtMoney(paywall.amount);
  $('#gate-title').textContent=t('pay.title');
  $('#gate-body').innerHTML=fill(t('pay.body'),{price:priceHtml()});
  var l=$('#gate-launch'); l.hidden = !isLaunch();
  if(!l.hidden) l.textContent=fill(t('pay.launch'),{date:fmtDate(paywall.launchEnd), next:fmtMoney(paywall.nextAmount)});
  $('#gate-consent-text').innerHTML=t('pay.consent');
  $('#gate-go').textContent=fill(t('pay.go'),{price:price});
  $('#gate-later').textContent=t('pay.later');
  $('#gate-secure').textContent=t('pay.secure');
}
function setGateMsg(k){ var m=$('#gate-msg'); m.textContent=k?t(k):''; m.hidden=!k; }
function openGate(){
  gateFrom=document.activeElement;
  loadPricing().then(function(){
    if(!paywall.enabled) return;
    $('#gate-consent').checked=false; $('#gate-go').disabled=true; setGateMsg(null);
    $('#gate').hidden=false; $('#gate-consent').focus();
    track('paywall_view',{tier:paywall.tier});
  });
}
function closeGate(){ $('#gate').hidden=true; if(gateFrom && gateFrom.focus) try{ gateFrom.focus(); }catch(e){} }
(function(){
  var g=$('#gate'); if(!g) return;
  $('#gate-consent').addEventListener('change', function(){ $('#gate-go').disabled=!this.checked; });
  $('#gate-later').addEventListener('click', closeGate);
  g.addEventListener('click', function(e){ if(e.target===g) closeGate(); });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && !g.hidden) closeGate(); });
  $('#paybar-btn').addEventListener('click', openGate);
  $('#gate-go').addEventListener('click', function(){
    var btn=this; btn.disabled=true; setGateMsg(null);
    fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:lang, consent:true, tier:paywall.tier})})
      .then(function(r){ return r.json().then(function(j){ return {status:r.status, body:j}; }); })
      .then(function(r){
        if(r.status===200 && r.body.url){ track('checkout_start',{tier:paywall.tier}); location.href=r.body.url; return; }
        if(r.status===409){ return loadPricing().then(function(){ setGateMsg('pay.changed'); $('#gate-go').disabled=!$('#gate-consent').checked; }); }
        setGateMsg('pay.err'); btn.disabled=false;
      })
      .catch(function(){ setGateMsg('pay.err'); btn.disabled=false; });
  });
})();

/* retour de Stripe : ?paid=cs_... ou ?canceled=1 */
function handlePaymentReturn(){
  var sp; try{ sp=new URLSearchParams(location.search); }catch(e){ return; }
  var paid=sp.get('paid'), canceled=sp.get('canceled');
  if(!paid && !canceled) return;
  try{ history.replaceState(null,'',location.pathname); }catch(e){}
  var st=$('#status');
  if(canceled){ st.textContent=t('pay.canceled'); return; }
  fetch('/api/unlock?session_id='+encodeURIComponent(paid),{headers:{Accept:'application/json'}})
    .then(function(r){ return r.json().then(function(j){ return {ok:r.ok, body:j}; }); })
    .then(function(r){
      if(!r.ok || !r.body.token) throw new Error('unlock');
      writePass({token:r.body.token, exp:r.body.exp});
      st.textContent=fill(t('pay.ok'),{time:fmtUntil(r.body.exp)});
      track('checkout_success',{tier:r.body.tier||'standard'});
      syncPaybar(); schedule();
    })
    .catch(function(){ st.textContent=t('pay.unlockerr'); });
}

/* ---------- démarrage ---------- */
load();
var fromUrl = applyParams();
if(fromUrl){
  save();
  track('prefill_open', {lang:lang});
  try{ history.replaceState(null, '', location.pathname); }catch(e){}
}
syncFields();
applyI18n();
restoreImages();
render(); syncShareUrl();
armPassTimer();
handlePaymentReturn();
loadPricing();
if(state.font!=='editorial') ensureFont(state.font, schedule);
(function(){
  var sec=$('#sec-typo'); if(!sec) return;
  var loaded=false;
  function loadAll(){ if(loaded) return; loaded=true; Object.keys(FONTS).forEach(function(k){ if(k!==state.font) ensureFont(k); }); }
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){ if(es.some(function(e){ return e.isIntersecting; })){ loadAll(); io.disconnect(); } }, {rootMargin:'200px'});
    io.observe(sec);
  } else loadAll();
})();

if(document.fonts && document.fonts.load){
  Promise.all([
    document.fonts.load('600 100px Fraunces'),
    document.fonts.load('italic 400 100px Fraunces'),
    document.fonts.load('400 100px Archivo'),
    document.fonts.load('500 100px "IBM Plex Mono"')
  ]).then(function(){ render(); }).catch(function(){});
}
})();
