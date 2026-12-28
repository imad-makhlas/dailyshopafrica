CREATE TABLE campaigns_multiple (
  id TEXT PRIMARY KEY NOT NULL,
  offerId TEXT NOT NULL,
  marketCode TEXT NOT NULL,
  slug TEXT NOT NULL,
  config TEXT NOT NULL CHECK (json_type(config) = 'object'),
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  FOREIGN KEY (offerId, marketCode) REFERENCES offers(id, marketCode),
  UNIQUE (marketCode, slug)
);

INSERT INTO campaigns_multiple (id, offerId, marketCode, slug, config, published)
SELECT id, offerId, marketCode, slug, config, published FROM campaigns;

DROP TABLE campaigns;
ALTER TABLE campaigns_multiple RENAME TO campaigns;

CREATE INDEX campaigns_offer ON campaigns (offerId);
