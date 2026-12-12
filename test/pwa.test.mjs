import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const base = new URL('https://example.test/Companion-ProbStatPoliBA/');
const leggi = (nome, encoding) => readFile(new URL(`../${nome}`, import.meta.url), encoding);

test('la PWA ha un unico avvio senza classe, uno scope relativo e icone installabili', async () => {
  const html = await leggi('index.html', 'utf8');
  const href = html.match(/rel="manifest" href="([^"]+)"/)?.[1];
  assert.equal(href, './manifest.webmanifest');
  const manifesto = JSON.parse(await leggi(href, 'utf8'));
  for (const campo of ['id', 'start_url', 'scope']) assert.equal(new URL(manifesto[campo], base).href, base.href);
  assert.equal(manifesto.display, 'standalone');
  for (const lato of [192, 512]) {
    const icona = manifesto.icons.find(({ sizes }) => sizes === `${lato}x${lato}`);
    assert.ok(icona.purpose.split(' ').includes('any'));
    await verificaPng(icona.src, lato);
  }
  await verificaPng(html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1], 180);
  const script = html.match(/src="([^"]+installa\.mjs)"/)[1];
  const registra = (await leggi(script, 'utf8')).match(/register\(new URL\('([^']+)'/)[1];
  assert.equal(new URL(registra, new URL(script, base)).href, `${base}service-worker.js`);
});

async function verificaPng(path, lato) {
  const dati = await leggi(path);
  assert.equal(dati.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(dati.readUInt32BE(16), lato);
  assert.equal(dati.readUInt32BE(20), lato);
}

test('il service worker serve la home solo dalla rete e non intercetta i dati del corso', async () => {
  let gestore;
  let offline = false;
  const richieste = [];
  const rispostaRete = new Response('Home dalla rete');
  runInNewContext(await leggi('service-worker.js', 'utf8'), {
    URL, Response,
    self: { registration: { scope: base.href }, addEventListener(tipo, fn) { if (tipo === 'fetch') gestore = fn; } },
    async fetch(richiesta, opzioni) {
      richieste.push([richiesta.url, opzioni.cache]);
      if (offline) throw new Error('Offline');
      return rispostaRete;
    },
  });
  function naviga(path, mode = 'navigate') {
    let esito;
    gestore({ request: { url: new URL(path, base).href, method: 'GET', mode }, respondWith(r) { esito = r; } });
    return esito;
  }
  assert.equal(await naviga('?classe=a-k'), rispostaRete);
  assert.equal(naviga('A-K/'), undefined);
  assert.equal(naviga('docente/'), undefined);
  for (const dato of ['contenuti/esami.json', 'contenuti/lezioni-l-z.md', 'contenuti/schede/campione.md']) {
    assert.equal(naviga(dato, 'cors'), undefined);
  }
  offline = true;
  const errore = await naviga('');
  assert.equal(errore.status, 503);
  assert.equal(errore.headers.get('Cache-Control'), 'no-store');
  assert.match(await errore.text(), /Connessione necessaria/);
  assert.deepEqual(richieste, [[`${base}?classe=a-k`, 'no-store'], [base.href, 'no-store']]);
});
