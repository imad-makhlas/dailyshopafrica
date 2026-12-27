# DailyShop Africa

Boutique en français pour la Côte d’Ivoire, construite avec Next.js App Router et TypeScript. Le domaine prévu est `dailyshopafrica.store`.

## Architecture

- **Next.js** sert la boutique, le tunnel de commande et le back-office `/admin`.
- **MongoDB Atlas** stocke les produits, catégories, offres par pays, campagnes et commandes. L’application utilise le driver Node.js de MongoDB.
- **Cloudflare Workers** est la cible de déploiement de l’application. En local, Next.js s’exécute avec Node.js.
- **Cloudflare R2** stocke les photos produit importées depuis le back-office. MongoDB garde leurs chemins et l’ordre d’affichage. Les images de démonstration se trouvent dans `public/images`.

## Démarrer en local

Utiliser Node.js 22.19 ou une version plus récente.

```sh
npm ci
npm run dev
```

Ouvrir [la boutique](http://localhost:3000/ci). Sans fichier `.env`, le catalogue affiche huit produits de démonstration.

## Relier MongoDB Atlas

1. Copier `.env.example` vers `.env` à la racine. Renseigner `DATABASE_URL` avec l’URI Atlas et le nom de la base, puis mettre `CATALOG_SOURCE=mongodb`. Garder `.env` hors de Git.
2. Exécuter `npm run db:push` pour créer les index. Pour ajouter le catalogue de démonstration, exécuter `npm run db:seed`. Le seed conserve les fiches déjà présentes.
3. Renseigner `ADMIN_USERNAME` et `ADMIN_PASSWORD` dans `.env`, avec un mot de passe d’au moins 24 caractères. Redémarrer Next.js et ouvrir [le back-office](http://localhost:3000/admin).

Dans le back-office, créer une catégorie puis un produit et son offre pour le pays visé. Une offre active associée à un produit publié permet de l’afficher dans la boutique. Les commandes et les intégrations partenaires sont simulées.

## Préparer le Worker Cloudflare

OpenNext adapte le build Next.js pour le Worker `dailyshopafrica`. Les images WebP de démonstration sont servies comme fichiers statiques par le Worker.

```sh
npm run build:cloudflare
npm run preview:cloudflare
```

Ouvrir [la prévisualisation locale](http://localhost:8787/ci). Wrangler charge les variables locales depuis `.env` ou `.dev.vars`. Utiliser la configuration Atlas locale décrite plus haut pour tester le catalogue MongoDB. Sous Windows, OpenNext recommande WSL.

Pour tester l’import depuis l’admin, utiliser la prévisualisation et une base Atlas de test. Dans **Catégories**, le bouton **Importer une image** sélectionne une photo depuis l’ordinateur. Dans **Produits**, **Ajouter des photos** permet de choisir plusieurs fichiers et de définir la photo principale. Les photos restent dans le bucket R2 émulé par Wrangler.

Le Worker en ligne utilise la liaison `PRODUCT_IMAGES` déclarée dans `wrangler.jsonc`. Elle pointe vers le bucket privé `dailyshopafrica-product-images`, que le Worker utilise pour enregistrer et servir les photos. Avant de publier l’application, transférer les photos déjà importées en local qui sont référencées par le catalogue et vérifier les secrets de production et l’accès réseau d’Atlas depuis Cloudflare.

## Vérifications

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Pour le test d’intégration MongoDB, utiliser une base distincte dont le nom se termine par `_test`. Pointer temporairement `DATABASE_URL` vers cette base pour lancer `npm run db:seed`. Renseigner la même URI dans `MONGO_TEST_URL`, définir des identifiants admin dédiés au test et exécuter `npm run test:mongo` après le build.

## Structure

- `src/app` contient les routes, `src/components` les composants et `src/admin` les opérations du back-office.
- `src/domain` contient les modèles métier et la validation. `src/data` regroupe les accès au catalogue et aux commandes.
- `src/integrations` contient les adaptateurs partenaires simulés. Les commandes de démo enregistrent le produit, la quantité, le prix, la devise et, le cas échéant, les paramètres UTM autorisés. Les noms, numéros de téléphone et villes sont validés puis écartés.

Avant la mise en ligne publique, remplacer les contenus de démo et les mentions légales provisoires. L’indexation est désactivée dans la démo.

## Demo photography

The bundled [WebP assets](public/images) were generated with the built-in ImageGen tool. The contact sheets were separated into individual category and product files for the storefront.

- **Hero**. Photorealistic-natural, wide landscape editorial photograph used as the entire right half of a premium French-language Côte d’Ivoire ecommerce homepage hero. Art direction: elegant still life in warm Abidjan daylight, a large tactile matte sand-colored ceramic vase with airy eucalyptus branches at the right, a small wide speckled ceramic bowl and a folded stack of off-white linen on a low pale limestone plinth, soft beige plaster wall, natural window light and gentle architectural shadows, nuanced warm neutral sand tones and olive leaves. Understated modern home-goods campaign, actual photo, authentic textures, clean composition, all key objects within center 75%, 4:3-ish landscape crop, no graphic design, no words, no logos, no people.
- **Categories**. Product-mockup, a single edge-to-edge product photography CONTACT SHEET for a premium minimalist ecommerce website. Same-size 2 columns by 2 rows, EXACTLY half-width and half-height per photo, without dividers, gutters, frames or text. Each image independent, subject centered within own quadrant with margins so it can be cropped as a standalone category tile. Top left: warm walnut wooden stool with a small cream ceramic vase and leafy branch in a light tan home interior. Top right: charcoal gray over-ear wireless headphones resting upright on a light cool gray studio table. Bottom left: two amber glass skincare bottles with neutral labels and cream towel on pale dusty rose limestone studio table. Bottom right: folded oatmeal canvas tote bag and black sunglasses on a warm olive sand background. Editorial still life photography, side light and realistic textures, refined muted tones, no words or branding, square overall.
- **Popular products**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 same-size independent images, no gutters or dividers. Each distinct product centered with generous margins inside its quadrant so it can be cropped as a standalone square. Top-left one charcoal dark graphite over-ear wireless headphone set on soft light grey background, angled 3/4. Top-right one matte ivory insulated water bottle with loop cap on warm greige background. Bottom-left one sculptural petite mushroom table lamp with covered cream fabric shade and rounded beige ceramic base on sand backdrop. Bottom-right one warm off-white cotton canvas tote bag with carry handles, standing upright on palest gray sage background. Polished realistic ecommerce studio photography, natural soft shadows, clean surfaces, no words or branding.
- **New arrivals**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 equal independent images, no gutters or dividers. Every product centered with generous margins within own quadrant. Top-left one olive green unbranded portable cylindrical bluetooth speaker on pale celery background. Top-right two oatmeal linen cushion covers stacked, with one square filled cushion on pale beige. Bottom-left one amber glass refillable soap pump on soft stone beige background. Bottom-right one black and silver rectangular digital watch with black strap on warm gray. Authentic refined studio photos and softly directional daylight, no words, no branding, no graphic elements.
