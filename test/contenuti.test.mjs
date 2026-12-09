import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import katex from '../vendor/katex/katex.mjs';
import {
  leggiLezioni, leggiScheda, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili,
} from '../src/contenuti.mjs';

const base = new URL('../contenuti/', import.meta.url);
const checklistDelCorso = await readFile(new URL('lezioni.md', base), 'utf8');
async function scheda(id) {
  return leggiScheda(await readFile(new URL(`schede/${id}.md`, base), 'utf8'));
}

// La checklist reale cambia con l’avanzamento delle lezioni.
const checklist = `## Lezione 1 | svolta
- [Media](schede/media-dati.md)
## Lezione 2 | svolta
- [Varianza](schede/varianza-dati.md)
## Lezione 3 | prossima
- [Deviazione standard](schede/deviazione-standard.md)
- [Dati standardizzati](schede/dati-standardizzati.md)`;
const dipendenze = new Map([
  ['media-dati', []],
  ['varianza-dati', ['media-dati']],
  ['deviazione-standard', ['varianza-dati']],
  ['dati-standardizzati', ['media-dati', 'deviazione-standard']],
]);
async function schedaDiProva(id) {
  return { prerequisiti: dipendenze.get(id) };
}

const ids = argomenti => argomenti.map(({ id }) => id);

test('la home usa la lezione prossima e nasconde i prerequisiti non trattati', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist));
  assert.equal(corso.corrente.titolo, 'Lezione 3');
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['varianza-dati', 'media-dati']);
});

test('la lista non include i prerequisiti transitivi e non ha duplicati', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist));
  corso.corrente.argomenti = [{ id: 'deviazione-standard' }, { id: 'deviazione-standard' }];
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['varianza-dati']);
  const varianza = await schedaDiProva('varianza-dati');
  assert.deepEqual(ids(prerequisitiVisibili(varianza.prerequisiti, corso.trattati)), ['media-dati']);
});

test('se manca la prossima, si mostra l’ultima svolta, non una lezione prevista', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist.replace('| prossima', '| prevista')));
  assert.equal(corso.corrente.titolo, 'Lezione 2');
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['media-dati']);
});

test('aggiornare lo stato della checklist rende visibili i nuovi argomenti trattati', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist.replace('| prossima', '| svolta')));
  assert.equal(corso.corrente.titolo, 'Lezione 3');
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), [
    'varianza-dati', 'media-dati', 'deviazione-standard',
  ]);
});

test('una checklist senza lezioni svolte o prossime non richiede schede', async () => {
  const corso = riepilogoCorso(leggiLezioni('# Lezioni\n## Lezione 1 | prevista'));
  assert.equal(corso.corrente, undefined);
  assert.deepEqual(await prerequisitiLezione(corso, () => assert.fail('Lettura inattesa')), []);
});

test('una checklist con due lezioni prossime non è accettata', () => {
  assert.throws(() => leggiLezioni(checklist + '\n## Lezione 4 | prossima\n'), /una sola lezione/);
});

test('KaTeX impagina tutte le formule di esempio come HTML e MathML', async () => {
  for (const lezione of leggiLezioni(checklistDelCorso)) {
    for (const { id } of lezione.argomenti) {
      const { formula } = await scheda(id);
      if (!formula) continue;
      assert.ok(!formula.includes('$$'), id);
      const markup = katex.renderToString(formula, { displayMode: true, trust: false });
      assert.match(markup, /class="katex-display"/);
      assert.match(markup, /<math\b/);
    }
  }
});

test('tutti i riferimenti dei contenuti di esempio puntano a schede in checklist', async () => {
  const argomenti = new Set(leggiLezioni(checklistDelCorso).flatMap(lezione => ids(lezione.argomenti)));
  for (const id of argomenti) {
    for (const prerequisito of (await scheda(id)).prerequisiti) {
      assert.ok(argomenti.has(prerequisito), `${id} → ${prerequisito}`);
    }
  }
});
