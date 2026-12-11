import {
  leggiCorso, leggiScheda, leggiGruppiGrafo, prerequisitiLezione, prerequisitiVisibili,
} from './contenuti.mjs?v=6';
import { caricaGrafo, disponiGrafo } from './grafo.mjs';
import { argomentiConsultabili, schermataConsultabile, schermataDopoSblocco } from './consultazione.mjs?v=5';
import { appBloccata, leggiCalendarioEsami } from './esami.mjs?v=2';
import { registroStudenti } from './registro.mjs?v=3';
import { classi, leggiClasse } from './classi.mjs';

const app = document.querySelector('#app');
const sezioni = document.querySelector('#sezioni');
const selettoreClasse = document.querySelector('#selettore-classe');
const classe = leggiClasse(location.search);
if (classe) document.querySelector('#classe-attiva').textContent = `Classe ${classe.nome}`;
const pulsanteModalita = document.querySelector('#cambia-modalita');
const spoiler = document.querySelector('#avviso-spoiler');
const menu = new Map(['home', 'grafo', 'registro', 'schede'].map(vista => [`#${vista}`, document.querySelector(`#nav-${vista}`)]));
const base = new URL('../contenuti/', import.meta.url);
const versione = new URL(import.meta.url).search;
const schede = new Map();
let corso;
let gruppiGrafo;
let calendario;
let bloccoMostrato;
let sbloccata = false;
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

function elenco(argomenti, classe = 'topic-list') {
  const lista = elemento('ul', undefined, classe);
  lista.setAttribute('role', 'list');
  for (const { id, titolo, soloRegistro } of argomenti) {
    const voce = elemento('li');
    voce.append(soloRegistro ? elemento('span', titolo, 'argomento-solo-registro') : link(titolo, `#scheda/${id}`));
    lista.append(voce);
  }
  return lista;
}

async function leggiFile(path) {
  const url = new URL(path, base);
  url.search = versione;
  const risposta = await fetch(url, { cache: 'no-cache' });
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

  const contesto = corrente.stato === 'prevista' ? 'Prossima lezione' : 'Ultima lezione svolta';
  const manuali = Boolean(corrente.richiami?.length);
  const lista = await prerequisitiLezione(corso, caricaScheda);
  return [
    elemento('p', `${contesto} · ${corrente.titolo}`, 'context'),
    titolo,
    elemento('h2', manuali ? 'Richiami per la lezione' : 'Prerequisiti diretti'),
    lista.length ? elenco(lista) : elemento('p', manuali
      ? 'Nessuno dei richiami indicati è già stato trattato.'
      : 'Nessun prerequisito già trattato da ripassare.'),
  ];
}

function elementoSvg(tag, attributi) {
  const nodo = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [nome, valore] of Object.entries(attributi)) nodo.setAttribute(nome, valore);
  return nodo;
}

function paginaElenco(argomenti, mostraTutto) {
  const titolo = elemento('h1', 'Glossario');
  const contesto = elemento('p', mostraTutto ? 'Tutto il programma' : 'Solo argomenti trattati', 'context');
  const vuoto = mostraTutto ? 'Non ci sono ancora schede pubblicate.' : 'Non ci sono ancora argomenti trattati.';
  return [titolo, contesto, argomenti.size ? elenco(argomenti.values()) : elemento('p', vuoto)];
}

function paginaRegistro() {
  const titolo = elemento('h1', 'Registro delle lezioni');
  const lezioni = registroStudenti(corso.lezioni);
  if (!lezioni.length) return [titolo, elemento('p', 'Non ci sono ancora lezioni svolte.')];

  const sezioni = lezioni.map(({ titolo: nome, data, dataLeggibile, argomenti }, i) => {
    const lezione = elemento('section', undefined, 'voce-registro');
    const intestazione = elemento('h2', nome);
    intestazione.id = `registro-lezione-${i}`;
    lezione.setAttribute('aria-labelledby', intestazione.id);
    lezione.append(intestazione);
    if (data) {
      const giorno = elemento('time', dataLeggibile);
      giorno.setAttribute('datetime', data);
      lezione.append(giorno);
    }
    lezione.append(argomenti.length ? elenco(argomenti, 'argomenti-registro') : elemento('p', 'Nessun argomento registrato.'));
    return lezione;
  });
  return [titolo, ...sezioni];
}

