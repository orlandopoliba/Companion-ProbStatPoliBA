import test from 'node:test';
import assert from 'node:assert/strict';
import { abilitaSwipeStrumenti } from '../src/swipe-strumenti.mjs';

function prepara(indice = 1) {
  const eventi = new Map();
  const clic = [];
  const voci = ['home', 'schede', 'grafo', 'registro'].map(nome => ({ click: () => clic.push(nome) }));
  const contenuto = { closest: () => null };
  const formula = { closest: () => formula };
  const linkToolbar = { closest: () => null };
  const app = {
    ownerDocument: {
      documentElement: { clientWidth: 400 },
      body: { closest: () => null },
      getSelection: () => null,
      addEventListener: (nome, callback) => eventi.set(nome, callback),
    },
    getAttribute: () => 'false',
    contains: bersaglio => [contenuto, formula].includes(bersaglio),
  };
  const toolbar = {
    getClientRects: () => [1],
    querySelector: () => voci[indice],
    querySelectorAll: () => voci,
    contains: bersaglio => bersaglio === linkToolbar,
  };
  abilitaSwipeStrumenti(app, toolbar);
  const tocco = (clientX, clientY = 100, identifier = 1) => ({ clientX, clientY, identifier });
  const invia = (nome, tocchi, target = contenuto) => eventi.get(nome)({
    target, touches: nome === 'touchend' ? [] : tocchi, changedTouches: tocchi,
  });
  const swipe = (da, a, target) => {
    invia('touchstart', [da], target);
    invia('touchend', [a], target);
  };
  return { clic, invia, swipe, tocco, formula, linkToolbar, toolbar, app };
}

test('lo swipe usa l’ordine della toolbar da entrambe le superfici', () => {
  const { clic, swipe, tocco, linkToolbar } = prepara();
  swipe(tocco(200), tocco(110));
  swipe(tocco(200), tocco(290), linkToolbar);
  assert.deepEqual(clic, ['grafo', 'home']);
});

test('lo swipe parte anche dallo spazio vuoto accanto o sotto una scheda breve', () => {
  const { clic, swipe, tocco, app } = prepara();
  swipe(tocco(200), tocco(110), app.ownerDocument.body);
  assert.deepEqual(clic, ['grafo']);
});

test('lo swipe non passa dall’ultimo strumento al primo o viceversa', () => {
  const primo = prepara(0);
  primo.swipe(primo.tocco(200), primo.tocco(290));
  const ultimo = prepara(3);
  ultimo.swipe(ultimo.tocco(200), ultimo.tocco(110));
  assert.deepEqual([...primo.clic, ...ultimo.clic], []);
});

test('gesti brevi o diagonali, bordi e aree a scorrimento orizzontale non navigano', () => {
  const { clic, swipe, tocco, formula } = prepara();
  swipe(tocco(200), tocco(150));
  swipe(tocco(200), tocco(120, 180));
  swipe(tocco(10), tocco(150));
  swipe(tocco(200), tocco(110), formula);
  assert.deepEqual(clic, []);
});

test('scroll verticale, multitocco e touchcancel interrompono il gesto', () => {
  const { clic, invia, tocco } = prepara();
  invia('touchstart', [tocco(200)]);
  invia('touchmove', [tocco(195, 130)]);
  invia('touchend', [tocco(110, 130)]);
  invia('touchstart', [tocco(200)]);
  invia('touchstart', [tocco(200), tocco(240, 100, 2)]);
  invia('touchend', [tocco(110)]);
  invia('touchstart', [tocco(200)]);
  invia('touchcancel', []);
  invia('touchend', [tocco(110)]);
  assert.deepEqual(clic, []);
});

test('lo swipe resta inattivo senza uno strumento attivo o con toolbar nascosta o app in caricamento', () => {
  const senzaVoce = prepara(-1);
  senzaVoce.swipe(senzaVoce.tocco(200), senzaVoce.tocco(110));
  const nascosta = prepara();
  nascosta.toolbar.getClientRects = () => [];
  nascosta.swipe(nascosta.tocco(200), nascosta.tocco(110));
  const occupata = prepara();
  occupata.app.getAttribute = () => 'true';
  occupata.swipe(occupata.tocco(200), occupata.tocco(110));
  assert.deepEqual([...senzaVoce.clic, ...nascosta.clic, ...occupata.clic], []);
});
