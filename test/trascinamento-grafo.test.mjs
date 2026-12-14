import test from 'node:test';
import assert from 'node:assert/strict';
import { abilitaTrascinamento } from '../src/trascinamento-grafo.mjs';

function prepara() {
  const eventi = {};
  const scelte = [];
  function nodo(id, left, top) {
    const classi = new Set();
    return {
      dataset: { id }, style: {},
      classList: { add: c => classi.add(c), remove: c => classi.delete(c), contains: c => classi.has(c) },
      getBoundingClientRect: () => ({ left, top, width: 100, height: 60 }),
      setPointerCapture() {},
    };
  }
  const centro = nodo('varianza', 100, 150);
  const prima = nodo('media', 100, 0);
  const dopo = nodo('deviazione', 200, 300);
  const albero = nodo('grafo', 0, 0);
  const secondoVicino = nodo('media-pesata', 250, 150);
  albero.querySelectorAll = () => albero.classList.contains('panoramica')
    ? [prima, dopo, secondoVicino] : [prima, dopo];
  albero.addEventListener = (tipo, fn) => { eventi[tipo] = fn; };
  albero.animate = () => ({ cancel() {} });
  const livelli = [];
  abilitaTrascinamento(albero, centro, id => scelte.push(id), livello => livelli.push(livello));
  function invia(tipo, x = 0, y = 0, opzioni = {}) {
    let bloccato = false;
    eventi[tipo]({ type: tipo, pointerId: 1, target: centro, isPrimary: true, button: 0, detail: 1,
      clientX: x, clientY: y, preventDefault() { bloccato = true; }, stopPropagation() {}, ...opzioni });
    return bloccato;
  }
  invia('pointerdown');
  return { albero, scelte, livelli, invia, prima, dopo, secondoVicino };
}

test('il trascinamento segue i due assi ed evidenzia solo la candidata più vicina', () => {
  const { prima, dopo, invia, scelte, albero } = prepara();
  invia('pointermove', 10, 110);
  assert.ok(prima.classList.contains('candidata'));
  invia('pointermove', -90, -110);
  assert.equal(albero.style.transform, 'translate(-90px, -110px)');
  assert.ok(!prima.classList.contains('candidata'));
  assert.ok(dopo.classList.contains('candidata'));
  invia('pointerup', -90, -110);
  assert.deepEqual(scelte, ['deviazione']);
  assert.ok(invia('click'));
  assert.ok(!invia('click', 0, 0, { detail: 0 }));
});

test('il pinch cambia livello una sola volta e non attiva la card', () => {
  const { invia, albero, livelli, scelte } = prepara();
  const secondo = { pointerId: 2, isPrimary: false };
  invia('pointerdown', 100, 0, secondo);
  invia('pointermove', 70, 0, secondo);
  invia('pointerup', 70, 0, secondo);
  invia('pointerup');
  assert.deepEqual(livelli, [true]);
  assert.ok(invia('click'));
  albero.classList.add('panoramica');
  invia('pointerdown');
  invia('pointerdown', 100, 0, secondo);
  invia('pointermove', 135, 0, secondo);
  invia('pointerup');
  invia('pointerup', 135, 0, secondo);
  assert.deepEqual(livelli, [true, false]);
  assert.deepEqual(scelte, []);
});

test('in panoramica evidenzia e aggancia anche un secondo vicino senza cambiare zoom', () => {
  const { invia, albero, scelte, livelli, secondoVicino } = prepara();
  invia('pointerup');
  albero.classList.add('panoramica');
  invia('pointerdown');
  invia('pointermove', -135, 10);
  assert.ok(secondoVicino.classList.contains('candidata'));
  invia('pointerup', -135, 10);
  assert.ok(!secondoVicino.classList.contains('candidata'));
  assert.deepEqual(scelte, ['media-pesata']);
  assert.deepEqual(livelli, []);
  assert.ok(invia('click'));
});

test('un tocco poco preciso resta un click', () => {
  const { invia, scelte } = prepara();
  invia('pointerup', 3, 5);
  assert.ok(!invia('click'));
  assert.deepEqual(scelte, []);
});

test('rilascio vicino al centro o gesto interrotto: ritorno senza cambio di scheda', t => {
  const precedente = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  t.after(() => { globalThis.matchMedia = precedente; });
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    const { invia, scelte, albero } = prepara();
    invia('pointermove', 0, 120);
    invia(tipo, 0, 30);
    assert.equal(albero.style.transform, '');
    assert.deepEqual(scelte, []);
    assert.ok(invia('click'));
  }
});
