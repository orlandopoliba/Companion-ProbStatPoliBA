import {
  leggiLezioni, leggiScheda, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili,
} from './contenuti.mjs';
import { caricaGrafoGuidato, disponiGrafo } from './grafo.mjs';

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

function elementoSvg(tag, attributi) {
  const nodo = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [nome, valore] of Object.entries(attributi)) nodo.setAttribute(nome, valore);
  return nodo;
}

async function paginaGrafo() {
  const titolo = elemento('h1', 'Grafo degli argomenti');
  const grafo = await caricaGrafoGuidato(corso.trattati, caricaScheda);
  if (!grafo.nodi.length) return [titolo, elemento('p', 'Non c’è ancora nessun argomento trattato.')];

  const { posizioni, tracciati, larghezza, altezza } = disponiGrafo(grafo);
  const istruzioni = elemento('p', 'Le frecce vanno dal prerequisito all’argomento che ne dipende. Tocca un nodo per aprire la scheda. Se il grafo è più largo dello schermo, scorri di lato.');
  istruzioni.id = 'istruzioni-grafo';
  const riquadro = elemento('div', undefined, 'graph-scroll');
  riquadro.tabIndex = 0;
  riquadro.setAttribute('role', 'region');
  riquadro.setAttribute('aria-label', 'Diagramma delle dipendenze');
  riquadro.setAttribute('aria-describedby', istruzioni.id);
  const superficie = elemento('div', undefined, 'graph-surface');
  superficie.style.width = `${larghezza}px`;
  superficie.style.height = `${altezza}px`;

  const frecce = elementoSvg('svg', { width: larghezza, height: altezza, 'aria-hidden': 'true' });
  const defs = elementoSvg('defs', {});
  const marker = elementoSvg('marker', {
    id: 'freccia-prerequisito', markerWidth: 9, markerHeight: 8, refX: 9, refY: 4,
    markerUnits: 'userSpaceOnUse', orient: 'auto',
  });
  marker.append(elementoSvg('path', { d: 'M 0 0 L 9 4 L 0 8 Z', fill: 'currentColor' }));
  defs.append(marker);
  frecce.append(defs);
  for (const d of tracciati) {
    frecce.append(elementoSvg('path', {
      d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'marker-end': 'url(#freccia-prerequisito)',
    }));
  }
  superficie.append(frecce);

  const lista = elemento('ul', undefined, 'graph-nodes');
  lista.setAttribute('role', 'list');
  // L’ordine di tastiera segue quello visivo, anche se la checklist ha un ordine diverso.
  const ordinati = [...grafo.nodi].sort((a, b) => {
    const p = posizioni.get(a.id);
    const q = posizioni.get(b.id);
    return p.y - q.y || p.x - q.x;
  });
  for (const { id, titolo: nome, prerequisiti } of ordinati) {
    const { x, y, w, h } = posizioni.get(id);
    const voce = elemento('li');
    Object.assign(voce.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    const nodo = link(nome, `#scheda/${id}`);
    if (prerequisiti.length) {
      const nomi = prerequisiti.map(ref => corso.trattati.get(ref).titolo);
      const descrizione = elemento('span', `Prerequisiti diretti: ${nomi.join(', ')}.`, 'visually-hidden');
      descrizione.id = `dipendenze-${id}`;
      nodo.setAttribute('aria-describedby', descrizione.id);
      voce.append(nodo, descrizione);
    } else {
      voce.append(nodo);
    }
    lista.append(voce);
  }
  superficie.append(lista);
  riquadro.append(superficie);
  return [titolo, istruzioni, riquadro];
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
  const { hash } = location;
  let contenuto;
  try {
    corso ??= riepilogoCorso(leggiLezioni(await leggiFile('lezioni.md')));
    if (hash === '#grafo') contenuto = await paginaGrafo();
    else if (hash.startsWith('#scheda/')) contenuto = await paginaScheda(hash.slice(8));
    else contenuto = await home();
  } catch (errore) {
    console.error(errore);
    const avviso = elemento('p', 'Ricarica la pagina per riprovare.');
    avviso.setAttribute('role', 'alert');
    contenuto = [elemento('h1', 'Non è stato possibile caricare i contenuti'), avviso];
  }
  if (richiesta !== navigazione) return;

  const navHome = document.querySelector('#nav-home');
  const navGrafo = document.querySelector('#nav-grafo');
  navHome.removeAttribute('aria-current');
  navGrafo.removeAttribute('aria-current');
  if (hash === '#grafo') navGrafo.setAttribute('aria-current', 'page');
  else if (!hash.startsWith('#scheda/')) navHome.setAttribute('aria-current', 'page');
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
