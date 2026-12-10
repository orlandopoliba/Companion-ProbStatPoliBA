import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiCorso, prerequisitiLezione, prossimaLezione } from '../src/contenuti.mjs';
import { cambiaArgomentoPrevisto, cambiaRichiamo, nuovaLezione, scriviLezioni } from '../src/pianificazione.mjs';

const testoProgramma = `# Programma
## Statistica descrittiva
- [Campione](schede/campione.md)
- [Frequenza assoluta](schede/frequenza-assoluta.md)
- [Frequenza relativa](schede/frequenza-relativa.md)
- [Moda](schede/moda.md)
- [Media](schede/media.md)`;
const testoLezioni = `# Pilota
## Lezione 1 | svolta | 2027-01-03
- [Campione](schede/campione.md)
## Lezione 2 | prevista | 2027-01-20
- [Frequenza relativa](schede/frequenza-relativa.md)
## Lezione 3 | prevista | 2027-01-10
- [Frequenza assoluta](schede/frequenza-assoluta.md)`;
const corso = () => leggiCorso(testoLezioni, testoProgramma);
const ids = lezione => lezione.argomenti.map(({ id }) => id);

test('la lezione nuova è prevista, ha data odierna a Roma e resta in coda', () => {
  const { lezioni } = corso();
  const nuova = nuovaLezione(lezioni, new Date('2027-01-03T23:30:00Z'));
  assert.deepEqual(nuova, { titolo: 'Lezione 4', data: '2027-01-04', stato: 'prevista', argomenti: [] });
  lezioni.push(nuova);
  assert.equal(prossimaLezione(lezioni).titolo, 'Lezione 2');
});

test('un argomento già assegnato si sposta solo dopo conferma e mantiene l’ordine del programma', () => {
  const { lezioni, programma } = corso();
  const destinazione = lezioni[1];
  const cambia = sposta => cambiaArgomentoPrevisto(lezioni, programma, destinazione, 'frequenza-assoluta', true, sposta);
  assert.deepEqual(cambia(false), { esito: 'da-spostare', origine: lezioni[2] });
  assert.deepEqual(ids(destinazione), ['frequenza-relativa']);
  assert.deepEqual(ids(lezioni[2]), ['frequenza-assoluta']);
  assert.equal(cambia(true).esito, 'ok');
  assert.deepEqual(ids(destinazione), ['frequenza-assoluta', 'frequenza-relativa']);
  assert.deepEqual(ids(lezioni[2]), []);
});

test('si possono pianificare voci non ancora assegnate, non quelle svolte', () => {
  const { lezioni, programma } = corso();
  assert.equal(cambiaArgomentoPrevisto(lezioni, programma, lezioni[1], 'campione', true, true).esito, 'non-disponibile');
  assert.equal(cambiaArgomentoPrevisto(lezioni, programma, lezioni[0], 'moda', true).esito, 'non-disponibile');
  assert.equal(cambiaArgomentoPrevisto(lezioni, programma, lezioni[1], 'moda', true).esito, 'ok');
  assert.deepEqual(ids(lezioni[1]), ['frequenza-relativa', 'moda']);
  assert.deepEqual(ids(lezioni[0]), ['campione']);
});

test('i richiami futuri si possono predisporre ma la home mostra solo quelli svolti', async () => {
  const dati = corso();
  cambiaRichiamo(dati.lezioni[1], dati.programma, 'media', true);
  cambiaRichiamo(dati.lezioni[1], dati.programma, 'campione', true);
  assert.deepEqual(dati.lezioni[1].richiami.map(({ id }) => id), ['media', 'campione']);
  const richiami = await prerequisitiLezione(dati, () => assert.fail('Lettura inattesa'));
  assert.deepEqual(richiami.map(({ id }) => id), ['campione']);
});

test('il Markdown esportato si ricarica con date e richiami, anche per argomenti non pianificati', () => {
  const dati = corso();
  cambiaRichiamo(dati.lezioni[1], dati.programma, 'media', true);
  const testo = scriviLezioni(dati.lezioni, dati.titoloChecklist);
  assert.match(testo, /^# Pilota/);
  assert.match(testo, /## Lezione 2 \| prevista \| 2027-01-20/);
  assert.doesNotMatch(testo, /\| prossima/);
  const ricaricato = leggiCorso(testo, testoProgramma);
  assert.deepEqual(ricaricato.lezioni, dati.lezioni);
  assert.ok(ricaricato.programma.has('media'));
  assert.equal(ricaricato.trattati.has('media'), false);
});

test('rifiuta argomenti al di fuori del programma e non esporta titoli ambigui', () => {
  assert.throws(() => leggiCorso(`${testoLezioni}\n- [Varianza](schede/varianza.md)`, testoProgramma), /non presente nel programma/);
  const { lezioni } = corso();
  lezioni[1].titolo = 'Lezione 2 | Seconda parte';
  assert.throws(() => scriviLezioni(lezioni), /carattere/);
});
