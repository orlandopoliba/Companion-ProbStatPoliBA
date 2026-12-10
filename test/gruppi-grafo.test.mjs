import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { leggiGruppiGrafo, leggiProgramma } from '../src/contenuti.mjs';

const blocco = `## Frequenze | blu
- [Assoluta](schede/frequenza-assoluta.md)
- [Relativa](schede/frequenza-relativa.md)`;

test('le schede di un gruppo condividono nome e colore, le altre restano neutre', () => {
  const gruppi = leggiGruppiGrafo(blocco);
  assert.deepEqual(gruppi.get('frequenza-assoluta'), { nome: 'Frequenze', colore: 'blu' });
  assert.deepEqual(gruppi.get('frequenza-assoluta'), gruppi.get('frequenza-relativa'));
  assert.equal(gruppi.get('campione'), undefined);
});

test('rifiuta colori sconosciuti e assegnazioni doppie', () => {
  assert.throws(() => leggiGruppiGrafo(blocco.replace('blu', 'rosso')), /Riga non valida/);
  assert.throws(() => leggiGruppiGrafo(`${blocco}\n## Altro | verde\n- [Assoluta](schede/frequenza-assoluta.md)`), /più gruppi/);
});

test('il file dei gruppi non include voci senza scheda', async () => {
  const leggi = path => readFile(new URL(`../contenuti/${path}`, import.meta.url), 'utf8');
  const gruppi = leggiGruppiGrafo(await leggi('gruppi-grafo.md'));
  const programma = leggiProgramma(await leggi('programma.md'));
  for (const id of gruppi.keys()) {
    assert.ok(programma.has(id), id);
    assert.ok(!programma.get(id).soloRegistro, id);
  }
});
