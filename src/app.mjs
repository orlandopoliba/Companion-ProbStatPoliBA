import {
  leggiLezioni, leggiScheda, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili,
} from './contenuti.mjs';

const app = document.querySelector('#app');
const base = new URL('../contenuti/', import.meta.url);
const schede = new Map();
let corso;
let navigazione = 0;

function elemento(tag, testo, classe) {
  const nodo = document.createElement(tag);
  if (testo !== undefined) nodo.textContent = testo;
  if (classe) nodo.className = classe;
  return nodo;
}

function link(testo, href, classe) {
  const nodo = elemento('a', testo, classe);
  nodo.href = href;
  return nodo;
}

function elenco(argomenti) {
  const lista = elemento('ul', undefined, 'topic-list');
  lista.setAttribute('role', 'list');
  for (const { id, titolo } of argomenti) {
    const voce = elemento('li');
    voce.append(link(titolo, `#scheda/${id}`));
    lista.append(voce);
  }
  return lista;
}

async function leggiFile(path) {
  const risposta = await fetch(new URL(path, base), { cache: 'no-cache' });
  if (!risposta.ok) throw new Error(`${path}: HTTP ${risposta.status}`);
  return risposta.text();
}

function caricaScheda(id) {
  if (!schede.has(id)) {
    schede.set(id, leggiFile(`schede/${id}.md`).then(leggiScheda).catch(errore => {
      schede.delete(id);
      throw errore;
    }));
  }
  return schede.get(id);
}

async function home() {
  const { corrente } = corso;
  const titolo = elemento('h1', 'Ripasso per la lezione');
  if (!corrente) return [titolo, elemento('p', 'Non c’è ancora una lezione pubblicata.')];

  const contesto = corrente.stato === 'prossima' ? 'Prossima lezione' : 'Ultima lezione svolta';
  const prerequisiti = await prerequisitiLezione(corso, caricaScheda);
  return [
    elemento('p', `${contesto} · ${corrente.titolo}`, 'context'),
    titolo,
    elemento('h2', 'Prerequisiti diretti'),
    prerequisiti.length ? elenco(prerequisiti) : elemento('p', 'Nessun prerequisito già trattato da ripassare.'),
  ];
}

async function formulaLaTeX(sorgente) {
  const contenitore = elemento('div', undefined, 'formula');
  try {
    const { default: katex } = await import('../vendor/katex/katex.mjs');
    katex.render(sorgente, contenitore, { displayMode: true, trust: false });
  } catch (errore) {
    console.error('Formula LaTeX non visualizzabile:', errore);
    contenitore.replaceChildren(
      elemento('p', 'Formula non visualizzabile. Sorgente LaTeX:'),
      elemento('pre', sorgente),
    );
  }
  return contenitore;
}

async function paginaScheda(id) {
  const indietro = link('← Ripasso per la lezione', '#home', 'back');
  if (!corso.trattati.has(id)) {
    return [indietro, elemento('h1', 'Scheda non disponibile'),
      elemento('p', 'In modalità guidata sono consultabili solo gli argomenti già trattati.')];
  }

  const scheda = await caricaScheda(id);
  const contenuto = [indietro, elemento('h1', scheda.titolo),
    ...scheda.paragrafi.map(testo => elemento('p', testo))];
  if (scheda.formula) {
    contenuto.push(elemento('h2', 'Formula'), await formulaLaTeX(scheda.formula));
  }
  const prerequisiti = prerequisitiVisibili(scheda.prerequisiti, corso.trattati);
  if (prerequisiti.length) contenuto.push(elemento('h2', 'Prerequisiti diretti'), elenco(prerequisiti));
  return contenuto;
}

async function mostra(focalizza = false) {
  const richiesta = ++navigazione;
  app.setAttribute('aria-busy', 'true');
  let contenuto;
  try {
    corso ??= riepilogoCorso(leggiLezioni(await leggiFile('lezioni.md')));
    const { hash } = location;
    contenuto = hash.startsWith('#scheda/') ? await paginaScheda(hash.slice(8)) : await home();
  } catch (errore) {
    console.error(errore);
    const avviso = elemento('p', 'Ricarica la pagina per riprovare.');
    avviso.setAttribute('role', 'alert');
    contenuto = [elemento('h1', 'Non è stato possibile caricare i contenuti'), avviso];
  }
  if (richiesta !== navigazione) return;

  app.replaceChildren(...contenuto);
  app.setAttribute('aria-busy', 'false');
  const titolo = app.querySelector('h1');
  document.title = `${titolo.textContent} · Probabilità e Statistica`;
  if (focalizza) {
    window.scrollTo(0, 0);
    titolo.tabIndex = -1;
    titolo.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', () => mostra(true));
mostra();
