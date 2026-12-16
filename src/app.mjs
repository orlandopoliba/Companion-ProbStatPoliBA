import {
  leggiCorso, leggiScheda, riepilogoCorso, prerequisitiLezione, prerequisitiVisibili,
} from './contenuti.mjs?v=7';
import { argomentiConsultabili, percorsoConsultabile, schermataDopoSblocco } from './consultazione.mjs?v=9';
import { appBloccata, leggiCalendarioEsami } from './esami.mjs?v=2';
import { registroStudenti } from './registro.mjs?v=4';
import { preparaRicerca } from './ricerca-glossario.mjs?v=5';
import { classi, leggiClasse } from './classi.mjs';
import { abilitaSwipeStrumenti } from './swipe-strumenti.mjs?v=2';

const app = document.querySelector('#app');
const sezioni = document.querySelector('#sezioni');
const classe = leggiClasse(location.search);
if (classe) {
  document.documentElement.dataset.classe = classe.id;
  document.querySelector('#classe-attiva').textContent = `Classe ${classe.nome}`;
  const header = document.querySelector('#intestazione-studenti');
  header.hidden = false;
  const misuraBarre = new ResizeObserver(voci => {
    for (const { target } of voci) {
      const proprieta = target === header ? '--altezza-intestazione' : '--altezza-toolbar';
      document.documentElement.style.setProperty(proprieta, `${target.offsetHeight}px`);
    }
  });
  misuraBarre.observe(header);
  misuraBarre.observe(sezioni);
  preparaRicercaCompatta();
  abilitaSwipeStrumenti(app, sezioni);
}

// Alcuni browser riducono il layout; altri solo la parte visibile (visualViewport).
function preparaRicercaCompatta() {
  const root = document.documentElement;
  const vista = window.visualViewport;
  const altezza = () => vista?.height ?? window.innerHeight;
  let iniziale = altezza();
  function aggiorna() {
    const inRicerca = document.activeElement?.closest('.barra-ricerca');
    const compatta = Boolean(inRicerca && (!vista || vista.scale === 1) && iniziale - altezza() > 100);
    root.toggleAttribute('data-tastiera-ricerca', compatta);
    if (compatta) {
      const coperto = Math.max(0, window.innerHeight - altezza() - (vista?.offsetTop ?? 0));
      root.style.setProperty('--spazio-tastiera', `${coperto}px`);
    } else {
      root.style.removeProperty('--spazio-tastiera');
      if (!inRicerca) iniziale = altezza();
    }
  }
  document.addEventListener('focusin', aggiorna);
  document.addEventListener('focusout', () => requestAnimationFrame(aggiorna));
  window.addEventListener('resize', aggiorna);
  vista?.addEventListener('resize', aggiorna);
  vista?.addEventListener('scroll', aggiorna);
}
const opzioni = document.querySelector('#opzioni');
const temaScuro = document.querySelector('#tema-scuro');
function applicaTema(scuro) {
  document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro';
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).backgroundColor;
  temaScuro.checked = scuro;
}
let preferenza;
try { preferenza = localStorage.getItem('probstat-tema'); } catch { /* Memoria non disponibile. */ }
applicaTema(preferenza ? preferenza === 'scuro' : matchMedia('(prefers-color-scheme: dark)').matches);
temaScuro.addEventListener('change', () => {
  applicaTema(temaScuro.checked);
  try { localStorage.setItem('probstat-tema', document.documentElement.dataset.tema); } catch { /* Solo per questa apertura. */ }
});
const controlloModalita = document.querySelector('#controllo-modalita');
const interruttoreModalita = document.querySelector('#cambia-modalita');
const spoiler = document.querySelector('#avviso-spoiler');
const menu = new Map(['home', 'grafo', 'registro', 'schede'].map(vista => [`#${vista}`, document.querySelector(`#nav-${vista}`)]));
const base = new URL('../contenuti/', import.meta.url);
const versione = new URL(import.meta.url).search;
const schede = new Map();
let corso;
let schedaAperta;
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

