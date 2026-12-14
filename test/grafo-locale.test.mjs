import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { leggiCorso, leggiScheda, prerequisitiLezione } from '../src/contenuti.mjs';
import { caricaGrafo } from '../src/grafo.mjs';
import { centroIniziale, vicini } from '../src/grafo-locale.mjs';

const leggi = file => readFile(new URL(`../contenuti/${file}.md`, import.meta.url), 'utf8');
const scheda = async id => leggiScheda(await leggi(`schede/${id}`));
const programma = await leggi('programma');

for (const classe of ['a-k', 'l-z']) {
  test(`il centro automatico segue la home ${classe} anche se la scheda non è più visibile`, async () => {
    const corso = leggiCorso(await leggi(`lezioni-${classe}`), programma);
    const [primo] = await prerequisitiLezione(corso, scheda);
    const atteso = primo?.id ?? corso.trattati.keys().next().value;
    assert.equal(await centroIniziale(corso.trattati, corso, scheda), atteso);
    assert.equal(await centroIniziale(corso.trattati, corso, scheda, 'non-visibile'), atteso);
  });
}

test('la scheda aperta prevale e il grafo mostra un solo livello nei due versi', async () => {
  const corso = leggiCorso(await leggi('lezioni-a-k'), programma);
  const id = await centroIniziale(corso.schedeProgramma, corso, scheda, 'varianza-dati');
  assert.equal(id, 'varianza-dati');
  const { nodi } = await caricaGrafo(corso.schedeProgramma, scheda);
  const { centro, prima, dopo } = vicini(nodi, id);
  assert.equal(centro.id, id);
  assert.deepEqual(prima.map(n => n.id), ['media-dati']);
  assert.ok(dopo.some(n => n.id === 'deviazione-standard'));
  assert.ok(!dopo.some(n => n.id === 'varianza-frequenze'));
  assert.ok(vicini(nodi, prima[0].id).dopo.includes(centro));
});
