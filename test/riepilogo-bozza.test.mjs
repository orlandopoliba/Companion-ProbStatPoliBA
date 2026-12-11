import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiCorso } from '../src/contenuti.mjs';
import { chiudiLezione } from '../src/chiusura.mjs';
import { cambiaArgomentoPrevisto, cambiaRichiamo, nuovaLezione, scriviLezioni } from '../src/pianificazione.mjs';
import { riepilogaBozza } from '../src/riepilogo-bozza.mjs';

const programma = `- [Campione](schede/campione.md)
- [Media](schede/media.md)
- [Varianza](schede/varianza.md)
- [Quartili](schede/quartili.md)`;
const prima = `# Lezioni
## Lezione 1 | svolta
- [Campione](schede/campione.md)
## Lezione 2 | prevista
- [Media](schede/media.md)
- [Varianza](schede/varianza.md)`;

test('una sola anteprima riunisce una nuova lezione, una chiusura e il rinvio', () => {
  const corso = leggiCorso(prima, programma);
  const nuova = nuovaLezione(corso.lezioni, new Date('2027-01-03T11:00:00Z'));
  corso.lezioni.push(nuova);
  cambiaArgomentoPrevisto(corso.lezioni, corso.programma, nuova, 'quartili', true);
  cambiaRichiamo(nuova, corso.programma, 'campione', true);
  assert.equal(chiudiLezione(corso.lezioni, corso.programma, corso.lezioni[1], ['media']).esito, 'ok');
  const riepilogo = riepilogaBozza(prima, scriviLezioni(corso.lezioni));
  assert.deepEqual(riepilogo, [
    { titolo: 'Lezione 2', dettagli: ['Stato: prevista → svolta.', 'Argomenti rimossi: Varianza.'] },
    { titolo: 'Lezione 3', dettagli: ['Nuova lezione (prevista).', 'Data: 2027-01-03.', 'Argomenti aggiunti: Varianza; Quartili.', 'Richiami: Campione.'] },
  ]);
});

test('le sole differenze di formattazione del Markdown non sono modifiche da pubblicare', () => {
  const { lezioni } = leggiCorso(prima, programma);
  assert.notEqual(scriviLezioni(lezioni), prima);
  assert.deepEqual(riepilogaBozza(prima, scriviLezioni(lezioni)), []);
});

test('il riepilogo segnala titolo, data e ritorno ai richiami automatici', () => {
  const conRichiamo = `${prima}\n### Richiami per la lezione\n- [Campione](schede/campione.md)\n`;
  const { lezioni } = leggiCorso(conRichiamo, programma);
  lezioni[1].titolo = 'Media e varianza';
  lezioni[1].data = '2027-01-12';
  lezioni[1].richiami = [];
  assert.deepEqual(riepilogaBozza(conRichiamo, scriviLezioni(lezioni)), [{
    titolo: 'Media e varianza', dettagli: ['Titolo precedente: Lezione 2.', 'Data: non indicata → 2027-01-12.', 'Richiami: torna il calcolo automatico.'],
  }]);
});
