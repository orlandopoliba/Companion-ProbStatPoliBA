import test from 'node:test';
import assert from 'node:assert/strict';
import { preparaRicerca } from '../src/ricerca-glossario.mjs';

const voci = new Map(['Mediana', 'Media pesata', 'Probabilità relativa', 'Varianza'].map((titolo, id) => [id, { id, titolo }]));
const programma = new Map([3, 0, 1, 2].map(id => [id, voci.get(id)]));
const indice = await preparaRicerca(async () => ({ paragrafi: [] }))(voci, programma);
const cerca = (testo, ordine) => indice(testo, ordine).map(v => v.titolo);

test('l’ordine predefinito segue il programma anche per i risultati della ricerca', () => {
  assert.deepEqual(cerca(''), ['Varianza', 'Mediana', 'Media pesata', 'Probabilità relativa']);
  assert.deepEqual(cerca('media'), ['Mediana', 'Media pesata']);
  assert.deepEqual(cerca('campione'), []);
});
test('l’ordinamento alfabetico è disponibile anche per i risultati della ricerca', () => {
  assert.deepEqual(cerca('  ', 'alfabetico'), ['Media pesata', 'Mediana', 'Probabilità relativa', 'Varianza']);
  assert.deepEqual(cerca('media', 'alfabetico'), ['Media pesata', 'Mediana']);
});
test('cerca per parole, accenti e prefissi', () => {
  assert.deepEqual(cerca('rel PROBABILITA'), ['Probabilità relativa']);
});
test('mostra un estratto per le corrispondenze trovate solo nel testo', async () => {
  const glossario = new Map([['d', { id: 'd', titolo: 'Dispersione' }], ['v', { id: 'v', titolo: 'Varianza' }]]);
  const cerca = await preparaRicerca(async id => ({ paragrafi: [id === 'v' ? 'Misura la **dispersione** dei dati.' : 'Una proprietà.'] }))(glossario, glossario);
  const risultati = cerca('dispersone');
  assert.deepEqual(risultati.map(v => v.id), ['d', 'v']);
  assert.equal(risultati[0].estratto, undefined);
  assert.equal(risultati[1].estratto, 'Misura la dispersione dei dati.');
  assert.deepEqual(cerca('dispersone', 'alfabetico'), risultati);
});
test('la cache mantiene separati gli ambiti e non legge schede future prima dello sblocco', async () => {
  const guidata = new Map([[0, voci.get(0)]]);
  const letture = [];
  const prepara = preparaRicerca(async id => { letture.push(id); return { paragrafi: [id === 3 ? 'Dispersione' : ''] }; });
  const cerca = await prepara(guidata, programma);
  assert.deepEqual(letture, [0]);
  assert.deepEqual(cerca('', 'programma'), [voci.get(0)]);
  assert.deepEqual(cerca('dispersione', 'programma'), []);
  assert.equal((await prepara(voci, programma))('dispersione')[0].id, 3);
  assert.strictEqual(await prepara(guidata, programma), cerca);
  assert.deepEqual(cerca('dispersione'), []);
});
test('accetta omissioni, sostituzioni, aggiunte e scambi di lettere', () => {
  for (const termine of ['meida', 'mdia', 'mxdia', 'meddia']) assert.ok(cerca(termine).includes('Media pesata'));
  assert.deepEqual(cerca('varienzo'), ['Varianza']);
  assert.deepEqual(cerca('zz'), []);
});