function elenco(argomenti, classe = 'topic-list', contesto = '') {
  const lista = elemento('ul', undefined, classe);
  lista.setAttribute('role', 'list');
  for (const { id, titolo, soloRegistro, estratto } of argomenti) {
    const voce = elemento('li');
    const contenuto = soloRegistro ? elemento('span', titolo, 'argomento-solo-registro') : link(titolo, `#scheda/${id}${contesto}`);
    if (estratto) {
      const testo = elemento('span', titolo);
      testo.append(elemento('small', estratto, 'estratto-ricerca'));
      contenuto.replaceChildren(testo);
    }
    voce.append(contenuto);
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

let lezioneSelezionata;
const contestoLezione = lezione => `?lezione=${corso.lezioni.indexOf(lezione) + 1}`;
async function home() {
  if (!corso.corrente) return [elemento('h1', 'Nessuna lezione pubblicata')];
  const lezioni = corso.lezioni.filter(l => l.stato === 'svolta');
  if (corso.corrente.stato === 'prevista') lezioni.push(corso.corrente);
  const corrente = lezioneSelezionata ?? corso.corrente;
  const indice = lezioni.indexOf(corrente);
  const titolo = elemento('h1', corrente.titolo);
  titolo.append(' ', elemento('span', corrente.stato === 'prevista' ? 'prossima' : 'svolta', 'stato-lezione'));
  const barra = elemento('div', undefined, 'lezione-nav');
  function freccia(passo) {
    const avanti = passo === 1;
    const bottone = elemento('button');
    bottone.type = 'button';
    bottone.setAttribute('aria-label', avanti ? 'Lezione successiva' : 'Lezione precedente');
    if (!avanti) bottone.classList.add('precedente');
    bottone.disabled = !lezioni[indice + passo];
    bottone.addEventListener('click', () => {
      history.replaceState(null, '', `#home${contestoLezione(lezioni[indice + passo])}`);
      mostra(true);
    });
    return bottone;
  }
  barra.append(freccia(-1), titolo, freccia(1));
  const manuali = Boolean(corrente.richiami?.length);
  const storico = riepilogoCorso(lezioni.slice(0, indice + 1), corso.programma);
  const lista = await prerequisitiLezione(storico, caricaScheda);
  return [
    barra,
    lista.length ? elenco(lista, 'topic-list prerequisite-cards', contestoLezione(corrente)) : elemento('p', manuali
      ? 'Nessuno dei richiami indicati è già stato trattato.'
      : 'Nessun prerequisito già trattato da ripassare.'),
  ];
}

const indiceGlossario = preparaRicerca(caricaScheda);
let ricercaGlossario = '';
let ordineGlossario = 'programma';
async function paginaElenco(argomenti, mostraTutto) {
  const titolo = elemento('h1', mostraTutto ? 'Lista di tutti gli strumenti' : 'Lista degli strumenti introdotti', 'titolo-elenco');
  if (!argomenti.size) return [titolo, elemento('p', mostraTutto ? 'Non ci sono ancora schede pubblicate.' : 'Non ci sono ancora strumenti introdotti.')];

  const cerca = await indiceGlossario(argomenti, corso.programma);
  const campo = elemento('input', undefined, 'ricerca-glossario');
  campo.type = 'search';
  campo.placeholder = 'Cerca nei titoli e nelle spiegazioni…';
  campo.setAttribute('aria-label', 'Cerca uno strumento nel glossario');
  campo.value = ricercaGlossario;
  const conteggio = elemento('p', undefined, 'conteggio-glossario');
  conteggio.setAttribute('role', 'status');
  const nessunRisultato = elemento('p', 'Nessun risultato. Prova con un’altra parola.');
  const risultati = elemento('div');
  const comandi = elemento('div', undefined, 'comandi-glossario');
  const scelte = elemento('div', undefined, 'scelte-ordine-glossario');
  scelte.setAttribute('role', 'radiogroup');
  scelte.setAttribute('aria-label', 'Ordina per');
  for (const [valore, testo] of [['alfabetico', 'Ordine alfabetico'], ['programma', 'Ordine di programma']]) {
    const etichetta = elemento('label');
    etichetta.title = testo;
    const radio = elemento('input', undefined, 'visually-hidden');
    radio.setAttribute('aria-label', testo);
    radio.type = 'radio';
    radio.name = 'ordine-glossario';
    radio.value = valore;
    radio.checked = ordineGlossario === valore;
    radio.addEventListener('change', () => {
      ordineGlossario = radio.value;
      aggiorna();
    });
    const icona = elemento('span');
    icona.setAttribute('aria-hidden', 'true');
    etichetta.append(radio, icona);
    scelte.append(etichetta);
  }
  comandi.append(conteggio, scelte);
  function aggiorna() {
    ricercaGlossario = campo.value;
    const voci = cerca(ricercaGlossario, ordineGlossario);
    const testo = voci.length === 1 ? '1 strumento' : `${voci.length} strumenti`;
    if (conteggio.textContent !== testo) conteggio.textContent = testo;
    nessunRisultato.hidden = voci.length > 0;
    risultati.replaceChildren(...(voci.length ? [elenco(voci, 'topic-list prerequisite-cards', '?da=glossario')] : []));
  }
  campo.addEventListener('input', aggiorna);
  aggiorna();
  const barra = elemento('form', undefined, 'barra-ricerca');
  barra.setAttribute('role', 'search');
  const conferma = elemento('button', undefined, 'conferma-ricerca');
  conferma.type = 'submit';
  conferma.setAttribute('aria-label', 'Conferma ricerca');
  barra.append(campo, conferma);
  barra.addEventListener('submit', evento => {
    evento.preventDefault();
    aggiorna();
    titolo.tabIndex = -1;
    titolo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  return [titolo, comandi, barra, nessunRisultato, risultati];
}

function paginaRegistro() {
  const titolo = elemento('h1', 'Registro', 'visually-hidden');
  const lezioni = registroStudenti(corso.lezioni);
  if (!lezioni.length) return [titolo, elemento('p', 'Non ci sono ancora lezioni svolte.')];

  const sezioni = lezioni.map(({ titolo: nome, numeroPercorso, data, dataLeggibile, argomenti }, i) => {
    const lezione = elemento('section', undefined, 'voce-registro');
    const intestazione = elemento('h2');
    const apri = link(nome, `#home?lezione=${numeroPercorso}`, 'registro-lezione');
    apri.append(elemento('small', 'Prerequisiti'));
    intestazione.append(apri);
    intestazione.id = `registro-lezione-${i}`;
    lezione.setAttribute('aria-labelledby', intestazione.id);
    lezione.append(intestazione);
    if (data) {
      const giorno = elemento('time', dataLeggibile);
      giorno.setAttribute('datetime', data);
      lezione.append(giorno);
    }
    lezione.append(argomenti.length ? elenco(argomenti, 'topic-list prerequisite-cards', '?da=registro') : elemento('p', 'Nessun argomento registrato.'));
    return lezione;
  });
  return [titolo, ...sezioni];
}

async function paginaGrafo(argomenti, mostraTutto) {
  const titolo = elemento('h1', mostraTutto ? 'Grafo completo degli argomenti' : 'Grafo degli argomenti trattati');
  if (!argomenti.size) {
    return [titolo, elemento('p', mostraTutto ? 'Non ci sono ancora argomenti pubblicati.' : 'Non c’è ancora nessun argomento trattato.')];
  }
  const { grafoLocale } = await import('./grafo-locale.mjs?v=11');
  const centro = schedaAperta ?? app.querySelector('.grafo-locale')?.dataset.centro;
  return grafoLocale(argomenti, corso, caricaScheda, centro);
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

function origineScheda(mostraTutto, lezione, contesto) {
  const alGlossario = contesto === '?da=glossario' || mostraTutto;
  return lezione ? [lezione.titolo, `#home${contesto}`]
    : contesto === '?da=grafo' ? ['Grafo', '#grafo']
    : contesto === '?da=registro' ? ['Registro', '#registro']
    : alGlossario ? ['Glossario', '#schede'] : ['Prerequisiti', '#home'];
}

async function paginaScheda(id, argomenti, contesto, [nome, destinazione]) {
  const indietro = link(nome, destinazione, 'back');
  indietro.setAttribute('aria-label', `Indietro: ${nome}`);
  const scheda = await caricaScheda(id);
  const { impaginaInline } = await import('./markdown.mjs');
  const contenuto = [indietro, elemento('h1', scheda.titolo)];
  for (const blocco of scheda.blocchi) {
    if ('formula' in blocco) {
      contenuto.push(await formulaLaTeX(blocco.formula));
    } else {
      const paragrafo = elemento('p', undefined, 'scheda-testo');
      paragrafo.innerHTML = impaginaInline(blocco.testo);
      contenuto.push(paragrafo);
    }
  }
  if (scheda.formula) {
    contenuto.push(elemento('h2', 'Formula'), await formulaLaTeX(scheda.formula));
  }
  const prerequisiti = prerequisitiVisibili(scheda.prerequisiti, argomenti);
  if (prerequisiti.length) contenuto.push(elemento('h2', 'Prerequisiti diretti'), elenco(prerequisiti, 'topic-list prerequisite-cards', contesto));
  return contenuto;
}

function mostraContenuto(contenuto, focalizza, scheda = false) {
  app.replaceChildren(...contenuto);
  app.setAttribute('aria-busy', 'false');
  const titolo = app.querySelector('h1');
  const voceAttiva = sezioni.querySelector('[aria-current="page"]');
  document.querySelector('#titolo-sezione').textContent = sezioni.hidden ? titolo.textContent : scheda ? 'Scheda' : voceAttiva?.textContent.trim() || titolo.textContent;
  document.title = [titolo.textContent, classe?.nome, 'Probabilità e Statistica'].filter(Boolean).join(' · ');
  if (focalizza) {
    window.scrollTo(0, 0);
    const intestazione = titolo.classList.contains('visually-hidden') ? document.querySelector('#titolo-sezione') : titolo;
    intestazione.tabIndex = -1;
    intestazione.focus({ preventScroll: true });
  }
}

async function mostra(focalizza = false) {
  if (!calendario) return;
  const richiesta = ++navigazione;
  bloccoMostrato = appBloccata(calendario);
  sezioni.hidden = controlloModalita.hidden = bloccoMostrato || !classe;
  interruttoreModalita.checked = sbloccata;
  if (bloccoMostrato) {
    if (spoiler.open) spoiler.close('annulla');
    mostraContenuto([
      elemento('h1', 'Consultazione sospesa'),
      elemento('p', 'Oggi non è possibile consultare schede, grafo, glossario o registro dall’app.'),
    ], focalizza);
    return;
  }
  if (!classe) {
    const intestazione = elemento('header', undefined, 'intestazione-ingresso');
    intestazione.append(elemento('h1', 'Probabilità e Statistica'),
      elemento('p', 'Ingegneria Gestionale · Politecnico di Bari'));
    const lista = elemento('ul', undefined, 'topic-list');
    for (const { id, nome } of classi) {
      const voce = elemento('li');
      const scelta = elemento('button', `Classe ${nome}`, 'scelta-classe');
      scelta.type = 'submit';
      scelta.name = 'classe';
      scelta.value = id;
      scelta.dataset.classe = id;
      voce.append(scelta);
      lista.append(voce);
    }
    const selezione = elemento('form', undefined, 'selezione-classe');
    selezione.method = 'get';
    const titolo = elemento('h2', 'Scegli la tua classe');
    titolo.id = 'titolo-scelta-classe';
    selezione.setAttribute('aria-labelledby', titolo.id);
    selezione.append(titolo, lista);
    mostraContenuto([intestazione, selezione], focalizza);
    return;
  }
  app.setAttribute('aria-busy', 'true');
  const hash = location.hash || '#home';
  const mostraTutto = sbloccata;
  let vista = hash;
  let contesto = '';
  let lezione;
  let origine;
  let contenuto;
  try {
    corso ??= leggiCorso(...await Promise.all([leggiFile(classe.registro), leggiFile('programma.md')]));
    ({ vista, contesto, lezione } = percorsoConsultabile(hash, corso, mostraTutto));
    const argomenti = argomentiConsultabili(corso, mostraTutto);
    if (vista === '#grafo') contenuto = await paginaGrafo(argomenti, mostraTutto);
    else if (vista === '#schede') contenuto = await paginaElenco(argomenti, mostraTutto);
    else if (vista === '#registro') contenuto = paginaRegistro();
    else if (vista.startsWith('#scheda/')) {
      origine = origineScheda(mostraTutto, lezione, contesto);
      contenuto = await paginaScheda(vista.slice(8), argomenti, contesto, origine);
    } else {
      if (lezione) lezioneSelezionata = lezione;
      contenuto = await home();
    }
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

  if (vista + contesto !== hash) history.replaceState(null, '', vista + contesto);
  // Anche nel dettaglio lo swipe parte dallo strumento indicato dal link Indietro.
  const strumento = origine ? origine[1].split('?')[0] : vista;
  for (const [destinazione, voce] of menu) {
    if (destinazione === strumento) voce.setAttribute('aria-current', 'page');
    else voce.removeAttribute('aria-current');
  }
  schedaAperta = origine ? vista.slice(8) : undefined;
  mostraContenuto(contenuto, focalizza, Boolean(origine));
}

function cambiaModalita(sblocca) {
  if (!classe || !calendario || appBloccata(calendario)) return mostra(true);
  sbloccata = sblocca;
  if (sblocca) {
    const destinazione = schermataDopoSblocco(location.hash);
    if (destinazione !== location.hash) history.pushState(null, '', destinazione);
  } else {
    // Non lasciare in vista contenuti futuri mentre si prepara la pagina guidata.
    app.replaceChildren(elemento('p', 'Caricamento dei contenuti…'));
  }
  mostra(true);
}

interruttoreModalita.addEventListener('change', () => {
  // L’interruttore riflette la modalità confermata, non la richiesta in attesa.
  interruttoreModalita.checked = sbloccata;
  if (!classe || !calendario || appBloccata(calendario)) return mostra(true);
  opzioni.hidePopover();
  document.querySelector('#apri-opzioni').focus();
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
