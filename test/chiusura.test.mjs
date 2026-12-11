import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiCorso, prossimaLezione, riepilogoCorso } from '../src/contenuti.mjs';
import { chiudiLezione, preparaChiusura } from '../src/chiusura.mjs';
import { nuovaLezione, scriviLezioni } from '../src/pianificazione.mjs';
import { testoPerEsse3 } from '../src/registro.mjs';

const programma = `# Programma
- [Campione](schede/campione.md)
- Presentazione degli esercizi <!-- id: esercizi -->
- [Frequenza assoluta](schede/assoluta.md)
- [Frequenza relativa](schede/relativa.md)
- [Moda](schede/moda.md)
- [Media](schede/media.md)
- [Varianza](schede/varianza.md)`;
const primaParte = `# Lezioni
## Lezione 1 | svolta
- [Campione](schede/campione.md)
## Lezione 2 | prevista | 2027-01-20
- [Frequenza assoluta](schede/assoluta.md)
- [Frequenza relativa](schede/relativa.md)
### Richiami per la lezione
- [Campione](schede/campione.md)`;
const coda = `
## Lezione 3 | prevista | 2027-01-05
- [Moda](schede/moda.md)
- [Media](schede/media.md)
## Lezione 4 | prevista
- [Varianza](schede/varianza.md)`;
const ids = voci => voci.map(({ id }) => id);
const dataSvolgimento = '2027-01-21';

test('la chiusura sostituisce il piano e rinvia nell’ordine del programma', () => {
  const { lezioni, programma: catalogo } = leggiCorso(primaParte + coda, programma);
  const [prima, prossima, dopo, ultima] = lezioni;
  const selezione = ['varianza', 'assoluta', 'esercizi', 'moda'];
  const primaDellaChiusura = scriviLezioni(lezioni);
  const anteprima = preparaChiusura(lezioni, catalogo, prossima, selezione, dataSvolgimento);
  assert.equal(anteprima.esito, 'ok');
  assert.deepEqual(ids(anteprima.rinviati), ['relativa']);
  assert.deepEqual(ids(anteprima.anticipati), ['moda', 'varianza']);
  assert.equal(scriviLezioni(lezioni), primaDellaChiusura, 'l’anteprima non modifica la bozza');

  assert.equal(chiudiLezione(lezioni, catalogo, prossima, selezione, dataSvolgimento).esito, 'ok');
  assert.equal(prossima.stato, 'svolta');
  assert.equal(prossima.data, dataSvolgimento);
  assert.deepEqual(ids(prossima.argomenti), ['esercizi', 'assoluta', 'moda', 'varianza']);
  assert.deepEqual(ids(prossima.richiami), ['campione']);
  assert.deepEqual(ids(dopo.argomenti), ['relativa', 'media']);
  assert.deepEqual(ids(ultima.argomenti), []);
  assert.deepEqual(ids(prima.argomenti), ['campione']);
  assert.equal(prossimaLezione(lezioni), dopo);
  assert.equal(testoPerEsse3(prossima), 'Presentazione degli esercizi\nFrequenza assoluta\nModa\nVarianza');

  const ricaricato = leggiCorso(scriviLezioni(lezioni), programma);
  assert.deepEqual(ricaricato.lezioni, lezioni);
  assert.ok(ricaricato.trattati.has('varianza'));
  assert.equal(ricaricato.trattati.has('esercizi'), false);
});

test('senza una lezione successiva non si chiude con argomenti rimandati', () => {
  const { lezioni, programma: catalogo } = leggiCorso(primaParte, programma);
  const corrente = prossimaLezione(lezioni);
  const selezione = ['assoluta'];
  const primaDellaChiusura = scriviLezioni(lezioni);
  assert.equal(chiudiLezione(lezioni, catalogo, corrente, selezione, dataSvolgimento).esito, 'manca-successiva');
  assert.equal(scriviLezioni(lezioni), primaDellaChiusura);
  const dopo = nuovaLezione(lezioni);
  lezioni.push(dopo);
  assert.equal(chiudiLezione(lezioni, catalogo, corrente, selezione, dataSvolgimento).esito, 'ok');
  assert.deepEqual(ids(dopo.argomenti), ['relativa']);
});

test('senza una data di svolgimento valida la chiusura non modifica la lezione', () => {
  const { lezioni, programma: catalogo } = leggiCorso(primaParte + coda, programma);
  const corrente = prossimaLezione(lezioni);
  const primaDellaChiusura = scriviLezioni(lezioni);
  for (const data of ['', '2027-02-29']) {
    assert.equal(chiudiLezione(lezioni, catalogo, corrente, ids(corrente.argomenti), data).esito, 'data-non-valida');
    assert.equal(scriviLezioni(lezioni), primaDellaChiusura);
  }
});

test('l’ultima lezione si può chiudere se non ci sono rinvii', () => {
  const { lezioni, programma: catalogo } = leggiCorso(primaParte, programma);
  const corrente = prossimaLezione(lezioni);
  assert.equal(chiudiLezione(lezioni, catalogo, corrente, ids(corrente.argomenti), dataSvolgimento).esito, 'ok');
  assert.equal(prossimaLezione(lezioni), undefined);
  assert.equal(riepilogoCorso(lezioni, catalogo).corrente, corrente);
});

test('si può chiudere solo la prossima e non si possono aggiungere argomenti già svolti o ignoti', () => {
  const { lezioni, programma: catalogo } = leggiCorso(primaParte + coda, programma);
  const primaDellaChiusura = scriviLezioni(lezioni);
  assert.equal(chiudiLezione(lezioni, catalogo, lezioni[2], ['moda'], dataSvolgimento).esito, 'non-disponibile');
  assert.equal(chiudiLezione(lezioni, catalogo, lezioni[1], ['campione'], dataSvolgimento).esito, 'non-disponibile');
  assert.equal(chiudiLezione(lezioni, catalogo, lezioni[1], ['inesistente'], dataSvolgimento).esito, 'non-disponibile');
  assert.equal(scriviLezioni(lezioni), primaDellaChiusura);
});
