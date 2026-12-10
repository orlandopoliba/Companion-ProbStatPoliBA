import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiLezioni } from '../src/contenuti.mjs';
import { lezionePreselezionata, testoPerEsse3 } from '../src/registro.mjs';

const lezioni = leggiLezioni(`# Lezioni
## Lezione 1 | svolta
- [Campione](schede/campione.md)
## Lezione 2 | svolta
### Argomenti
- [Frequenza assoluta e somma delle frequenze assolute](schede/frequenza-assoluta.md)
- [Frequenza relativa](schede/frequenza-relativa.md)
### Richiami per la lezione
- [Campione](schede/campione.md)
## Lezione 3 | prevista
- [Moda](schede/moda.md)`);

test('la pagina docente preseleziona l’ultima lezione svolta', () => {
  assert.equal(lezionePreselezionata(lezioni), 1);
  assert.equal(lezionePreselezionata([lezioni[2]]), 0);
  assert.equal(lezionePreselezionata([]), -1);
});

test('il testo per Esse3 contiene solo titoli, senza link o richiami', () => {
  assert.equal(testoPerEsse3(lezioni[1]), 'Frequenza assoluta e somma delle frequenze assolute\nFrequenza relativa');
});

test('non c’è testo da esportare per lezioni non svolte o senza argomenti', () => {
  assert.equal(testoPerEsse3(lezioni[2]), '');
  assert.equal(testoPerEsse3({ stato: 'svolta', argomenti: [] }), '');
});
