ALTER TABLE offers ADD COLUMN manualFulfillment INTEGER NOT NULL DEFAULT 0
  CHECK (manualFulfillment IN (0, 1));

CREATE TABLE orderDeliveryDetails (
  reference TEXT PRIMARY KEY REFERENCES orders(reference) ON DELETE CASCADE,
  fullName TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  productName TEXT NOT NULL,
  externalOfferId TEXT NOT NULL
);
