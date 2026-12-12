CREATE TABLE IF NOT EXISTS modelli_esse3 (
  classe TEXT PRIMARY KEY CHECK (classe IN ('a-k', 'l-z')),
  base64 TEXT NOT NULL
);
