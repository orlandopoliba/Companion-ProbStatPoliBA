import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiCorso } from '../src/contenuti.mjs';
import { preparaPianoComune } from '../src/pianificazione-comune.mjs';

const programma = ['media', 'mediana', 'quartili', 'quantili'].map(id => `- [${id}](schede/${id}.md)`).join('\n');
const ak = leggiCorso(`# Lezioni A-K
## Lezione 7 | svolta | 2026-12-10
- [media](schede/media.md)
## Lezione 8 | prevista
- [quartili](schede/quartili.md)`, programma);
const lz = leggiCorso(`# Lezioni L-Z
## Lezione 7 | prevista
- [mediana](schede/mediana.md)
### Richiami per la lezione
- [quartili](schede/quartili.md)
## Lezione 8 | prevista
- [quantili](schede/quantili.md)`, programma);
const aggiungi = id => ({ tipo: 'argomento', azione: 'aggiungi', id });

test('la modifica comune usa destinazioni diverse, preserva rinvii e richiami e segnala gli spostamenti', () => {
  const operazioni = [aggiungi('quantili')];
  const a = preparaPianoComune(ak, 1, operazioni);
  const l = preparaPianoComune(lz, 0, operazioni);
  assert.equal(a.titolo, 'Lezione 8');
  assert.equal(l.titolo, 'Lezione 7');
  assert.match(l.note[0], /spostato da «Lezione 8» a «Lezione 7»/);
  const [le7, le8] = leggiCorso(l.markdown, programma).lezioni;
  assert.deepEqual(le7.argomenti.map(({ id }) => id), ['mediana', 'quantili']);
  assert.equal(le7.richiami[0].id, 'quartili');
  assert.deepEqual(le8.argomenti, []);
  assert.equal(lz.lezioni[1].argomenti[0].id, 'quantili');
});

test('l’argomento già svolto in una classe si aggiunge solo all’altra', () => {
  const a = preparaPianoComune(ak, 1, [aggiungi('media')]);
  assert.equal(a.markdown, null);
  assert.match(a.note[0], /già svolto/);
  assert.match(preparaPianoComune(lz, 0, [aggiungi('media')]).markdown, /\[media\]/);
});

test('nuova lezione in coda, rimozione puntuale e rifiuto delle destinazioni svolte', () => {
  const vuota = preparaPianoComune(ak, 'nuova', []);
  assert.equal(leggiCorso(vuota.markdown, programma).lezioni.at(-1).titolo, 'Lezione 9');
  const nuova = preparaPianoComune(ak, 'nuova', [aggiungi('quantili')]);
  const lezioni = leggiCorso(nuova.markdown, programma).lezioni;
  assert.equal(lezioni.at(-1).titolo, 'Lezione 9');
  assert.equal(lezioni.at(-1).data, undefined);
  assert.throws(() => preparaPianoComune(ak, 0, [aggiungi('quantili')]), /lezione prevista/);
  assert.throws(() => preparaPianoComune(ak, 1, [aggiungi('quantili'), aggiungi('quantili')]), /ripetuta/);
  const rimozione = preparaPianoComune(lz, 0, [{ tipo: 'richiamo', azione: 'rimuovi', id: 'quartili' }]);
  const lezione = leggiCorso(rimozione.markdown, programma).lezioni[0];
  assert.equal(lezione.richiami, undefined);
  assert.equal(lezione.argomenti[0].id, 'mediana');
});
