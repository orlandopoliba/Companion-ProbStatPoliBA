import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { classi, leggiClasse } from '../src/classi.mjs';
import { leggiCorso } from '../src/contenuti.mjs';
import { argomentiConsultabili } from '../src/consultazione.mjs';
import { registroStudenti } from '../src/registro.mjs';

const leggi = nome => readFile(new URL(`../contenuti/${nome}`, import.meta.url), 'utf8');

test('la classe proviene solo da un valore esplicito riconosciuto nel link', () => {
  assert.equal(leggiClasse('?classe=a-k').nome, 'A-K');
  assert.equal(leggiClasse('?classe=l-z').nome, 'L-Z');
  for (const ricerca of ['', '?classe=', '?classe=altro', '?classe=../lezioni', '?classe=a-k&classe=l-z']) {
    assert.equal(leggiClasse(ricerca), undefined);
  }
});

test('i link brevi condivisibili rimandano alla classe giusta anche sotto il percorso di GitHub Pages', async () => {
  for (const classe of classi) {
    const pagina = await readFile(new URL(`../${classe.nome}/index.html`, import.meta.url), 'utf8');
    const destinazione = pagina.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1];
    assert.ok(destinazione);
    assert.ok(pagina.includes(`href="${destinazione}"`));
    const url = new URL(destinazione, `https://example.test/Companion-ProbStatPoliBA/${classe.nome}/`);
    assert.equal(url.pathname, '/Companion-ProbStatPoliBA/');
    assert.equal(leggiClasse(url.search), classe);
  }
});

test('ogni classe ha una checklist distinta, leggibile con lo stesso programma', async () => {
  const programma = await leggi('programma.md');
  assert.equal(new Set(classi.map(({ registro }) => registro)).size, 2);
  for (const { nome, registro } of classi) {
    assert.notEqual(registro, 'lezioni.md');
    const corso = leggiCorso(await leggi(registro), programma);
    assert.equal(corso.titoloChecklist, `Lezioni ${nome}`);
    assert.ok(corso.programma.size > 0);
  }
});

test('lo stesso argomento può essere svolto in A-K e ancora previsto in L-Z', () => {
  const programma = '- [Campione](schede/campione.md)';
  const corsi = classi.map(({ id, nome }) => leggiCorso(
    `# Lezioni ${nome}\n## Lezione 1 | ${id === 'a-k' ? 'svolta | 2027-01-21' : 'prevista'}\n${programma}`,
    programma,
  ));
  const [ak, lz] = corsi;
  assert.equal(registroStudenti(ak.lezioni)[0].data, '2027-01-21');
  assert.deepEqual(registroStudenti(lz.lezioni), []);
  assert.equal(argomentiConsultabili(ak, false).has('campione'), true);
  assert.equal(argomentiConsultabili(lz, false).has('campione'), false);
  assert.equal(argomentiConsultabili(lz, true).has('campione'), true);
});
