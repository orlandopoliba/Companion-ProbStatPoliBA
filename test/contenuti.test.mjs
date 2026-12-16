import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import katex from '../vendor/katex/katex.mjs';
import { caricaGrafo, disponiGrafo } from '../src/grafo.mjs';
import { impaginaInline } from '../src/markdown.mjs';
import {
  leggiCorso, leggiLezioni, leggiScheda, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili,
} from '../src/contenuti.mjs';

const base = new URL('../contenuti/', import.meta.url);
const testoProgramma = await readFile(new URL('programma.md', base), 'utf8');
const corsoReale = leggiCorso('', testoProgramma);
async function scheda(id) {
  return leggiScheda(await readFile(new URL(`schede/${id}.md`, base), 'utf8'));
}

// La checklist reale cambia con l’avanzamento delle lezioni.
const checklist = `## Lezione 1 | svolta
- [Media](schede/media-dati.md)
## Lezione 2 | svolta
- [Varianza](schede/varianza-dati.md)
## Lezione 3 | prevista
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

test('se non restano lezioni previste, si mostra l’ultima svolta', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist.split('\n## Lezione 3')[0]));
  assert.equal(corso.corrente.titolo, 'Lezione 2');
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['media-dati']);
});

test('aggiornare lo stato della checklist rende visibili i nuovi argomenti trattati', async () => {
  const corso = riepilogoCorso(leggiLezioni(checklist.replace('| prevista', '| svolta')));
  assert.equal(corso.corrente.titolo, 'Lezione 3');
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), [
    'varianza-dati', 'media-dati', 'deviazione-standard',
  ]);
});

test('una checklist senza lezioni svolte o prossime non richiede schede', async () => {
  const corso = riepilogoCorso(leggiLezioni('# Lezioni'));
  assert.equal(corso.corrente, undefined);
  assert.deepEqual(await prerequisitiLezione(corso, () => assert.fail('Lettura inattesa')), []);
});

test('i richiami manuali sostituiscono i prerequisiti automatici, senza mostrare schede future', async () => {
  const corso = riepilogoCorso(leggiLezioni(`${checklist}
### Richiami per la lezione
- [La media](schede/media-dati.md)
- [Deviazione standard](schede/deviazione-standard.md)`));
  assert.deepEqual(ids(corso.corrente.argomenti), ['deviazione-standard', 'dati-standardizzati']);
  assert.deepEqual(await prerequisitiLezione(corso, () => assert.fail('Lettura inattesa')), [
    { id: 'media-dati', titolo: 'La media' },
  ]);
});

test('la scelta manuale conserva l’ordine ed elimina i duplicati', async () => {
  const corso = riepilogoCorso(leggiLezioni(`${checklist}
### Richiami per la lezione
- [Media](schede/media-dati.md)
- [Varianza](schede/varianza-dati.md)
- [Media](schede/media-dati.md)
## Lezione 4 | prevista
- [Altro argomento](schede/altro.md)`));
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['media-dati', 'varianza-dati']);
  assert.ok(corso.programma.has('altro'));
});

test('una sezione manuale senza link lascia attivi i prerequisiti automatici', async () => {
  const corso = riepilogoCorso(leggiLezioni(`${checklist}\n### Richiami per la lezione\n`));
  assert.deepEqual(ids(await prerequisitiLezione(corso, schedaDiProva)), ['varianza-dati', 'media-dati']);
});

test('la prossima è la prima prevista nel file, indipendentemente dalle date', () => {
  const lezioni = leggiLezioni(`${checklist.replace('| prevista', '| prevista | 2027-01-20')}\n## Lezione 4 | prevista | 2027-01-10`);
  assert.equal(riepilogoCorso(lezioni).corrente.titolo, 'Lezione 3');
  assert.equal(lezioni[2].data, '2027-01-20');
  assert.throws(() => leggiLezioni('## Lezione 1 | prevista | 2027-02-29'), /Data della lezione non valida/);
});

test('ogni scheda su disco appartiene al programma e ha una spiegazione', async () => {
  const file = (await readdir(new URL('schede/', base))).filter(nome => nome.endsWith('.md')).sort();
  assert.deepEqual(file, [...corsoReale.schedeProgramma.keys()].map(id => `${id}.md`).sort());
  for (const id of corsoReale.schedeProgramma.keys()) assert.ok((await scheda(id)).paragrafi.length, id);
});

test('KaTeX impagina tutte le formule del corso come HTML e MathML', async () => {
  for (const id of corsoReale.schedeProgramma.keys()) {
    const { formula, paragrafi } = await scheda(id);
    for (const paragrafo of paragrafi) assert.doesNotMatch(impaginaInline(paragrafo), /class="katex-error"/, id);
    if (!formula) continue;
    assert.ok(!formula.includes('$$'), id);
    const markup = katex.renderToString(formula, { displayMode: true, trust: false });
    assert.match(markup, /class="katex-display"/);
    assert.match(markup, /<math\b/);
  }
});

test('le dipendenze puntano a schede del programma e non formano cicli', async () => {
  const { schedeProgramma } = corsoReale;
  for (const id of schedeProgramma.keys()) {
    for (const prerequisito of (await scheda(id)).prerequisiti) {
      assert.ok(schedeProgramma.has(prerequisito), `${id} → ${prerequisito}`);
    }
  }
  const grafo = await caricaGrafo(schedeProgramma, scheda);
  assert.equal(disponiGrafo(grafo).posizioni.size, schedeProgramma.size);
});
