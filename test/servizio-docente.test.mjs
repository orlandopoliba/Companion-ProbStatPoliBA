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

function simula({ utente = 79985574, scrittura = 200, redirectOAuth = false, esitoRef = 200 } = {}) {
  const sessioni = new Map();
  const chiamate = [];
  const lettureModelli = [];
  const modelli = new Map([['a-k', btoa('modello sintetico A-K')], ['l-z', btoa('modello sintetico L-Z')]]);
  const registri = new Map([
    ['a-k', { sha: shaIniziale, versione: markdownIniziale }],
    ['l-z', { sha: 'd'.repeat(40), versione: `# Lezioni L-Z\n\n${markdownIniziale}` }],
  ]);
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
                if (query === 'SELECT base64 FROM modelli_esse3 WHERE classe = ?') {
                  lettureModelli.push(chiave);
                  return modelli.has(chiave) ? { base64: modelli.get(chiave) } : null;
                }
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
    const git = api.replace(/contents\/$/, 'git/');
    const head = 'e'.repeat(40);
    if (indirizzo === `${git}ref/heads/main`) return Response.json({ object: { sha: head } });
    if (indirizzo === `${git}commits/${head}`) return Response.json({ tree: { sha: 'f'.repeat(40) } });
    if (indirizzo === `${git}trees`) return Response.json({ sha: '9'.repeat(40) });
    if (indirizzo === `${git}commits` && opzioni.method === 'POST') return Response.json({ sha: commit });
    if (indirizzo === `${git}refs/heads/main` && opzioni.method === 'PATCH') return Response.json({}, { status: esitoRef });
    if ([`${api}contenuti/programma.md?ref=main`, `${api}contenuti/programma.md?ref=${head}`].includes(indirizzo)) {
      return datiFile('- [Media](schede/media.md)\n- [Mediana](schede/mediana.md)\n', shaIniziale);
    }
    for (const [id, registro] of registri) {
      const file = `${api}contenuti/lezioni-${id}.md`;
      if (indirizzo === `${file}?ref=main` || indirizzo === `${file}?ref=${head}`) return datiFile(registro.versione, registro.sha);
      if (indirizzo !== file || opzioni.method !== 'PUT') continue;
      if (scrittura !== 200) return new Response(null, { status: scrittura });
      const body = JSON.parse(opzioni.body);
      assert.equal(body.branch, 'main');
      assert.equal(body.sha, registro.sha);
      registro.sha = shaNuova;
      registro.versione = Buffer.from(body.content, 'base64').toString('utf8');
      return Response.json({ commit: { sha: commit }, content: { sha: registro.sha } });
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
  const pubblica = (credenziale, dati, da = origine, query = '?classe=a-k') => richiesta(`/api/pubblica${query}`, {
    method: 'POST', headers: { Cookie: credenziale, Origin: da, 'Content-Type': 'application/json' }, body: JSON.stringify(dati),
  });
  const pubblicaComune = (credenziale, dati) => richiesta('/api/pubblica-comune', {
    method: 'POST', headers: { Cookie: credenziale, Origin: origine, 'Content-Type': 'application/json' }, body: JSON.stringify(dati),
  });
  return { richiesta, accesso, pubblica, pubblicaComune, chiamate, sessioni, lettureModelli, modelli, scadi() { tempo += 3_600_001; }, cambiaSha() { registri.get('a-k').sha = shaNuova; } };
}

test('l’account del docente può accedere e pubblicare soltanto la checklist su main', async () => {
  const prova = simula();
  const { callback, cookieSessione, credenziale } = await prova.accesso();
  assert.equal(callback.headers.get('Location'), '/docente/');
  assert.match(cookieSessione, /Secure; HttpOnly; SameSite=Lax/);
  assert.doesNotMatch(cookieSessione, new RegExp(token));
  assert.equal(prova.sessioni.size, 1);
  assert.ok(!prova.sessioni.has(credenziale.split('=')[1]));

  const headers = { Cookie: credenziale };
  assert.equal((await prova.richiesta('/api/sessione', { headers })).status, 200);
  const risposta = await prova.richiesta('/api/bozza?classe=a-k', { headers });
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
  assert.equal(commitFatto.indirizzo, `${api}contenuti/lezioni-a-k.md`);
  assert.equal(Buffer.from(JSON.parse(commitFatto.opzioni.body).content, 'base64').toString(), markdownNuovo);
  const lz = await (await prova.richiesta('/api/bozza?classe=l-z', { headers })).json();
  assert.match(lz.lezioni, /prevista/);
  assert.notEqual(lz.sha, shaIniziale);
  assert.equal((await prova.pubblica(credenziale, { markdown: markdownNuovo, sha: shaNuova }, origine, '?classe=l-z')).status, 409);
  assert.equal((await prova.pubblica(credenziale, { markdown: markdownNuovo, sha: lz.sha }, origine, '?classe=l-z')).status, 200);
  assert.equal(prova.chiamate.filter(({ opzioni }) => opzioni.method === 'PUT').at(-1).indirizzo, `${api}contenuti/lezioni-l-z.md`);
});

test('i modelli Esse3 sono privati e selezionati solo in base alla classe autenticata', async () => {
  const prova = simula();
  assert.equal((await prova.richiesta('/api/modello-esse3?classe=a-k')).status, 401);
  assert.deepEqual(prova.lettureModelli, []);
  const { credenziale } = await prova.accesso();
  const headers = { Cookie: credenziale };
  for (const id of ['a-k', 'l-z']) {
    const risposta = await prova.richiesta(`/api/modello-esse3?classe=${id}`, { headers });
    assert.equal(risposta.status, 200);
    assert.equal(risposta.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await risposta.json(), { modello: prova.modelli.get(id) });
  }
  assert.equal((await prova.richiesta('/api/modello-esse3?classe=altro', { headers })).status, 400);
  assert.deepEqual(prova.lettureModelli, ['a-k', 'l-z']);
  prova.modelli.delete('a-k');
  assert.equal((await prova.richiesta('/api/modello-esse3?classe=a-k', { headers })).status, 503);
});

test('senza una classe valida ed esplicita non si accede a nessun registro', async () => {
  const prova = simula();
  const { credenziale } = await prova.accesso();
  const chiamateLogin = prova.chiamate.length;
  for (const query of ['', '?classe=altro', '?classe=a-k&classe=l-z']) {
    assert.equal((await prova.richiesta(`/api/bozza${query}`, { headers: { Cookie: credenziale } })).status, 400);
    assert.equal((await prova.pubblica(credenziale, { markdown: markdownNuovo, sha: shaIniziale }, origine, query)).status, 400);
  }
  assert.equal(prova.chiamate.length, chiamateLogin);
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

const modificaComune = {
  programma: shaIniziale,
  destinazioni: { 'a-k': { indice: 0, sha: shaIniziale }, 'l-z': { indice: 'nuova', sha: 'd'.repeat(40) } },
  operazioni: [{ tipo: 'argomento', id: 'mediana', azione: 'aggiungi' }],
};

test('la pianificazione comune pubblica entrambi i registri con un unico avanzamento non forzato', async () => {
  const prova = simula();
  assert.equal((await prova.richiesta('/api/bozza-comune')).status, 401);
  const { credenziale } = await prova.accesso();
  const foto = await prova.richiesta('/api/bozza-comune', { headers: { Cookie: credenziale } });
  assert.equal(foto.status, 200);
  const dati = await foto.json();
  assert.equal(dati.registri['l-z'].sha, 'd'.repeat(40));
  assert.equal((await prova.pubblicaComune(credenziale, modificaComune)).status, 200);
  const scritture = prova.chiamate.filter(({ opzioni }) => ['POST', 'PATCH'].includes(opzioni.method) && opzioni.headers.Authorization);
  assert.deepEqual(scritture.map(({ indirizzo }) => indirizzo.split('/git/')[1]), ['trees', 'commits', 'refs/heads/main']);
  const { tree } = JSON.parse(scritture[0].opzioni.body);
  assert.deepEqual(tree.map(({ path }) => path), ['contenuti/lezioni-a-k.md', 'contenuti/lezioni-l-z.md']);
  assert.match(tree[0].content, /Lezione 1.*Media.*Mediana/s);
  assert.match(tree[1].content, /Lezione 2 \| prevista.*Mediana/s);
  assert.deepEqual(JSON.parse(scritture[1].opzioni.body).parents, ['e'.repeat(40)]);
  assert.deepEqual(JSON.parse(scritture[2].opzioni.body), { sha: commit, force: false });
});

test('Gestisci esclude il registro senza lezione selezionata e rifiuta destinazioni vuote', async () => {
  for (const id of ['a-k', 'l-z']) {
    const prova = simula();
    const { credenziale } = await prova.accesso();
    const dati = { programma: shaIniziale, destinazioni: {} };
    assert.equal((await prova.pubblicaComune(credenziale, dati)).status, 400);
    dati.destinazioni[id] = { ...modificaComune.destinazioni[id], operazioni: modificaComune.operazioni };
    assert.equal((await prova.pubblicaComune(credenziale, dati)).status, 200);
    const creazione = prova.chiamate.find(({ indirizzo }) => indirizzo.endsWith('/git/trees'));
    assert.deepEqual(JSON.parse(creazione.opzioni.body).tree.map(({ path }) => path), [`contenuti/lezioni-${id}.md`]);
  }
});

test('il commit comune include solo i registri che cambiano', async () => {
  const prova = simula();
  const { credenziale } = await prova.accesso();
  const dati = { ...modificaComune, operazioni: [{ tipo: 'argomento', id: 'media', azione: 'aggiungi' }] };
  assert.equal((await prova.pubblicaComune(credenziale, dati)).status, 200);
  const creazione = prova.chiamate.find(({ indirizzo }) => indirizzo.endsWith('/git/trees'));
  assert.deepEqual(JSON.parse(creazione.opzioni.body).tree.map(({ path }) => path), ['contenuti/lezioni-l-z.md']);
});

test('le spunte per classe inviano modifiche distinte e possono lasciare un registro invariato', async () => {
  const prova = simula();
  const { credenziale } = await prova.accesso();
  const dati = {
    programma: shaIniziale,
    destinazioni: {
      'a-k': { indice: 0, sha: shaIniziale, operazioni: [] },
      'l-z': { indice: 0, sha: 'd'.repeat(40), operazioni: [
        { tipo: 'argomento', id: 'media', azione: 'rimuovi' },
        { tipo: 'argomento', id: 'mediana', azione: 'aggiungi' },
      ] },
    },
  };
  assert.equal((await prova.pubblicaComune(credenziale, dati)).status, 200);
  const creazione = prova.chiamate.find(({ indirizzo }) => indirizzo.endsWith('/git/trees'));
  const { tree } = JSON.parse(creazione.opzioni.body);
  assert.deepEqual(tree.map(({ path }) => path), ['contenuti/lezioni-l-z.md']);
  assert.match(tree[0].content, /\[Mediana\]/);
  assert.doesNotMatch(tree[0].content, /\[Media\]/);
});

test('la pianificazione comune non aggiorna main con uno SHA superato o se il ramo avanza durante il commit', async () => {
  const prova = simula({ esitoRef: 422 });
  const { credenziale } = await prova.accesso();
  const dati = structuredClone(modificaComune);
  dati.destinazioni['l-z'].sha = shaIniziale;
  assert.equal((await prova.pubblicaComune(credenziale, dati)).status, 409);
  assert.ok(!prova.chiamate.some(({ indirizzo }) => indirizzo.endsWith('/git/trees')));
  assert.equal((await prova.pubblicaComune(credenziale, modificaComune)).status, 409);
  assert.equal(prova.chiamate.filter(({ opzioni }) => opzioni.method === 'PATCH').length, 1);
  assert.ok(!prova.chiamate.some(({ opzioni }) => opzioni.method === 'PUT'));
});
