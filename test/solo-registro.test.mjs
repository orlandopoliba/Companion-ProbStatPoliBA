import assert from 'node:assert/strict';
import test from 'node:test';
import { leggiCorso, prerequisitiLezione } from '../src/contenuti.mjs';
import { argomentiConsultabili, schermataConsultabile } from '../src/consultazione.mjs';
import { caricaGrafo } from '../src/grafo.mjs';
import { cambiaArgomentoPrevisto, cambiaRichiamo, scriviLezioni } from '../src/pianificazione.mjs';
import { registroStudenti, testoPerEsse3 } from '../src/registro.mjs';

const programma = `# Programma
- Introduzione alla statistica <!-- id: introduzione -->
- [Campione](schede/campione.md)
- Presentazione degli esercizi <!-- id: esercizi -->
- [Frequenze](schede/frequenze.md)`;
const lezioni = `# Lezioni
## Lezione 1 | svolta
- [Introduzione alla statistica](schede/introduzione.md)
- [Campione](schede/campione.md)
## Lezione 2 | prevista
- Presentazione degli esercizi <!-- id: esercizi -->
- [Frequenze](schede/frequenze.md)`;

test('la voce senza scheda resta nel registro e in Esse3, anche se la lezione aveva un vecchio link', () => {
  const corso = leggiCorso(lezioni, programma);
  assert.deepEqual(registroStudenti(corso.lezioni)[0].argomenti[0], {
    id: 'introduzione', titolo: 'Introduzione alla statistica', soloRegistro: true,
  });
  assert.equal(testoPerEsse3(corso.lezioni[0]), 'Introduzione alla statistica\nCampione');
});

test('glossario e grafo usano solo schede, anche a programma sbloccato', async () => {
  const corso = leggiCorso(lezioni, programma);
  const consultabili = argomentiConsultabili(corso, true);
  assert.deepEqual([...argomentiConsultabili(corso, false).keys()], ['campione']);
  assert.deepEqual([...consultabili.keys()], ['campione', 'frequenze']);
  assert.equal(schermataConsultabile('#scheda/introduzione', corso, true), '#home');
  const grafo = await caricaGrafo(consultabili, id => {
    assert.ok(consultabili.has(id));
    return { prerequisiti: [] };
  });
  assert.deepEqual(grafo.nodi.map(({ id }) => id), ['campione', 'frequenze']);
});

test('la home non cerca le schede delle voci che servono solo al registro', async () => {
  const corso = leggiCorso(lezioni, programma);
  const richiami = await prerequisitiLezione(corso, id => {
    assert.equal(id, 'frequenze');
    return { prerequisiti: ['campione'] };
  });
  assert.deepEqual(richiami.map(({ id }) => id), ['campione']);
});

test('una voce senza scheda è pianificabile ma non si può usare come richiamo', () => {
  const corso = leggiCorso(lezioni.replace('- Presentazione degli esercizi <!-- id: esercizi -->\n', ''), programma);
  const prossima = corso.corrente;
  assert.equal(cambiaArgomentoPrevisto(corso.lezioni, corso.programma, prossima, 'esercizi', true).esito, 'ok');
  cambiaRichiamo(prossima, corso.programma, 'esercizi', true);
  assert.equal(prossima.richiami, undefined);
  const esportato = scriviLezioni(corso.lezioni);
  assert.match(esportato, /- Presentazione degli esercizi <!-- id: esercizi -->/);
  assert.deepEqual(leggiCorso(esportato, programma).lezioni, corso.lezioni);
});
