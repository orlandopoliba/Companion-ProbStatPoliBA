CREATE TABLE sessioni (
  impronta TEXT PRIMARY KEY NOT NULL,
  utente TEXT NOT NULL,
  token TEXT NOT NULL,
  scade INTEGER NOT NULL
);

CREATE INDEX sessioni_scadenza ON sessioni(scade);
