import assert from 'node:assert/strict';
import test from 'node:test';
import { creaWorker } from '../servizio-docente/worker.mjs';

const origine = 'https://docente.example.org';
const api = 'https://api.github.com/repos/orlandopoliba/Companion-ProbStatPoliBA/contents/';
const shaIniziale = 'a'.repeat(40);
const shaNuova = 'b'.repeat(40);
const commit = 'c'.repeat(40);
const token = 'token-utente-di-test';
const markdownIniziale = '## Lezione 1 | prevista\n- [Media](schede/media.md)\n';
const markdownNuovo = '## Lezione 1 | svolta\n- [Media](schede/media.md)\n';
const datiFile = (testo, sha) => Response.json({ content: btoa(testo), encoding: 'base64', sha });

function simula({ utente = 79985574, scrittura = 200, redirectOAuth = false } = {}) {
  const sessioni = new Map();
  const chiamate = [];
  let sha = shaIniziale;
  let versione = markdownIniziale;
  let tempo = 1700000000000;
  const env = {
    ORIGINE_DOCENTE: origine, GITHUB_REPOSITORY: 'orlandopoliba/Companion-ProbStatPoliBA', GITHUB_DOCENTE_ID: '79985574',
    GITHUB_CLIENT_ID: 'ID-TEST', GITHUB_CLIENT_SECRET: 'segreto-di-test',
    SESSIONI: {
      async batch(statements) { for (const statement of statements) await statement.run(); },
      prepare(query) {
        return {
          bind(chiave, valore, tokenGitHub, scade) {
            return {
              async first() {
                assert.match(query, /^SELECT/);
                const riga = sessioni.get(chiave);
                return riga?.scade > valore ? riga : null;
              },
              async run() {
                if (query.startsWith('INSERT')) sessioni.set(chiave, { utente: valore, token: tokenGitHub, scade });
                else if (query.includes('scade <=')) {
                  for (const [id, riga] of sessioni) if (riga.scade <= chiave || id === valore) sessioni.delete(id);
                } else sessioni.delete(chiave);
              },
            };
          },
        };
      },
    },
  };
  async function rete(url, opzioni) {
    const indirizzo = url.toString();
    chiamate.push({ indirizzo, opzioni });
    assert.equal(opzioni.redirect, 'manual');
    if (indirizzo === 'https://github.com/login/oauth/access_token') {
      if (redirectOAuth) return Response.redirect('https://altro.example/');
      assert.equal(opzioni.body.get('client_secret'), env.GITHUB_CLIENT_SECRET);
      assert.ok(opzioni.body.get('code_verifier'));
      return Response.json({ access_token: token, expires_in: 7200 });
    }
    assert.equal(opzioni.headers.Authorization, `Bearer ${token}`);
    if (indirizzo === 'https://api.github.com/user') return Response.json({ id: utente });
    if (indirizzo === `${api}contenuti/lezioni.md?ref=main`) return datiFile(versione, sha);
    if (indirizzo === `${api}contenuti/programma.md?ref=main`) return datiFile('- [Media](schede/media.md)\n', shaIniziale);
    if (indirizzo === `${api}contenuti/lezioni.md` && opzioni.method === 'PUT') {
      if (scrittura !== 200) return new Response(null, { status: scrittura });
      const body = JSON.parse(opzioni.body);
      assert.equal(body.branch, 'main');
      assert.equal(body.sha, sha);
      sha = shaNuova;
      versione = Buffer.from(body.content, 'base64').toString('utf8');
      return Response.json({ commit: { sha: commit }, content: { sha } });
    }
    assert.fail(`Chiamata inattesa: ${indirizzo}`);
  }
  const worker = creaWorker({ rete, ora: () => tempo });
  function richiesta(percorso, opzioni) {
    return worker.fetch(new Request(`${origine}${percorso}`, opzioni), env);
  }
  async function accesso({ stateErrato = false } = {}) {
    const login = await richiesta('/auth/github');
    const url = new URL(login.headers.get('Location'));
    assert.equal(url.origin, 'https://github.com');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    const stato = stateErrato ? 'stato-errato' : url.searchParams.get('state');
    const cookieLogin = login.headers.getSetCookie()[0].split(';')[0];
    const callback = await richiesta(`/auth/github/callback?code=codice-test&state=${stato}`, { headers: { Cookie: cookieLogin } });
    const cookieSessione = callback.headers.getSetCookie().find(c => c.startsWith('__Host-companion-docente='));
    return { callback, cookieSessione, credenziale: cookieSessione?.split(';')[0] };
  }
  const pubblica = (credenziale, dati, da = origine) => richiesta('/api/pubblica', {
    method: 'POST', headers: { Cookie: credenziale, Origin: da, 'Content-Type': 'application/json' }, body: JSON.stringify(dati),
  });
  return { richiesta, accesso, pubblica, chiamate, sessioni, scadi() { tempo += 3_600_001; }, cambiaSha() { sha = shaNuova; } };
}

