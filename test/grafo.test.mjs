import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiLezioni, riepilogoCorso } from '../src/contenuti.mjs';
import { caricaGrafoGuidato, disponiGrafo } from '../src/grafo.mjs';

const checklist = `## Lezione 1 | svolta
- [Media](schede/media.md)
## Lezione 2 | svolta
- [Varianza](schede/varianza.md)
## Lezione 3 | prossima
- [Deviazione standard](schede/deviazione-standard.md)`;
const riferimenti = new Map([
  ['media', []],
  ['varianza', ['media']],
  ['deviazione-standard', ['varianza', 'media', 'media']],
]);
async function scheda(id) {
  return { prerequisiti: riferimenti.get(id) };
}

async function grafoDallaChecklist(markdown, carica = scheda) {
  const { trattati } = riepilogoCorso(leggiLezioni(markdown));
  return caricaGrafoGuidato(trattati, carica);
}

test('il grafo è cumulativo e non carica gli argomenti prossimi', async () => {
  const letti = [];
  const grafo = await grafoDallaChecklist(checklist, id => {
    letti.push(id);
    // Verifica anche che un link a una scheda non trattata venga ignorato.
    return { prerequisiti: [...riferimenti.get(id), 'non-trattato'] };
  });
  assert.deepEqual(letti, ['media', 'varianza']);
  assert.deepEqual(grafo.nodi.map(({ id }) => id), ['media', 'varianza']);
  assert.deepEqual(grafo.archi, [{ da: 'media', a: 'varianza' }]);
});

test('una lezione segnata come svolta aggiunge i nodi e gli archi, senza duplicati', async () => {
  const grafo = await grafoDallaChecklist(checklist.replace('| prossima', '| svolta'));
  assert.deepEqual(grafo.nodi.map(({ id }) => id), ['media', 'varianza', 'deviazione-standard']);
  assert.deepEqual(grafo.archi, [
    { da: 'media', a: 'varianza' },
    { da: 'varianza', a: 'deviazione-standard' },
    { da: 'media', a: 'deviazione-standard' },
  ]);
  const layout = disponiGrafo(grafo);
  for (const { da, a } of grafo.archi) {
    assert.ok(layout.posizioni.get(da).y + layout.posizioni.get(da).h < layout.posizioni.get(a).y);
  }
  assert.equal(layout.tracciati.length, 3);
  assert.ok(layout.tracciati[2].includes(' V '), 'il collegamento lungo passa a lato dei nodi');
});

test('due nodi indipendenti sono affiancati e restano entrambi consultabili', () => {
  const { posizioni } = disponiGrafo({
    nodi: [{ id: 'a', prerequisiti: [] }, { id: 'b', prerequisiti: [] }], archi: [],
  });
  assert.equal(posizioni.get('a').y, posizioni.get('b').y);
  assert.ok(posizioni.get('a').x + posizioni.get('a').w < posizioni.get('b').x);
});

test('il grafo vuoto non richiede schede', async () => {
  const grafo = await caricaGrafoGuidato(new Map(), () => assert.fail('Lettura inattesa'));
  assert.deepEqual(grafo, { nodi: [], archi: [] });
});

test('un ciclo viene segnalato invece di bloccare il calcolo', () => {
  assert.throws(() => disponiGrafo({
    nodi: [{ id: 'a', prerequisiti: ['b'] }, { id: 'b', prerequisiti: ['a'] }],
    archi: [{ da: 'a', a: 'b' }, { da: 'b', a: 'a' }],
  }), /ciclo/);
});
