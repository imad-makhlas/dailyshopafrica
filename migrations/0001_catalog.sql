CREATE TABLE markets (
  code TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  locale TEXT NOT NULL,
  currency TEXT NOT NULL,
  delivery TEXT NOT NULL,
  active INTEGER NOT NULL CHECK (active IN (0, 1))
);

CREATE TABLE categories (
  slug TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  image TEXT NOT NULL,
  searchName TEXT NOT NULL
);

CREATE TABLE providers (
  key TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
);

CREATE TABLE products (
  slug TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  categorySlug TEXT NOT NULL REFERENCES categories(slug),
  features TEXT NOT NULL CHECK (json_type(features) = 'array'),
  media TEXT NOT NULL CHECK (json_type(media) = 'array'),
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  searchText TEXT NOT NULL
);

CREATE TABLE offers (
  id TEXT PRIMARY KEY NOT NULL,
  marketCode TEXT NOT NULL REFERENCES markets(code),
  productSlug TEXT NOT NULL REFERENCES products(slug),
  providerKey TEXT NOT NULL REFERENCES providers(key),
  externalId TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  active INTEGER NOT NULL CHECK (active IN (0, 1)),
  popular INTEGER NOT NULL CHECK (popular IN (0, 1)),
  isNew INTEGER NOT NULL CHECK (isNew IN (0, 1)),
  position INTEGER NOT NULL DEFAULT 0,
  UNIQUE (marketCode, productSlug),
  UNIQUE (id, marketCode)
);

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY NOT NULL,
  offerId TEXT NOT NULL UNIQUE,
  marketCode TEXT NOT NULL,
  slug TEXT NOT NULL,
  config TEXT NOT NULL CHECK (json_type(config) = 'object'),
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  FOREIGN KEY (offerId, marketCode) REFERENCES offers(id, marketCode),
  UNIQUE (marketCode, slug)
);

CREATE TABLE orders (
  reference TEXT PRIMARY KEY NOT NULL,
  offerId TEXT NOT NULL REFERENCES offers(id),
  status TEXT NOT NULL,
  unitPrice INTEGER NOT NULL CHECK (unitPrice > 0),
  currency TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  attribution TEXT CHECK (json_type(attribution) = 'object'),
  createdAt TEXT NOT NULL
);

CREATE INDEX products_category ON products (categorySlug);
CREATE INDEX offers_featured ON offers (marketCode, active, popular DESC, position, productSlug);
CREATE INDEX offers_arrivals ON offers (marketCode, active, isNew DESC, position, productSlug);
CREATE INDEX offers_price ON offers (marketCode, active, price, position, productSlug);
CREATE INDEX orders_recent ON orders (createdAt DESC);
