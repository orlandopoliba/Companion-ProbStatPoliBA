import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiLezioni } from '../src/contenuti.mjs';
import { lezionePreselezionata, registroStudenti, testoPerEsse3 } from '../src/registro.mjs';

const lezioni = leggiLezioni(`# Lezioni
## Lezione 1 | svolta | 2027-01-18
- [Campione](schede/campione.md)
## Lezione 2 | svolta
### Argomenti
- [Frequenza assoluta e somma delle frequenze assolute](schede/frequenza-assoluta.md)
- [Frequenza relativa](schede/frequenza-relativa.md)
### Richiami per la lezione
- [Campione](schede/campione.md)
## Lezione 3 | prevista
- [Moda](schede/moda.md)`);

test('il registro studenti mostra solo lezioni svolte e argomenti, non i richiami', () => {
  const registro = registroStudenti(lezioni);
  assert.deepEqual(registro.map(({ titolo }) => titolo), ['Lezione 1', 'Lezione 2']);
  assert.equal(registro[0].dataLeggibile, '18 gennaio 2027');
  assert.equal(registro[1].dataLeggibile, '');
  assert.deepEqual(registro[1].argomenti.map(({ id }) => id), ['frequenza-assoluta', 'frequenza-relativa']);
  assert.deepEqual(registroStudenti([lezioni[2]]), []);
  assert.deepEqual(registroStudenti([lezioni[0], lezioni[2], lezioni[1]]).map(v => v.numeroPercorso), [1, 3]);
});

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
