ALTER TABLE offers ADD COLUMN previousPrice INTEGER
  CHECK (previousPrice IS NULL OR (typeof(previousPrice) = 'integer' AND previousPrice > price));
