import { leggiCorso } from '../src/contenuti.mjs';
import { classi, leggiClasse } from '../src/classi.mjs';
import { preparaPianoComune } from '../src/pianificazione-comune.mjs';

const GITHUB = 'https://github.com';
const API = 'https://api.github.com';
function classeRichiesta(url) {
  const classe = leggiClasse(url.search);
  if (!classe) throw new ErroreHTTP(400, 'Scegli una classe: A-K o L-Z.');
  return classe;
}
const FILE_PROGRAMMA = 'contenuti/programma.md';
const RAMO = 'main';
const COOKIE_LOGIN = '__Host-companion-oauth';
const COOKIE_SESSIONE = '__Host-companion-docente';
const LIMITE_FILE = 256 * 1024;
const UTF8 = new TextEncoder();
const SHA = /^[a-f0-9]{40}$/;
const SEGRETO = /^[A-Za-z0-9_-]{43}$/;

class ErroreHTTP extends Error {
  constructor(stato, messaggio) {
    super(messaggio);
    this.stato = stato;
  }
}

function json(dati, status = 200, headers = {}) {
  return Response.json(dati, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function vaiA(location, cookies = []) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

function cookie(nome, valore, durata) {
  return `${nome}=${valore}; Path=/; Max-Age=${durata}; Secure; HttpOnly; SameSite=Lax`;
}

function leggiCookie(richiesta, nome) {
  const prefisso = `${nome}=`;
  return richiesta.headers.get('Cookie')?.split(';').map(parte => parte.trim())
    .find(parte => parte.startsWith(prefisso))?.slice(prefisso.length);
}

function base64(bytes) {
  let testo = '';
  for (let indice = 0; indice < bytes.length; indice += 8192) {
    testo += String.fromCharCode(...bytes.subarray(indice, indice + 8192));
  }
  return btoa(testo);
}

function base64url(bytes) {
  return base64(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function casuale() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function impronta(valore) {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', UTF8.encode(valore))));
}

function verificaConfigurazione(env) {
  if (!env.ORIGINE_DOCENTE?.startsWith('https://') || !/^[^/]+\/[^/]+$/.test(env.GITHUB_REPOSITORY ?? '') ||
      !/^\d+$/.test(env.GITHUB_DOCENTE_ID ?? '') || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.SESSIONI) {
    throw new ErroreHTTP(503, 'Il servizio docente non è ancora configurato.');
  }
}

export function creaWorker({ rete = (...args) => fetch(...args), ora = () => Date.now() } = {}) {
  const secondi = () => Math.floor(ora() / 1000);

  function richiestaGitHub(percorso, token, opzioni = {}) {
    return rete(new URL(percorso, API), {
      ...opzioni,
      // Non inoltrare token o credenziali se il server risponde con un redirect.
      redirect: 'manual',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'Companion-ProbStat-Docente',
        'X-GitHub-Api-Version': '2022-11-28',
        ...opzioni.headers,
      },
    });
  }

  function percorsoFile(env, file) {
    return `/repos/${env.GITHUB_REPOSITORY}/contents/${file}`;
  }

  async function leggiFile(env, token, file, ref = RAMO) {
    const risposta = await richiestaGitHub(`${percorsoFile(env, file)}?ref=${ref}`, token);
    if (risposta.status === 401) throw new ErroreHTTP(401, 'Accedi di nuovo con GitHub.');
    if (!risposta.ok) throw new ErroreHTTP(502, `GitHub non ha restituito ${file} (HTTP ${risposta.status}).`);
    const dati = await risposta.json();
    if (dati.encoding !== 'base64' || typeof dati.content !== 'string' || !SHA.test(dati.sha)) {
      throw new ErroreHTTP(502, `Formato inatteso da GitHub per ${file}.`);
    }
    const bytes = Uint8Array.from(atob(dati.content.replace(/\s/g, '')), carattere => carattere.charCodeAt(0));
    return { testo: new TextDecoder().decode(bytes), sha: dati.sha };
  }

  async function login(env) {
    const state = casuale();
    const verifier = casuale();
    const url = new URL('/login/oauth/authorize', GITHUB);
    url.search = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: `${env.ORIGINE_DOCENTE}/auth/github/callback`,
      state,
      code_challenge: await impronta(verifier),
      code_challenge_method: 'S256',
    });
    return vaiA(url.href, [cookie(COOKIE_LOGIN, `${state}.${verifier}`, 600)]);
  }

  async function callback(richiesta, url, env) {
    const cancellaLogin = cookie(COOKIE_LOGIN, '', 0);
    const fallimento = motivo => vaiA(`/docente/?accesso=${motivo}`, [cancellaLogin]);
    const [state, verifier] = (leggiCookie(richiesta, COOKIE_LOGIN) ?? '').split('.');
    const code = url.searchParams.get('code');
    if (!SEGRETO.test(state ?? '') || !SEGRETO.test(verifier ?? '') || url.searchParams.get('state') !== state || !code) {
      return fallimento('non-valido');
    }

    const risposta = await rete(`${GITHUB}/login/oauth/access_token`, {
      method: 'POST', redirect: 'manual',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
        code, code_verifier: verifier, redirect_uri: `${env.ORIGINE_DOCENTE}/auth/github/callback`,
      }),
    });
    if (!risposta.ok) return fallimento('github');
    const { access_token: token, expires_in: scadenzaToken } = await risposta.json();
    if (typeof token !== 'string' || !token) return fallimento('github');
    const rispostaUtente = await richiestaGitHub('/user', token);
    if (!rispostaUtente.ok) return fallimento('github');
    const { id } = await rispostaUtente.json();
    if (String(id) !== env.GITHUB_DOCENTE_ID) return fallimento('non-autorizzato');

    const durata = Math.min(3600, Number.isInteger(scadenzaToken) ? scadenzaToken : 3600);
    if (durata <= 0) return fallimento('github');
    const idSessione = casuale();
    const adesso = secondi();
    const vecchia = leggiCookie(richiesta, COOKIE_SESSIONE);
    const pulizia = SEGRETO.test(vecchia ?? '')
      ? env.SESSIONI.prepare('DELETE FROM sessioni WHERE scade <= ? OR impronta = ?').bind(adesso, await impronta(vecchia))
      : env.SESSIONI.prepare('DELETE FROM sessioni WHERE scade <= ?').bind(adesso);
    await env.SESSIONI.batch([
      pulizia,
      env.SESSIONI.prepare('INSERT INTO sessioni (impronta, utente, token, scade) VALUES (?, ?, ?, ?)')
        .bind(await impronta(idSessione), String(id), token, adesso + durata),
    ]);
    return vaiA('/docente/', [cancellaLogin, cookie(COOKIE_SESSIONE, idSessione, durata)]);
  }

  async function sessione(richiesta, env) {
    const id = leggiCookie(richiesta, COOKIE_SESSIONE);
    if (!SEGRETO.test(id ?? '')) throw new ErroreHTTP(401, 'Accedi con GitHub per continuare.');
    const chiave = await impronta(id);
    const riga = await env.SESSIONI.prepare('SELECT utente, token FROM sessioni WHERE impronta = ? AND scade > ?')
      .bind(chiave, secondi()).first();
    if (!riga || riga.utente !== env.GITHUB_DOCENTE_ID) throw new ErroreHTTP(401, 'Sessione non valida o scaduta.');
    return { chiave, token: riga.token };
  }

  async function pubblica(richiesta, env, token, classe) {
    const file = `contenuti/${classe.registro}`;
    if (!richiesta.headers.get('Content-Type')?.startsWith('application/json')) {
      throw new ErroreHTTP(415, 'Invia la bozza come JSON.');
    }
    if (Number(richiesta.headers.get('Content-Length')) > LIMITE_FILE * 2) throw new ErroreHTTP(413, 'Bozza troppo grande.');
    let body;
    try { body = await richiesta.json(); }
    catch { throw new ErroreHTTP(400, 'Richiesta non valida.'); }
    const { markdown, sha } = body ?? {};
    if (typeof markdown !== 'string' || !markdown.trim() || typeof sha !== 'string' || !SHA.test(sha)) {
      throw new ErroreHTTP(400, 'Mancano il Markdown o la versione iniziale della checklist.');
    }
    const bytes = UTF8.encode(markdown);
    if (bytes.length > LIMITE_FILE) throw new ErroreHTTP(413, 'Bozza troppo grande.');

    const [attuale, programma] = await Promise.all([
      leggiFile(env, token, file), leggiFile(env, token, FILE_PROGRAMMA),
    ]);
    const conflitto = 'La checklist è cambiata su GitHub. Copia la bozza per non perderla, ricarica e verifica le modifiche.';
    if (attuale.sha !== sha) throw new ErroreHTTP(409, conflitto);
    if (attuale.testo === markdown) throw new ErroreHTTP(400, 'Non ci sono modifiche da pubblicare.');
    try { leggiCorso(markdown, programma.testo); }
    catch (errore) { throw new ErroreHTTP(422, `Checklist non valida: ${errore.message}`); }

    const risposta = await richiestaGitHub(percorsoFile(env, file), token, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `Aggiorna il registro ${classe.nome}`, content: base64(bytes), sha, branch: RAMO }),
    });
    if (risposta.status === 409) throw new ErroreHTTP(409, conflitto);
    if (risposta.status === 401) throw new ErroreHTTP(401, 'Accedi di nuovo con GitHub.');
    if (!risposta.ok) throw new ErroreHTTP(502, `GitHub non ha accettato il commit (HTTP ${risposta.status}).`);
    const dati = await risposta.json();
    if (!SHA.test(dati.commit?.sha ?? '') || !SHA.test(dati.content?.sha ?? '')) {
      throw new ErroreHTTP(502, 'Risposta del commit inattesa: verifica il repository prima di riprovare.');
    }
    const commit = dati.commit.sha;
    return json({ commit, sha: dati.content.sha, url: `${GITHUB}/${env.GITHUB_REPOSITORY}/commit/${commit}` });
  }

  async function git(env, token, path, method = 'GET', body) {
    const risposta = await richiestaGitHub(`/repos/${env.GITHUB_REPOSITORY}/git/${path}`, token, {
      method,
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (risposta.status === 401) throw new ErroreHTTP(401, 'Accedi di nuovo con GitHub.');
    if (method === 'PATCH' && [409, 422].includes(risposta.status)) {
      throw new ErroreHTTP(409, 'GitHub ha rifiutato l’aggiornamento. Verifica lo stato di main e ricarica prima di riprovare.');
    }
    if (!risposta.ok) throw new ErroreHTTP(502, `Operazione GitHub non riuscita (HTTP ${risposta.status}).`);
    return risposta.json();
  }

  function verificaSha(valore) {
    if (typeof valore !== 'string' || !SHA.test(valore)) throw new ErroreHTTP(502, 'Versione inattesa restituita da GitHub.');
    return valore;
  }

  async function fotografiaComune(env, token, selezionate = classi) {
    const ramo = await git(env, token, `ref/heads/${RAMO}`);
    const head = verificaSha(ramo.object?.sha);
    const [programma, ...registri] = await Promise.all([
      leggiFile(env, token, FILE_PROGRAMMA, head),
      ...selezionate.map(({ registro }) => leggiFile(env, token, `contenuti/${registro}`, head)),
    ]);
    return { head, programma, registri };
  }

  async function pubblicaComune(richiesta, env, token) {
    if (!richiesta.headers.get('Content-Type')?.startsWith('application/json')) throw new ErroreHTTP(415, 'Invia le modifiche come JSON.');
    const testo = await richiesta.text();
    if (testo.length > LIMITE_FILE) throw new ErroreHTTP(413, 'Richiesta troppo grande.');
    let body;
    try { body = JSON.parse(testo); }
    catch { throw new ErroreHTTP(400, 'Richiesta non valida.'); }
    const { programma, destinazioni, operazioni } = body ?? {};
    const selezionate = classi.filter(({ id }) => Object.hasOwn(destinazioni ?? {}, id));
    if (!selezionate.length || selezionate.length !== Object.keys(destinazioni).length) {
      throw new ErroreHTTP(400, 'Seleziona almeno una classe valida.');
    }
    const operazioniPerClasse = selezionate.map(({ id }) => destinazioni[id]?.operazioni ?? operazioni);
    if (!selezionate.every(({ id }) => typeof destinazioni[id]?.sha === 'string' && SHA.test(destinazioni[id].sha)) ||
      typeof programma !== 'string' || !SHA.test(programma) || !operazioniPerClasse.every(Array.isArray)) {
      throw new ErroreHTTP(400, 'Mancano le versioni iniziali del programma o dei registri.');
    }
    const foto = await fotografiaComune(env, token, selezionate);
    if (foto.programma.sha !== programma || selezionate.some(({ id }, i) => foto.registri[i].sha !== destinazioni[id].sha)) {
      throw new ErroreHTTP(409, 'Un registro o il programma è cambiato. Ricarica e controlla le destinazioni prima di riprovare.');
    }
    let tree;
    try {
      tree = selezionate.flatMap(({ id, registro }, i) => {
        const corso = leggiCorso(foto.registri[i].testo, foto.programma.testo);
        const { markdown } = preparaPianoComune(corso, destinazioni[id].indice, operazioniPerClasse[i]);
        return markdown === null ? [] : [{ path: `contenuti/${registro}`, mode: '100644', type: 'blob', content: markdown }];
      });
    } catch (errore) {
      throw new ErroreHTTP(422, errore.message);
    }
    if (!tree.length) throw new ErroreHTTP(400, 'Non ci sono modifiche da pubblicare.');
    if (tree.some(voce => UTF8.encode(voce.content).length > LIMITE_FILE)) throw new ErroreHTTP(413, 'Registro troppo grande.');

    const base = await git(env, token, `commits/${foto.head}`);
    const albero = await git(env, token, 'trees', 'POST', { base_tree: verificaSha(base.tree?.sha), tree });
    const commit = await git(env, token, 'commits', 'POST', {
      message: `Pubblica la pianificazione per ${selezionate.map(({ nome }) => nome).join(' e ')}`, tree: verificaSha(albero.sha), parents: [foto.head],
    });
    const sha = verificaSha(commit.sha);
    // Un solo avanzamento non forzato: nessuna classe resta pubblicata da sola se il ramo cambia.
    await git(env, token, `refs/heads/${RAMO}`, 'PATCH', { sha, force: false });
    return json({ commit: sha, url: `${GITHUB}/${env.GITHUB_REPOSITORY}/commit/${sha}` });
  }

  async function gestisci(richiesta, env) {
    const url = new URL(richiesta.url);
    const { pathname, origin } = url;
    if (pathname === '/') return vaiA('https://orlandopoliba.github.io/Companion-ProbStatPoliBA/');
    if (!pathname.startsWith('/api/') && !pathname.startsWith('/auth/')) return env.ASSETS.fetch(richiesta);
    verificaConfigurazione(env);
    if (origin !== env.ORIGINE_DOCENTE) throw new ErroreHTTP(403, 'Origine non autorizzata.');
    if (richiesta.method === 'POST' && richiesta.headers.get('Origin') !== origin) {
      throw new ErroreHTTP(403, 'Richiesta da un’altra origine rifiutata.');
    }

    if (pathname === '/auth/github' && richiesta.method === 'GET') return login(env);
    if (pathname === '/auth/github/callback' && richiesta.method === 'GET') return callback(richiesta, url, env);
    if (pathname === '/api/esci' && richiesta.method === 'POST') {
      const id = leggiCookie(richiesta, COOKIE_SESSIONE);
      if (SEGRETO.test(id ?? '')) {
        await env.SESSIONI.prepare('DELETE FROM sessioni WHERE impronta = ?').bind(await impronta(id)).run();
      }
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(COOKIE_SESSIONE, '', 0) });
    }
    if (pathname === '/api/sessione' && richiesta.method === 'GET') {
      await sessione(richiesta, env);
      return json({ ok: true });
    }
    if (pathname === '/api/modello-esse3' && richiesta.method === 'GET') {
      await sessione(richiesta, env);
      const classe = classeRichiesta(url);
      const riga = await env.SESSIONI.prepare('SELECT base64 FROM modelli_esse3 WHERE classe = ?').bind(classe.id).first();
      if (!riga?.base64) throw new ErroreHTTP(503, `Il modello Esse3 di ${classe.nome} non è ancora configurato.`);
      return json({ modello: riga.base64 });
    }
    if (pathname === '/api/bozza' && richiesta.method === 'GET') {
      const { token } = await sessione(richiesta, env);
      const classe = classeRichiesta(url);
      const [lezioni, programma] = await Promise.all([
        leggiFile(env, token, `contenuti/${classe.registro}`), leggiFile(env, token, FILE_PROGRAMMA),
      ]);
      return json({ lezioni: lezioni.testo, programma: programma.testo, sha: lezioni.sha });
    }
    if (pathname === '/api/bozza-comune' && richiesta.method === 'GET') {
      const { token } = await sessione(richiesta, env);
      const { programma, registri } = await fotografiaComune(env, token);
      return json({ programma, registri: Object.fromEntries(classi.map(({ id }, i) => [id, registri[i]])) });
    }
    if (pathname === '/api/pubblica-comune' && richiesta.method === 'POST') {
      const { token } = await sessione(richiesta, env);
      return pubblicaComune(richiesta, env, token);
    }
    if (pathname === '/api/pubblica' && richiesta.method === 'POST') {
      const { token } = await sessione(richiesta, env);
      return pubblica(richiesta, env, token, classeRichiesta(url));
    }
    throw new ErroreHTTP(404, 'Funzione non disponibile.');
  }

  return {
    async fetch(richiesta, env) {
      try { return await gestisci(richiesta, env); }
      catch (errore) {
        if (errore instanceof ErroreHTTP) return json({ errore: errore.message }, errore.stato);
        console.error('Errore del servizio docente', errore.name);
        return json({ errore: 'Servizio temporaneamente non disponibile. Verifica GitHub prima di riprovare.' }, 502);
      }
    },
  };
}

export default creaWorker();
