# DailyShop Africa

Boutique en français pour la Côte d’Ivoire, construite avec Next.js App Router et TypeScript. Le domaine prévu est `dailyshopafrica.store`.

## Architecture

- **Next.js** sert la boutique, le tunnel de commande et le back-office `/admin`.
- **Cloudflare D1** stocke les catégories, produits, pays, offres, campagnes et simulations de commande. Le Worker accède à la base par la liaison `DB`.
- **Cloudflare Workers** est la cible de déploiement de l’application. En local, Next.js s’exécute avec Node.js.
- **Cloudflare R2** stocke les photos importées depuis le back-office. D1 garde leurs chemins et l’ordre d’affichage. Les images de démonstration se trouvent dans `public/images`.

## Démarrer en local

Utiliser Node.js 22.19 ou une version plus récente.

```sh
npm ci
npm run dev
```

Ouvrir [la boutique](http://localhost:3000/ci). Next.js en développement affiche les huit produits de démonstration.

## Tester D1 et R2 en local

Copier `.env.example` vers `.env`, renseigner `ADMIN_USERNAME` et `ADMIN_PASSWORD` et choisir un mot de passe d’au moins 24 caractères. Les commandes ci-dessous utilisent la base et le stockage émulés par Wrangler.

```sh
npm run db:init:local
npm run db:seed:local
npm run build:cloudflare
npm run preview:cloudflare
```

Ouvrir [la boutique locale](http://localhost:8787/ci) ou [l’administration locale](http://localhost:8787/admin). Le seed local ajoute des produits de démonstration. Sous Windows, OpenNext recommande WSL.

Dans l’admin, créer une catégorie, un produit et une offre pour un pays actif. Une offre disponible associée à un produit publié et à un partenaire actif s’affiche dans le catalogue de ce pays.

## Mettre en service la base de production

1. Dans Cloudflare, créer la base D1 `dailyshopafrica`. Déclarer la liaison `DB` dans la section principale de `wrangler.jsonc` avec son identifiant.
2. Appliquer les migrations depuis une session Wrangler authentifiée avec `npx wrangler d1 migrations apply dailyshopafrica --remote`.
3. Importer le catalogue existant avec la procédure ci-dessous ou créer les fiches dans l’admin après le déploiement. Pour afficher `/ci`, la base doit contenir un pays actif de code `ci`.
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

Après `npm run build:cloudflare`, exécuter `npm run test:d1` pour tester la recherche, l’admin et la simulation de commande avec un état D1 local dédié.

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
