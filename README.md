# DailyShop Africa

Boutique en français pour la Côte d’Ivoire, construite avec Next.js App Router et TypeScript. Le domaine prévu est `dailyshopafrica.store`.

## Architecture

- **Next.js** sert la boutique, le tunnel de commande et le back-office `/admin`.
- **Cloudflare D1** stocke les catégories, produits, pays, offres, campagnes et commandes. Le Worker accède à la base par la liaison `DB`.
- **Cloudflare Workers** est la cible de déploiement de l’application. En local, Next.js s’exécute avec Node.js.
- **Cloudflare R2** stocke les photos importées depuis le back-office. D1 garde leurs chemins et l’ordre d’affichage. Les images de démonstration se trouvent dans `public/images`.

## Démarrer en local

Utiliser Node.js 22.19 ou une version plus récente.

```sh
npm ci
npm run dev
```

Ouvrir [la boutique](http://localhost:3000/). En développement sans D1, Next.js affiche les produits d’exemple et permet d’essayer le formulaire sans enregistrer ni transmettre de commande.

## Tester D1 et R2 en local

Copier `.env.example` vers `.env`, renseigner `ADMIN_USERNAME` et `ADMIN_PASSWORD` et choisir un mot de passe d’au moins 24 caractères. Les commandes ci-dessous utilisent la base et le stockage émulés par Wrangler.

```sh
npm run db:init:local
npm run db:seed:local
npm run build:cloudflare
npm run preview:cloudflare
```

Ouvrir [la boutique locale](http://localhost:8787/) ou [l’administration locale](http://localhost:8787/admin). Le seed local ajoute des produits de démonstration. Sous Windows, OpenNext recommande WSL.

Pour tester le formulaire avec le catalogue D1 local, lancer `npm run preview:cloudflare -- --var LOCAL_CHECKOUT_PREVIEW:1`. Sur une adresse de boucle locale, ce mode ouvre le formulaire et affiche une confirmation d’aperçu sans enregistrer de commande ni l’envoyer à un partenaire.

Dans l’admin, créer une catégorie, un produit et une offre pour un pays actif. Une offre disponible associée à un produit publié et à un partenaire actif s’affiche dans le catalogue de ce pays.

## Fiches produit et pages de campagne

1. Dans **Produits**, renseigner le nom, la description et les caractéristiques, puis importer une photo. Le bouton **Choisir comme principale** fixe le visuel utilisé pour la palette. Les pixels au bord de la photo servent à estimer le fond et la couleur retenue est enregistrée avec le média au moment de la sauvegarde.
2. Publier le produit et activer son offre dans le pays voulu. La fiche standard se trouve sous `/{pays}/products/{slug-produit}`. Dans **Offres & tarifs**, renseigner le prix actuel et, pour afficher un prix barré, un ancien prix supérieur dans la même unité. Le formulaire est disponible dès qu’un mode de transmission de l’offre est actif. Le total est calculé à partir du prix actuel et de la quantité sélectionnée.
3. Pour une publicité, créer une page dans **Pages de campagne** avec l’offre, un slug distinct, un titre et un texte adaptés à la création publicitaire. La campagne publiée se trouve sous `/{pays}/landing/{slug-campagne}`. Laisser les photos vides pour utiliser la galerie du produit. Ajouter un lien HTTPS direct vers une vidéo MP4 ou WebM pour une démonstration vidéo.

Tant qu’une campagne est publiée pour l’offre d’un produit, l’adresse du produit redirige vers sa page de campagne en conservant les paramètres de la publicité. Dépublier la dernière campagne de cette offre rétablit sa fiche standard sur fond blanc. Si plusieurs campagnes sont publiées, le catalogue utilise celle dont le slug correspond au produit, ou le premier slug par ordre alphabétique. Chaque publicité peut utiliser directement l’adresse de sa propre campagne.

Les deux pages partagent la présentation du produit, les points forts renseignés, le récapitulatif, le formulaire de commande et les suggestions du catalogue.

Les campagnes partent des couleurs de la photo principale, avec une palette de secours par catégorie. Le champ **Teinte par défaut des campagnes** du produit permet de fixer une teinte hexadécimale. Dans **Couleurs de la campagne**, renseigner les valeurs propres à chaque publicité. Le contraste du texte est ajusté lorsque nécessaire. Les mises en page, les photos, les avantages, le texte du bouton, l’ordre des sections sur mobile et l’animation se règlent par campagne.

La migration `0002_multiple_campaigns.sql` conserve les campagnes existantes et permet plusieurs slugs pour une même offre. Appliquer les migrations D1 avant de créer une deuxième campagne sur une offre. Les paramètres UTM sont associés à la commande avec le consentement du client.

## Commandes affiliées CODinAfrica

Les commandes affiliées sont transmises via le dashboard de CODinAfrica. Appliquer les migrations D1 `0003_external_order_reference.sql` et `0004_codinafrica_manual_orders.sql` avant de déployer cette version. La prise de commandes s’active offre par offre.

1. Une fois l’offre acceptée chez CODinAfrica, ouvrir **Offres & tarifs** dans DailyShop et cocher **Accepter les commandes à saisir manuellement dans CODinAfrica**.
2. Dans **Commandes**, ouvrir une demande **À transmettre** et recopier les champs dans **New Order**. Pour traiter un lot, choisir le pays de l’entrepôt et télécharger le CSV des demandes en attente. Dans **Import Orders → Flexible import**, choisir le même pays, charger le CSV directement et vérifier la correspondance des colonnes et l’offre à l’étape de prévisualisation.
3. Après confirmation de la saisie chez CODinAfrica, ouvrir la demande dans DailyShop et cliquer sur **Marquer comme saisie**. La référence partenaire est facultative. Le téléchargement du CSV laisse les commandes en attente. Comparer les références DailyShop avant de réimporter un fichier.

## Commandes via AdCombo

Appliquer les migrations D1 jusqu’à `0005_adcombo_api.sql` avant le déploiement. L’envoi est désactivé par défaut.

1. Vérifier dans AdCombo que l’offre est autorisée via l’API. Relever son identifiant numérique, son pays, sa devise et son prix. Pour une offre e-commerce, relever aussi le `variant_id` exact.
2. Dans **Partenaires**, activer AdCombo. Dans **Offres & tarifs**, choisir AdCombo, renseigner l’identifiant externe et, si nécessaire, l’identifiant de variante. Saisir le prix en unité minimale dans DailyShop.
3. Ajouter `ADCOMBO_API_KEY` comme **Secret** du Worker Cloudflare. Laisser `ADCOMBO_LIVE_ENABLED` à `0` pendant la préparation. Compléter les conditions visibles sur la page de commande et confirmer le parcours de test autorisé avec AdCombo.
4. Une fois le parcours validé, cocher **Autoriser l’envoi par l’API AdCombo pour cette offre** et définir `ADCOMBO_LIVE_ENABLED` à `1` sur le Worker. Le formulaire demande une IP publique fournie par Cloudflare.

Dans **Commandes**, **Actualiser les statuts AdCombo** récupère les statuts et montants déclarés par le partenaire. Si une transmission est à vérifier, rechercher sa référence DailyShop (`ext_in_id`) chez AdCombo avant toute nouvelle saisie. Les réponses ambiguës ne sont pas renvoyées automatiquement.

Le formulaire précise quand des coordonnées de livraison sont demandées. Elles sont accessibles dans l’admin et retirées de la file de traitement quand la demande est marquée comme saisie ou annulée. Conserver les CSV uniquement le temps de leur import. Vérifier l’accès à l’import flexible pour le compte affilié et compléter les informations légales et les conditions de livraison avant l’ouverture aux visiteurs.

## Référencement

Le domaine canonique est `https://dailyshopafrica.store`. Après le déploiement, vérifier ce domaine dans Google Search Console et y soumettre `https://dailyshopafrica.store/sitemap.xml`. Le sitemap liste les pages des offres disponibles dans D1, leur catalogue et leurs catégories, avec la campagne principale quand elle remplace la fiche produit.

Les résultats de recherche interne, les variantes de tri, les campagnes secondaires, les pages de commande et les textes provisoires sont exclus de l’indexation. Les fiches ouvertes à la commande publient un balisage produit JSON-LD avec le prix et la devise de l’offre.

## Mettre en service la base de production

1. Dans Cloudflare, créer la base D1 `dailyshopafrica`. Déclarer la liaison `DB` dans la section principale de `wrangler.jsonc` avec son identifiant.
2. Appliquer les migrations depuis une session Wrangler authentifiée avec `npx wrangler d1 migrations apply dailyshopafrica --remote`.
3. Importer le catalogue existant avec la procédure ci-dessous ou créer les fiches dans l’admin après le déploiement. Pour afficher `/ci/products`, la base doit contenir un pays actif de code `ci`.
4. Déployer le Worker. Conserver les secrets Cloudflare `ADMIN_USERNAME` et `ADMIN_PASSWORD` dans les paramètres de production. Le Worker utilise la liaison `PRODUCT_IMAGES` pour servir les photos depuis le bucket `dailyshopafrica-product-images`.

### Importer les données existantes d’Atlas

Dans le fichier local ignoré `.env`, renseigner `ATLAS_MIGRATION_URL` avec l’URI Atlas et le nom de la base source. `DATABASE_URL` sert de valeur de secours pour une configuration existante. Suspendre les modifications du catalogue source le temps de l’export et de l’import.

```sh
npm run db:export:atlas
npx wrangler d1 execute dailyshopafrica --remote --file .wrangler/d1-atlas.sql
```

L’export lit la base source et préserve les identifiants et les références de médias. L’import conserve les lignes D1 ayant déjà le même identifiant. Utiliser une base D1 de production vide pour la migration initiale. Le bucket de production sert les photos déjà présentes. Pour chaque photo importée uniquement dans la prévisualisation, copier l’objet `products/<nom-du-fichier>` du bucket local vers le même chemin du bucket distant avant la publication.

## Vérifications

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Après `npm run build:cloudflare`, exécuter `npm run test:d1` pour tester la recherche, l’admin et le parcours de commande dans une base D1 locale dédiée.

## Structure

- `src/app` contient les routes, `src/components` les composants et `src/admin` les opérations du back-office.
- `src/domain` contient les modèles métier et la validation. `src/data` regroupe les accès au catalogue et aux commandes.
- `src/integrations` détermine si une offre accepte des commandes et contient l’adaptateur API AdCombo. Les demandes CODinAfrica sont stockées dans la file de saisie manuelle.

Avant la publication, compléter les mentions légales et vérifier les produits publiés dans D1.

## Demo photography

The bundled [WebP assets](public/images) were generated with the built-in ImageGen tool. The contact sheets were separated into individual category and product files for the storefront.

- **Hero**. Photorealistic-natural, wide landscape editorial photograph used as the entire right half of a premium French-language Côte d’Ivoire ecommerce homepage hero. Art direction: elegant still life in warm Abidjan daylight, a large tactile matte sand-colored ceramic vase with airy eucalyptus branches at the right, a small wide speckled ceramic bowl and a folded stack of off-white linen on a low pale limestone plinth, soft beige plaster wall, natural window light and gentle architectural shadows, nuanced warm neutral sand tones and olive leaves. Understated modern home-goods campaign, actual photo, authentic textures, clean composition, all key objects within center 75%, 4:3-ish landscape crop, no graphic design, no words, no logos, no people.
- **Categories**. Product-mockup, a single edge-to-edge product photography CONTACT SHEET for a premium minimalist ecommerce website. Same-size 2 columns by 2 rows, EXACTLY half-width and half-height per photo, without dividers, gutters, frames or text. Each image independent, subject centered within own quadrant with margins so it can be cropped as a standalone category tile. Top left: warm walnut wooden stool with a small cream ceramic vase and leafy branch in a light tan home interior. Top right: charcoal gray over-ear wireless headphones resting upright on a light cool gray studio table. Bottom left: two amber glass skincare bottles with neutral labels and cream towel on pale dusty rose limestone studio table. Bottom right: folded oatmeal canvas tote bag and black sunglasses on a warm olive sand background. Editorial still life photography, side light and realistic textures, refined muted tones, no words or branding, square overall.
- **Popular products**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 same-size independent images, no gutters or dividers. Each distinct product centered with generous margins inside its quadrant so it can be cropped as a standalone square. Top-left one charcoal dark graphite over-ear wireless headphone set on soft light grey background, angled 3/4. Top-right one matte ivory insulated water bottle with loop cap on warm greige background. Bottom-left one sculptural petite mushroom table lamp with covered cream fabric shade and rounded beige ceramic base on sand backdrop. Bottom-right one warm off-white cotton canvas tote bag with carry handles, standing upright on palest gray sage background. Polished realistic ecommerce studio photography, natural soft shadows, clean surfaces, no words or branding.
- **New arrivals**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 equal independent images, no gutters or dividers. Every product centered with generous margins within own quadrant. Top-left one olive green unbranded portable cylindrical bluetooth speaker on pale celery background. Top-right two oatmeal linen cushion covers stacked, with one square filled cushion on pale beige. Bottom-left one amber glass refillable soap pump on soft stone beige background. Bottom-right one black and silver rectangular digital watch with black strap on warm gray. Authentic refined studio photos and softly directional daylight, no words, no branding, no graphic elements.
