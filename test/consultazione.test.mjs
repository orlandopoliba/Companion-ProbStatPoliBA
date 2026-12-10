import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiLezioni, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili } from '../src/contenuti.mjs';
import { argomentiConsultabili, schermataConsultabile, schermataDopoSblocco } from '../src/consultazione.mjs';
import { caricaGrafo } from '../src/grafo.mjs';

const corso = riepilogoCorso(leggiLezioni(`## Lezione 1 | svolta
- [Media](schede/media.md)
## Lezione 2 | prossima
- [Varianza](schede/varianza.md)
## Lezione 3 | prevista
- [Deviazione standard](schede/deviazione-standard.md)`));
const prerequisiti = { media: [], varianza: ['media'], 'deviazione-standard': ['varianza'] };
async function scheda(id) {
  return { prerequisiti: prerequisiti[id] };
}

test('la modalità sbloccata include l’intero programma in ordine di checklist', () => {
  assert.deepEqual([...argomentiConsultabili(corso, false).keys()], ['media']);
  assert.deepEqual([...argomentiConsultabili(corso, true).keys()], ['media', 'varianza', 'deviazione-standard']);
});

test('grafo e link delle schede sbloccate includono anche i prerequisiti futuri', async () => {
  const argomenti = argomentiConsultabili(corso, true);
  const grafo = await caricaGrafo(argomenti, scheda);
  assert.deepEqual(grafo.archi, [{ da: 'media', a: 'varianza' }, { da: 'varianza', a: 'deviazione-standard' }]);
  assert.deepEqual(prerequisitiVisibili(prerequisiti['deviazione-standard'], argomenti).map(({ id }) => id), ['varianza']);
  // La home continua a mostrare i soli prerequisiti diretti già trattati.
  assert.deepEqual((await prerequisitiLezione(corso, scheda)).map(({ id }) => id), ['media']);
});

test('lo sblocco mantiene il grafo e dalle altre schermate apre il glossario', () => {
  assert.equal(schermataDopoSblocco('#grafo'), '#grafo');
  assert.equal(schermataDopoSblocco('#home'), '#schede');
  assert.equal(schermataDopoSblocco('#scheda/media'), '#schede');
});

test('tornare in modalità guidata mantiene grafo e schede già trattate', () => {
  assert.equal(schermataConsultabile('#grafo', corso, false), '#grafo');
  assert.equal(schermataConsultabile('#scheda/media', corso, false), '#scheda/media');
});

test('il registro è consultabile sia in modalità guidata sia in modalità sbloccata', () => {
  assert.equal(schermataConsultabile('#registro', corso, false), '#registro');
  assert.equal(schermataConsultabile('#registro', corso, true), '#registro');
});

test('il glossario resta aperto passando tra le modalità e mostra solo le schede consultabili', () => {
  assert.equal(schermataDopoSblocco('#schede'), '#schede');
  assert.equal(schermataConsultabile('#schede', corso, false), '#schede');
  assert.equal(schermataConsultabile('#schede', corso, true), '#schede');
  assert.equal(argomentiConsultabili(corso, false).has('varianza'), false);
  assert.equal(argomentiConsultabili(corso, true).has('varianza'), true);
});

test('una scheda futura in modalità guidata rimanda alla home', () => {
  for (const vista of ['#scheda/varianza', '#scheda/deviazione-standard']) {
    assert.equal(schermataConsultabile(vista, corso, true), vista);
    assert.equal(schermataConsultabile(vista, corso, false), '#home');
  }
  assert.equal(schermataConsultabile('#scheda/inesistente', corso, true), '#home');
});
