# DailyShop Africa

French-language demonstration storefront for Côte d’Ivoire, built with Next.js App Router, strict TypeScript, Tailwind CSS, Zod, Prisma and MongoDB. The intended domain is `dailyshopafrica.store`.

## Run the storefront

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open [the Côte d’Ivoire storefront](http://localhost:3000/ci). With no environment file, the app uses an in-memory catalog of eight sample products. Both checkout and the two sample campaign pages simulate orders.

## Run with MongoDB

The Compose stack runs a local single-member replica set for development. MongoDB Atlas or another authenticated replica set can be used by supplying its connection URI in `DATABASE_URL`. Prisma uses the replica set for transactions on nested writes. [Prisma MongoDB connector](https://www.prisma.io/docs/orm/v6/overview/databases/mongodb)

1. Copy `.env.example` to `.env` and set `CATALOG_SOURCE=mongodb`.
2. For a local database run `docker compose up -d --wait`. With Atlas, replace the example URI with the Atlas connection string including a database name.
3. Run `npm run db:push` to apply the MongoDB schema and indexes, then `npm run db:seed` to add the demo catalog. Re-running the seed preserves existing catalog edits.
4. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env`. The password must be at least 24 characters. Restart the app, then open [the back office](http://localhost:3000/admin).

The back office uses HTTP Basic credentials and must be served over HTTPS outside loopback. It supports editing products, categories, markets, providers, pricing, availability, campaigns and viewing the latest 50 mock orders. Product media paths refer to files in `public/images`. The local Compose database is intended for development.

To run the storefront and database together with Docker:

```sh
docker compose --profile app up -d --build --wait
```

The `mongo-init` service prepares and seeds the local database before the app starts. Use `DAILYSHOP_PORT` in `.env` to change the published storefront port.

## Deploy to Cloudflare

The `dailyshopafrica` Worker forwards requests to the app's Linux Node.js container. This keeps the native Prisma MongoDB engine inside the Docker image. Cloudflare Containers requires a Workers Paid plan.

In Workers & Pages, open `dailyshopafrica` and configure these options under **Settings → Build**.

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Build command | Leave empty. The Dockerfile runs `npm run build`. |
| Deploy command | `npm run deploy:cloudflare` |

The existing `npx wrangler deploy` command also works once the repository contains `wrangler.jsonc`. Workers Builds can build the Dockerfile and publish the image. For a local deploy or preview, use Node.js 22.19 or newer and a running Docker engine. [Cloudflare deployment guide](https://developers.cloudflare.com/containers/guides/deploy/)

The Worker serves the demo catalog until a `DATABASE_URL` runtime secret is configured. For MongoDB, provision a reachable replica set, apply the schema and add the catalog before enabling it. Add the connection URI under **Settings → Variables and Secrets**. Set the optional `ADMIN_USERNAME` and `ADMIN_PASSWORD` there to enable the back office. Set `CATALOG_SOURCE=demo` when you want to preview with sample data while the database secret is present. The container reads updated secrets at its next start.

Use `npm run deploy:cloudflare -- --dry-run` to check the Worker bundle and build the image without publishing. Use `npm run preview:cloudflare` to run both locally. On Windows, run the Cloudflare preview from WSL. Put local test values in the ignored `.dev.vars` file.

## Checks

```sh
npm run lint
npm run typecheck
npm run typecheck:cloudflare
npm run build
npx playwright install chromium
npm test
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an existing Chromium binary. Playwright runs the storefront in demo mode on port 3100.

For the MongoDB integration test, apply the schema and seed a separate database whose name ends in `_test`. Set `MONGO_TEST_URL` to its URI, set test-only `ADMIN_USERNAME` and `ADMIN_PASSWORD`, then run `npm run test:mongo`. The test starts the production build on port 3101.

## Structure and implementation plan

- `src/app` handles storefront and administration routes. `src/components` contains shared UI for catalog, campaign and checkout.
- `src/domain` holds catalog, market, order and attribution validation. `src/data` provides the demo and MongoDB catalog. Core products hold the shared presentation and media. Offers hold country, price, availability and affiliate identifiers. Currency, locale and delivery conditions belong to the market. Storefront copy is initially French.
- `src/integrations` dispatches by the provider recorded on the selected offer. Every provider currently uses a mock adapter. Mock orders store offer, quantity, price, currency and optional consented UTM fields. Form names, phone numbers and cities are validated and discarded.
- The two campaign routes use different layouts and configurable typography and colors. Add product-specific media and campaign layouts as real offers are selected.
- Before public launch, replace demo content and legal placeholders with approved business information. Review the shareable consent and tracking requirements before introducing Meta or TikTok pixels. Add live order routing and postbacks only after obtaining verified provider specifications, credentials, attribution and delivery details. Storefront indexing is disabled in the demo.

## Demo photography

The bundled [WebP assets](public/images) were generated with the built-in ImageGen tool. The contact sheets were separated into individual category and product files for the storefront.

- **Hero**. Photorealistic-natural, wide landscape editorial photograph used as the entire right half of a premium French-language Côte d’Ivoire ecommerce homepage hero. Art direction: elegant still life in warm Abidjan daylight, a large tactile matte sand-colored ceramic vase with airy eucalyptus branches at the right, a small wide speckled ceramic bowl and a folded stack of off-white linen on a low pale limestone plinth, soft beige plaster wall, natural window light and gentle architectural shadows, nuanced warm neutral sand tones and olive leaves. Understated modern home-goods campaign, actual photo, authentic textures, clean composition, all key objects within center 75%, 4:3-ish landscape crop, no graphic design, no words, no logos, no people.
- **Categories**. Product-mockup, a single edge-to-edge product photography CONTACT SHEET for a premium minimalist ecommerce website. Same-size 2 columns by 2 rows, EXACTLY half-width and half-height per photo, without dividers, gutters, frames or text. Each image independent, subject centered within own quadrant with margins so it can be cropped as a standalone category tile. Top left: warm walnut wooden stool with a small cream ceramic vase and leafy branch in a light tan home interior. Top right: charcoal gray over-ear wireless headphones resting upright on a light cool gray studio table. Bottom left: two amber glass skincare bottles with neutral labels and cream towel on pale dusty rose limestone studio table. Bottom right: folded oatmeal canvas tote bag and black sunglasses on a warm olive sand background. Editorial still life photography, side light and realistic textures, refined muted tones, no words or branding, square overall.
- **Popular products**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 same-size independent images, no gutters or dividers. Each distinct product centered with generous margins inside its quadrant so it can be cropped as a standalone square. Top-left one charcoal dark graphite over-ear wireless headphone set on soft light grey background, angled 3/4. Top-right one matte ivory insulated water bottle with loop cap on warm greige background. Bottom-left one sculptural petite mushroom table lamp with covered cream fabric shade and rounded beige ceramic base on sand backdrop. Bottom-right one warm off-white cotton canvas tote bag with carry handles, standing upright on palest gray sage background. Polished realistic ecommerce studio photography, natural soft shadows, clean surfaces, no words or branding.
- **New arrivals**. Product-mockup, single square edge-to-edge photography CONTACT SHEET for a premium modern ecommerce shop. EXACT 2 columns by 2 rows, 4 equal independent images, no gutters or dividers. Every product centered with generous margins within own quadrant. Top-left one olive green unbranded portable cylindrical bluetooth speaker on pale celery background. Top-right two oatmeal linen cushion covers stacked, with one square filled cushion on pale beige. Bottom-left one amber glass refillable soap pump on soft stone beige background. Bottom-right one black and silver rectangular digital watch with black strap on warm gray. Authentic refined studio photos and softly directional daylight, no words, no branding, no graphic elements.
