import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { leggiCorso, leggiScheda } from '../src/contenuti.mjs';
import { caricaGrafo } from '../src/grafo.mjs';
import { ramiSecondari } from '../src/rami-secondari.mjs';
import { indicizzaRighe } from '../src/grafo-locale.mjs';

const leggi = file => readFile(new URL(`../contenuti/${file}.md`, import.meta.url), 'utf8');
const corso = leggiCorso(await leggi('lezioni-a-k'), await leggi('programma'));
const { nodi, archi } = await caricaGrafo(corso.schedeProgramma, async id => leggiScheda(await leggi(`schede/${id}`)));

const righe = indicizzaRighe(nodi);

function disposizione(id) {
  const { prima, dopo } = righe.get(id);
  const rettangoli = new Map([[id, { left: 150, right: 410, top: 240, bottom: 320 }]]);
  for (const [riga, top] of [[prima, 100], [dopo, 380]]) {
    riga.forEach((n, i) => {
      const left = 200 + (i - (riga.length - 1) / 2) * 180;
      rettangoli.set(n.id, { left, right: left + 160, top, bottom: top + 80 });
    });
  }
  return rettangoli;
}

test('da Dati di un campione: Media riceve il collegamento da Variabili e ha cinque uscite distinte', () => {
  const id = 'dati-campione';
  const rami = ramiSecondari(archi, id, disposizione(id), righe);
  const ingressi = rami.filter(r => r.a === 'media-dati');
  assert.deepEqual(ingressi.map(r => r.da), ['variabili']);
  assert.equal(ingressi[0].sfumatura, undefined);
  const uscite = rami.filter(r => r.da === 'media-dati');
  assert.equal(uscite.length, 5);
  assert.equal(new Set(uscite.map(r => r.d)).size, 5);
  assert.ok(uscite.every(r => r.sfumatura[1] > r.sfumatura[0]));
});

test('ogni anteprima punta verso il lato della card nella schermata successiva', () => {
  for (const { id } of nodi) {
    const pos = disposizione(id);
    for (const { da, a, sfumatura, d } of ramiSecondari(archi, id, pos, righe)) {
      if (!sfumatura) continue;
      const uscita = pos.has(da);
      const origine = uscita ? da : a;
      const destinazione = uscita ? a : da;
      const futura = disposizione(origine);
      const x = r => (r.left + r.right) / 2;
      const lato = Math.sign(x(futura.get(destinazione)) - x(futura.get(origine)));
      const [inizio, , , , , , fine] = d.match(/-?[\d.]+/g).map(Number);
      const apertura = uscita ? fine - inizio : inizio - fine;
      assert.equal(Math.sign(apertura), lato, `${id}: ${origine} verso ${destinazione}`);
      if (lato) assert.equal(Math.sign((uscita ? inizio : fine) - x(pos.get(origine))), lato);
    }
  }
});

test('ogni arco incidente compare una volta sola; solo i rami esterni sfumano', () => {
  for (const { id } of nodi) {
    const pos = disposizione(id);
    const rami = ramiSecondari(archi, id, pos, righe);
    const attesi = archi.filter(({ da, a }) => da !== id && a !== id && (pos.has(da) || pos.has(a)));
    assert.deepEqual(rami.map(({ da, a }) => ({ da, a })), attesi);
    for (const { da, a, sfumatura, d } of rami) {
      assert.equal(Boolean(sfumatura), !pos.has(da) || !pos.has(a));
      assert.doesNotMatch(d, /NaN|undefined|Infinity/);
    }
  }
});