test('l’account del docente può accedere e pubblicare soltanto la checklist su main', async () => {
  const prova = simula();
  const { callback, cookieSessione, credenziale } = await prova.accesso();
  assert.equal(callback.headers.get('Location'), '/docente/');
  assert.match(cookieSessione, /Secure; HttpOnly; SameSite=Lax/);
  assert.doesNotMatch(cookieSessione, new RegExp(token));
  assert.equal(prova.sessioni.size, 1);
  assert.ok(!prova.sessioni.has(credenziale.split('=')[1]));

  const risposta = await prova.richiesta('/api/bozza', { headers: { Cookie: credenziale } });
  assert.equal(risposta.headers.get('Cache-Control'), 'no-store');
  const testo = await risposta.text();
  assert.doesNotMatch(testo, new RegExp(token));
  assert.equal(JSON.parse(testo).sha, shaIniziale);

  const aggiornata = await prova.pubblica(credenziale, {
    markdown: markdownNuovo, sha: shaIniziale, path: 'contenuti/esami.json', branch: 'altro',
  });
  assert.equal(aggiornata.status, 200);
  assert.deepEqual(await aggiornata.json(), { commit, sha: shaNuova, url: `https://github.com/orlandopoliba/Companion-ProbStatPoliBA/commit/${commit}` });
  const [commitFatto] = prova.chiamate.filter(({ opzioni }) => opzioni.method === 'PUT');
  assert.equal(commitFatto.indirizzo, `${api}contenuti/lezioni.md`);
  assert.equal(Buffer.from(JSON.parse(commitFatto.opzioni.body).content, 'base64').toString(), markdownNuovo);
});

test('uno stato OAuth errato e un account non autorizzato non creano sessioni', async () => {
  const errata = simula();
  assert.match((await errata.accesso({ stateErrato: true })).callback.headers.get('Location'), /non-valido/);
  assert.equal(errata.chiamate.length, 0);
  const studente = simula({ utente: 12345 });
  const { callback, credenziale } = await studente.accesso();
  assert.match(callback.headers.get('Location'), /non-autorizzato/);
  assert.equal(credenziale, undefined);
  assert.equal(studente.sessioni.size, 0);
  const negata = await studente.pubblica('', { markdown: markdownNuovo, sha: shaIniziale });
  assert.equal(negata.status, 401);
  assert.ok(!studente.chiamate.some(({ opzioni }) => opzioni.method === 'PUT'));
});

test('un redirect da GitHub non viene seguito e il login si ferma', async () => {
  const prova = simula({ redirectOAuth: true });
  const { callback, credenziale } = await prova.accesso();
  assert.match(callback.headers.get('Location'), /accesso=github/);
  assert.equal(credenziale, undefined);
  assert.equal(prova.sessioni.size, 0);
  assert.equal(prova.chiamate.length, 1);
});

test('origine estranea, sessione scaduta o logout impediscono la pubblicazione', async () => {
  const prova = simula();
  const { credenziale } = await prova.accesso();
  const dati = { markdown: markdownNuovo, sha: shaIniziale };
  assert.equal((await prova.pubblica(credenziale, dati, 'https://altro.example')).status, 403);
  const logout = await prova.richiesta('/api/esci', { method: 'POST', headers: { Origin: origine, Cookie: credenziale } });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.equal((await prova.pubblica(credenziale, dati)).status, 401);
  const nuova = await prova.accesso();
  prova.scadi();
  assert.equal((await prova.pubblica(nuova.credenziale, dati)).status, 401);
  assert.ok(!prova.chiamate.some(({ opzioni }) => opzioni.method === 'PUT'));
});

test('uno SHA superato o una checklist non valida non generano commit', async () => {
  const prova = simula();
  const { credenziale } = await prova.accesso();
  const nonValida = await prova.pubblica(credenziale, { markdown: 'Testo non valido', sha: shaIniziale });
  assert.equal(nonValida.status, 422);
  prova.cambiaSha();
  const conflitto = await prova.pubblica(credenziale, { markdown: markdownNuovo, sha: shaIniziale });
  assert.equal(conflitto.status, 409);
  assert.ok(!prova.chiamate.some(({ opzioni }) => opzioni.method === 'PUT'));
});

test('il conflitto segnalato da GitHub durante il commit viene restituito senza tentare una sovrascrittura', async () => {
  const prova = simula({ scrittura: 409 });
  const { credenziale } = await prova.accesso();
  const conflitto = await prova.pubblica(credenziale, { markdown: markdownNuovo, sha: shaIniziale });
  assert.equal(conflitto.status, 409);
  assert.equal(prova.chiamate.filter(({ opzioni }) => opzioni.method === 'PUT').length, 1);
});
