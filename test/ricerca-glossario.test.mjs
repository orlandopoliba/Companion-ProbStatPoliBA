import test from 'node:test';
import assert from 'node:assert/strict';
import { preparaRicerca } from '../src/ricerca-glossario.mjs';

const voci = new Map(['Mediana', 'Media pesata', 'Probabilità relativa', 'Varianza'].map((titolo, id) => [id, { id, titolo }]));
const indice = await preparaRicerca(async () => ({ paragrafi: [] }))(voci);
const cerca = testo => indice(testo).map(v => v.titolo);

test('senza termini il glossario ordina gli strumenti disponibili per titolo', () => {
  assert.deepEqual(cerca('  '), ['Media pesata', 'Mediana', 'Probabilità relativa', 'Varianza']);
  assert.deepEqual(cerca('campione'), []);
});
test('cerca per parole, accenti e prefissi, dando precedenza ai termini esatti', () => {
  assert.deepEqual(cerca('media'), ['Media pesata', 'Mediana']);
  assert.deepEqual(cerca('rel PROBABILITA'), ['Probabilità relativa']);
});
test('dà più peso al titolo e spiega le corrispondenze trovate solo nel testo', async () => {
  const glossario = new Map([['d', { id: 'd', titolo: 'Dispersione' }], ['v', { id: 'v', titolo: 'Varianza' }]]);
  const cerca = await preparaRicerca(async id => ({ paragrafi: [id === 'v' ? 'Misura la **dispersione** dei dati.' : 'Una proprietà.'] }))(glossario);
  const risultati = cerca('dispersone');
  assert.deepEqual(risultati.map(v => v.id), ['d', 'v']);
  assert.equal(risultati[0].estratto, undefined);
  assert.equal(risultati[1].estratto, 'Misura la dispersione dei dati.');
});
test('la cache mantiene separati gli ambiti e non legge schede future prima dello sblocco', async () => {
  const guidata = new Map([[0, voci.get(0)]]);
  const letture = [];
  const prepara = preparaRicerca(async id => { letture.push(id); return { paragrafi: [id === 3 ? 'Dispersione' : ''] }; });
  const cerca = await prepara(guidata);
  assert.deepEqual(letture, [0]);
  assert.deepEqual(cerca('dispersione'), []);
  assert.equal((await prepara(voci))('dispersione')[0].id, 3);
  assert.strictEqual(await prepara(guidata), cerca);
  assert.deepEqual(cerca('dispersione'), []);
});
test('accetta omissioni, sostituzioni, aggiunte e scambi di lettere', () => {
  for (const termine of ['meida', 'mdia', 'mxdia', 'meddia']) assert.ok(cerca(termine).includes('Media pesata'));
  assert.deepEqual(cerca('varienzo'), ['Varianza']);
  assert.deepEqual(cerca('zz'), []);
});
