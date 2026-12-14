import test from 'node:test';
import assert from 'node:assert/strict';
import { leggiCorso, prerequisitiLezione } from '../src/contenuti.mjs';
import { caricaGrafo } from '../src/grafo.mjs';
import { lineePanoramica, secondiVicini } from '../src/panoramica-grafo.mjs';
import { centroIniziale, indicizzaRighe } from '../src/grafo-locale.mjs';

import { programmaGrafo, schedaGrafo as scheda } from './fixtures/grafo.mjs';

const registro = `## Lezione 1 | svolta
- [Popolazione](schede/popolazione.md)
- [Campione](schede/campione.md)
## Lezione 2 | prevista
- [Dati di un campione](schede/dati-campione.md)`;
const corso = leggiCorso(registro, programmaGrafo);

test('il centro automatico segue la home anche se la scheda non è più visibile', async () => {
  const [primo] = await prerequisitiLezione(corso, scheda);
  assert.equal(primo.id, 'campione');
  assert.equal(await centroIniziale(corso.trattati, corso, scheda), primo.id);
  assert.equal(await centroIniziale(corso.trattati, corso, scheda, 'non-visibile'), primo.id);
});

test('senza richiami visibili il centro è la prima scheda trattata, se esiste', async () => {
  const senzaRichiami = leggiCorso(registro.split('\n## Lezione 2')[0], programmaGrafo);
  assert.equal(await centroIniziale(senzaRichiami.trattati, senzaRichiami, scheda), 'popolazione');
  const vuoto = leggiCorso('', programmaGrafo);
  assert.equal(await centroIniziale(vuoto.trattati, vuoto, scheda), undefined);
});

test('la panoramica comprende anche i vicini laterali, senza duplicati o terzi vicini', async () => {
  const { nodi, archi } = await caricaGrafo(corso.schedeProgramma, scheda);
  const righe = indicizzaRighe(nodi);
  for (const { id } of nodi) {
    const attesi = new Set([id]);
    for (let passo = 0; passo < 2; passo++) {
      const prima = new Set(attesi);
      for (const { da, a } of archi) {
        if (prima.has(da)) attesi.add(a);
        if (prima.has(a)) attesi.add(da);
      }
    }
    const file = secondiVicini(righe, id);
    const ids = file.flat().map(n => n.id);
    assert.deepEqual(new Set(ids), attesi);
    assert.equal(ids.length, attesi.size);
    if (id === 'varianza-dati') assert.ok(file[2].some(n => n.id === 'media-pesata'));
  }
});

test('la panoramica sfuma solo i collegamenti fra secondo e terzo vicino, anche nella riga centrale', async () => {
  const { nodi, archi } = await caricaGrafo(corso.schedeProgramma, scheda);
  const righe = indicizzaRighe(nodi);
  for (const { id } of nodi) {
    const posizioni = new Map();
    secondiVicini(righe, id).forEach((fila, i) => fila.forEach((n, j) => {
      posizioni.set(n.id, { x: j * 130, y: i * 100, fondo: i * 100 + 65, larghezza: 115 });
    }));
    const linee = lineePanoramica(archi, posizioni, righe);
    assert.deepEqual(linee.map(({ da, a }) => ({ da, a })),
      archi.filter(({ da, a }) => posizioni.has(da) || posizioni.has(a)));
    for (const { da, a, sfumatura, d } of linee) {
      assert.doesNotMatch(d, /NaN|undefined|Infinity/);
      assert.equal(Boolean(sfumatura), posizioni.has(da) !== posizioni.has(a));
      if (sfumatura) assert.equal(sfumatura[1] > sfumatura[0], posizioni.has(da));
    }
    if (id === 'varianza-dati') {
      assert.ok(linee.some(l => l.da === 'frequenza-relativa' && l.a === 'media-frequenze' && l.sfumatura));
    }
  }
});

test('la scheda aperta prevale e il grafo mostra un solo livello nei due versi', async () => {
  const id = await centroIniziale(corso.schedeProgramma, corso, scheda, 'varianza-dati');
  assert.equal(id, 'varianza-dati');
  const { nodi } = await caricaGrafo(corso.schedeProgramma, scheda);
  const righe = indicizzaRighe(nodi);
  const { centro, prima, dopo } = righe.get(id);
  assert.equal(centro.id, id);
  assert.deepEqual(prima.map(n => n.id), ['media-dati']);
  assert.ok(dopo.some(n => n.id === 'deviazione-standard'));
  assert.ok(!dopo.some(n => n.id === 'varianza-frequenze'));
  assert.ok(righe.get(prima[0].id).dopo.includes(centro));
});
