ALTER TABLE offers ADD COLUMN adcomboApi INTEGER NOT NULL DEFAULT 0 CHECK (adcomboApi IN (0, 1));
ALTER TABLE offers ADD COLUMN adcomboVariantId TEXT;

ALTER TABLE orders ADD COLUMN affiliateDetails TEXT CHECK (json_type(affiliateDetails) = 'object');