async function paginaGrafo(argomenti, mostraTutto) {
  const titolo = elemento('h1', mostraTutto ? 'Grafo completo degli argomenti' : 'Grafo degli argomenti trattati');
  if (!argomenti.size) {
    return [titolo, elemento('p', mostraTutto ? 'Non ci sono ancora argomenti pubblicati.' : 'Non c’è ancora nessun argomento trattato.')];
  }
  const [grafo, gruppi] = await Promise.all([
    caricaGrafo(argomenti, caricaScheda),
    gruppiGrafo ??= leggiFile('gruppi-grafo.md').then(leggiGruppiGrafo).catch(errore => {
      gruppiGrafo = undefined;
      console.warn('Grafo mostrato senza gruppi:', errore);
      return new Map();
    }),
  ]);
  const { posizioni, tracciati, larghezza, altezza } = disponiGrafo(grafo);
  const istruzioni = elemento('p', 'Le frecce vanno dal prerequisito all’argomento che ne dipende. Colori ed etichette indicano i gruppi. Tocca un nodo per aprire la scheda. Se il grafo è più largo dello schermo, scorri di lato.');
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
    const gruppo = gruppi.get(id);
    if (gruppo) {
      nodo.dataset.coloreGruppo = gruppo.colore;
      nodo.replaceChildren(elemento('span', nome), elemento('span', gruppo.nome, 'graph-group'));
    }
    if (prerequisiti.length) {
      const nomi = prerequisiti.map(ref => argomenti.get(ref).titolo);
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

async function paginaScheda(id, argomenti, mostraTutto) {
  const indietro = mostraTutto ? link('← Glossario', '#schede', 'back') : link('← Ripasso per la lezione', '#home', 'back');
  const scheda = await caricaScheda(id);
  const { impaginaInline } = await import('./markdown.mjs');
  const paragrafi = scheda.paragrafi.map(testo => {
    const paragrafo = elemento('p', undefined, 'scheda-testo');
    paragrafo.innerHTML = impaginaInline(testo);
    return paragrafo;
  });
  const contenuto = [indietro, elemento('h1', scheda.titolo), ...paragrafi];
  if (scheda.formula) {
    contenuto.push(elemento('h2', 'Formula'), await formulaLaTeX(scheda.formula));
  }
  const prerequisiti = prerequisitiVisibili(scheda.prerequisiti, argomenti);
  if (prerequisiti.length) contenuto.push(elemento('h2', 'Prerequisiti diretti'), elenco(prerequisiti));
  return contenuto;
}

function mostraContenuto(contenuto, focalizza) {
  app.replaceChildren(...contenuto);
  app.setAttribute('aria-busy', 'false');
  const titolo = app.querySelector('h1');
  document.title = [titolo.textContent, classe?.nome, 'Probabilità e Statistica'].filter(Boolean).join(' · ');
  if (focalizza) {
    window.scrollTo(0, 0);
    titolo.tabIndex = -1;
    titolo.focus({ preventScroll: true });
  }
}

async function mostra(focalizza = false) {
  if (!calendario) return;
  const richiesta = ++navigazione;
  bloccoMostrato = appBloccata(calendario);
  sezioni.hidden = pulsanteModalita.hidden = bloccoMostrato || !classe;
  selettoreClasse.hidden = !classe;
  if (bloccoMostrato) {
    if (spoiler.open) spoiler.close('annulla');
    mostraContenuto([
      elemento('h1', 'Consultazione sospesa'),
      elemento('p', 'Oggi non è possibile consultare schede, grafo, glossario o registro dall’app.'),
    ], focalizza);
    return;
  }
  if (!classe) {
    const lista = elemento('ul', undefined, 'topic-list');
    for (const { id, nome } of classi) {
      const voce = elemento('li');
      voce.append(link(nome, `?classe=${id}`));
      lista.append(voce);
    }
    mostraContenuto([elemento('h1', 'Scegli la tua classe'), lista], focalizza);
    return;
  }
  app.setAttribute('aria-busy', 'true');
  const hash = location.hash || '#home';
  const mostraTutto = sbloccata;
  let vista = hash;
  let contenuto;
  try {
    corso ??= leggiCorso(...await Promise.all([leggiFile(classe.registro), leggiFile('programma.md')]));
    vista = schermataConsultabile(hash, corso, mostraTutto);
    const argomenti = argomentiConsultabili(corso, mostraTutto);
    if (vista === '#grafo') contenuto = await paginaGrafo(argomenti, mostraTutto);
    else if (vista === '#schede') contenuto = paginaElenco(argomenti, mostraTutto);
    else if (vista === '#registro') contenuto = paginaRegistro();
    else if (vista.startsWith('#scheda/')) contenuto = await paginaScheda(vista.slice(8), argomenti, mostraTutto);
    else contenuto = await home();
  } catch (errore) {
    console.error(errore);
    const avviso = elemento('p', 'Ricarica la pagina per riprovare.');
    avviso.setAttribute('role', 'alert');
    const dettaglio = elemento('details');
    dettaglio.append(elemento('summary', 'Dettagli dell’errore'), elemento('p', errore.message));
    contenuto = [elemento('h1', 'Non è stato possibile caricare i contenuti'), avviso, dettaglio];
  }
  if (richiesta !== navigazione) return;
  if (appBloccata(calendario)) return mostra(focalizza);

  if (vista !== hash) history.replaceState(null, '', vista);
  for (const [destinazione, voce] of menu) {
    if (destinazione === vista) voce.setAttribute('aria-current', 'page');
    else voce.removeAttribute('aria-current');
  }
  mostraContenuto(contenuto, focalizza);
}

function cambiaModalita(sblocca) {
  if (!classe || !calendario || appBloccata(calendario)) return mostra(true);
  sbloccata = sblocca;
  pulsanteModalita.textContent = sblocca ? 'Torna alla modalità guidata' : 'Sblocca il programma';
  if (sblocca) {
    pulsanteModalita.removeAttribute('aria-haspopup');
    const destinazione = schermataDopoSblocco(location.hash);
    if (destinazione !== location.hash) history.pushState(null, '', destinazione);
  } else {
    pulsanteModalita.setAttribute('aria-haspopup', 'dialog');
    // Non lasciare in vista contenuti futuri mentre si prepara la pagina guidata.
    app.replaceChildren(elemento('p', 'Caricamento dei contenuti…'));
  }
  mostra(true);
}

pulsanteModalita.addEventListener('click', () => {
  if (!classe || !calendario || appBloccata(calendario)) return mostra(true);
  if (sbloccata) cambiaModalita(false);
  else {
    spoiler.returnValue = '';
    spoiler.showModal();
  }
});
spoiler.addEventListener('close', () => {
  if (spoiler.returnValue === 'mostra-tutto') cambiaModalita(true);
});

function verificaCambioGiorno() {
  if (appBloccata(calendario) !== bloccoMostrato) mostra(!document.hidden);
}

function mostraErroreCalendario(errore, dettaglio) {
  console.error(errore);
  mostraContenuto([
    elemento('h1', 'Impossibile verificare il blocco esami'),
    elemento('p', dettaglio),
    elemento('p', 'Ricarica la pagina dopo aver verificato il file.'),
  ], false);
}

async function avvia() {
  let sorgente;
  try {
    sorgente = await leggiFile('esami.json');
  } catch (errore) {
    mostraErroreCalendario(errore, 'Non riesco a caricare contenuti/esami.json. Verifica che il file sia presente nella versione pubblicata.');
    return;
  }
  try {
    calendario = leggiCalendarioEsami(sorgente);
  } catch (errore) {
    mostraErroreCalendario(errore, `Nel file contenuti/esami.json: ${errore.message}`);
    return;
  }
  setInterval(verificaCambioGiorno, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) verificaCambioGiorno();
  });
  mostra();
}

// La modalità vale solo per questa apertura, anche se il browser ripristina un URL interno.
if (location.hash) history.replaceState(null, '', '#home');
window.addEventListener('hashchange', () => mostra(true));
avvia();
