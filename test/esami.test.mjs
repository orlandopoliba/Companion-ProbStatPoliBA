import assert from 'node:assert/strict';
import test from 'node:test';
import { appBloccata, leggiCalendarioEsami } from '../src/esami.mjs';
import { giornoARoma } from '../src/date.mjs';

const calendario = (dateEsami = [], intervento = null) => leggiCalendarioEsami(JSON.stringify({ dateEsami, intervento }));
const bloccata = (config, iso) => appBloccata(config, new Date(iso));

test('una data d’esame copre l’intera giornata di Roma in inverno', () => {
  const config = calendario(['2027-01-18']);
  assert.equal(bloccata(config, '2027-01-17T22:59:59Z'), false);
  assert.equal(bloccata(config, '2027-01-17T23:00:00Z'), true);
  assert.equal(bloccata(config, '2027-01-18T22:59:59Z'), true);
  assert.equal(bloccata(config, '2027-01-18T23:00:00Z'), false);
});

test('la data di Roma rispetta l’ora legale, anche quando il giorno dura 23 ore', () => {
  const config = calendario(['2027-03-28']);
  assert.equal(bloccata(config, '2027-03-27T23:00:00Z'), true);
  assert.equal(bloccata(config, '2027-03-28T21:59:59Z'), true);
  assert.equal(bloccata(config, '2027-03-28T22:00:00Z'), false);
  assert.equal(giornoARoma(new Date('2027-07-14T22:00:00Z')), '2027-07-15');
});

test('blocca impone la chiusura solo nella data indicata, anche senza esame', () => {
  const config = calendario([], { data: '2027-07-15', azione: 'blocca' });
  assert.equal(bloccata(config, '2027-07-14T21:59:59Z'), false);
  assert.equal(bloccata(config, '2027-07-14T22:00:00Z'), true);
  assert.equal(bloccata(config, '2027-07-15T22:00:00Z'), false);
});

test('apri prevale sul calendario solo per la data indicata', () => {
  const config = calendario(['2027-07-15', '2027-07-16'], { data: '2027-07-15', azione: 'apri' });
  assert.equal(bloccata(config, '2027-07-15T12:00:00Z'), false);
  assert.equal(bloccata(config, '2027-07-15T22:00:00Z'), true);
});

test('il calendario vuoto non blocca', () => {
  assert.equal(bloccata(calendario(), '2027-07-15T12:00:00Z'), false);
});

test('una configurazione invalida viene rifiutata', () => {
  assert.throws(() => calendario(['2027-02-29']), /dateEsami/);
  assert.throws(() => calendario(['15/07/2027']), /dateEsami/);
  assert.throws(() => calendario([], { data: '2027-07-15', azione: 'chiudi' }), /intervento/);
  assert.throws(() => leggiCalendarioEsami('{}'), /dateEsami/);
  assert.throws(() => leggiCalendarioEsami('{"dateEsami": [], "intervento": null,}'), /JSON valido/);
  for (const valore of ['null', 'blocca', 'apri']) {
    assert.throws(() => calendario([], valore), /null senza virgolette/);
  }
});
