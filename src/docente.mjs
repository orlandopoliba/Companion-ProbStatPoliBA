import { leggiCorso } from './contenuti.mjs?v=5';
import { montaChiusura } from './docente-chiusura.mjs?v=9';
import { montaPianificazione } from './docente-pianificazione.mjs?v=9';
import { montaEsse3 } from './docente-esse3.mjs?v=18';
import { montaPianoComune } from './docente-piano-comune.mjs?v=16';
import { classi, leggiClasse } from './classi.mjs';
import { preparaPubblicazione } from './docente-pubblicazione.mjs?v=18';
import { scriviLezioni } from './pianificazione.mjs?v=9';
import { lezionePreselezionata, testoPerEsse3 } from './registro.mjs';

const registro = document.querySelector('#registro');
const stato = document.querySelector('#stato-registro');
const strumenti = document.querySelector('#strumenti-registro');
const scelta = document.querySelector('#scelta-lezione');
const campo = document.querySelector('#testo-registro');
const copia = document.querySelector('#copia-registro');
const esito = document.querySelector('#esito-copia');
const menu = [...document.querySelectorAll('#menu-docente a')];
let lezioni;
let aggiornaChiusura;
let aggiornaPianificazione;
let autenticata = false;
const classe = leggiClasse(location.search);
const comune = !classe && new URLSearchParams(location.search).get('piano') === 'entrambe';
const selettore = document.querySelector('#classi-docente');
const tema = document.querySelector('#tema-scuro');
const radice = document.documentElement;
const titolo = document.querySelector('#titolo-sezione');
const header = document.querySelector('.student-header');
const misuraBarre = new ResizeObserver(voci => {
  for (const { target } of voci) {
    const proprieta = target === header ? '--altezza-intestazione' : '--altezza-toolbar';
    radice.style.setProperty(proprieta, `${target.offsetHeight}px`);
  }
});
misuraBarre.observe(header);
misuraBarre.observe(document.querySelector('#menu-docente'));
if (classe) radice.dataset.classe = classe.id;
function applicaTema() {
  radice.dataset.tema = tema.checked ? 'scuro' : 'chiaro';
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(radice).backgroundColor;
}
let preferenza;
try { preferenza = localStorage.getItem('probstat-tema'); } catch { /* Memoria non disponibile. */ }
tema.checked = preferenza ? preferenza === 'scuro' : matchMedia('(prefers-color-scheme: dark)').matches;
applicaTema();
tema.addEventListener('change', () => {
  applicaTema();
  try { localStorage.setItem('probstat-tema', radice.dataset.tema); } catch { /* Solo per questa apertura. */ }
});

function aggiornaRegistro() {
  const lezione = lezioni[Number(scelta.value)];
  const testo = testoPerEsse3(lezione);
  campo.value = testo;
  copia.disabled = !testo;
  esito.textContent = lezione?.stato !== 'svolta'
    ? 'Questa lezione non è ancora segnata come svolta.'
    : testo ? '' : 'Nessun argomento da copiare per questa lezione.';
}

scelta.addEventListener('change', aggiornaRegistro);
copia.addEventListener('click', async () => {
  const testo = campo.value;
  if (!testo) return;
  try {
    await navigator.clipboard.writeText(testo);
    if (campo.value === testo) esito.textContent = 'Titoli copiati. Puoi incollarli in Esse3.';
  } catch {
    if (campo.value !== testo) return;
    campo.focus();
    campo.select();
    esito.textContent = 'Copia automatica non disponibile. Copia manualmente il testo selezionato.';
  }
});

function mostraRegistro(chiusa) {
  if (!lezioni.some(({ stato }) => stato === 'svolta')) {
    stato.textContent = 'Non ci sono ancora lezioni svolte.';
    return;
  }
  scelta.replaceChildren();
  for (const [indice, lezione] of lezioni.entries()) {
    if (lezione.stato !== 'svolta') continue;
    const opzione = document.createElement('option');
    opzione.value = String(indice);
    opzione.textContent = lezione.titolo;
    scelta.append(opzione);
  }
  scelta.value = String(chiusa ? lezioni.indexOf(chiusa) : lezionePreselezionata(lezioni));
  aggiornaRegistro();
  stato.textContent = chiusa ? 'Puoi copiare la lezione appena chiusa anche prima del deploy.' : '';
  strumenti.hidden = false;
  if (chiusa) registro.open = true;
}

function mostraVista(focalizza = false) {
  if (comune && autenticata) return;
  const richiesta = location.hash.slice(1);
  const vista = !autenticata ? 'accedi' : ['accedi', 'chiudi', 'gestisci', 'esse3'].includes(richiesta) ? richiesta : 'chiudi';
  if (vista === 'chiudi') aggiornaChiusura?.();
  if (vista === 'gestisci') aggiornaPianificazione?.();
  if (vista !== 'accedi') {
    document.getElementById(`vista-${vista}`).prepend(selettore);
    for (const link of selettore.querySelectorAll('a[data-classe]')) {
      link.href = `?classe=${link.dataset.classe}#${vista}`;
    }
    document.querySelector('#pianifica-entrambe').hidden = vista !== 'gestisci';
  }
  for (const voce of menu) {
    const nome = voce.getAttribute('href').slice(1);
    const sezione = document.getElementById(`vista-${nome}`);
    if (autenticata || nome === 'accedi') voce.removeAttribute('aria-disabled');
    else voce.setAttribute('aria-disabled', 'true');
    sezione.hidden = nome !== vista;
    if (nome === vista) {
      voce.setAttribute('aria-current', 'page');
      titolo.textContent = voce.textContent.trim();
      if (focalizza) {
        window.scrollTo(0, 0);
        titolo.focus();
      }
    } else voce.removeAttribute('aria-current');
  }
}

function mostraClassi() {
  for (const { id, nome } of classi) {
    const voce = document.createElement('a');
    voce.dataset.classe = id;
    voce.className = 'scelta-classe';
    voce.textContent = `Classe ${nome}`;
    if (id === classe?.id) voce.setAttribute('aria-current', 'page');
    selettore.append(voce);
  }
  selettore.append(document.querySelector('#pianifica-entrambe'));
  if (!classe) return;
  for (const pannello of document.querySelectorAll('[data-registro-classe]')) pannello.hidden = false;
  document.querySelector('#titolo-pubblicazione').textContent = `Riepilogo prima di pubblicare · ${classe.nome}`;
  const correzione = document.querySelector('#correggi-registro');
  correzione.href = `https://github.com/orlandopoliba/Companion-ProbStatPoliBA/edit/main/contenuti/${classe.registro}`;
  correzione.textContent = `Correggi il registro ${classe.nome}`;
  selettore.querySelector('[aria-current]').addEventListener('click', evento => {
    evento.preventDefault();
    evento.stopPropagation();
  });
}

async function avvia() {
  try {
    const pubblicazione = await preparaPubblicazione(classe);
    if (!pubblicazione) return mostraVista();
    if (comune) {
      await montaPianoComune();
      autenticata = true;
      document.querySelector('#vista-accedi').hidden = true;
      titolo.textContent = document.querySelector('#pianifica-entrambe').textContent;
      document.querySelector('#vista-piano-comune').hidden = false;
      for (const voce of menu) {
        if (voce.hash === '#gestisci') voce.setAttribute('aria-current', 'page');
        else voce.removeAttribute('aria-current');
        voce.href = `?${voce.hash}`;
      }
      return;
    }
    mostraClassi();
    if (!classe) {
      autenticata = true;
      return mostraVista();
    }
    const corso = leggiCorso(pubblicazione.lezioni, pubblicazione.programma);
    lezioni = corso.lezioni;
    montaEsse3(classe);
    function aggiornaBozza() {
      try { pubblicazione.aggiorna(scriviLezioni(lezioni, corso.titoloChecklist)); }
      catch (errore) { pubblicazione.aggiorna('', errore.message); }
    }
    aggiornaPianificazione = montaPianificazione(corso, aggiornaBozza);
    aggiornaChiusura = montaChiusura(corso, chiusa => {
      mostraRegistro(chiusa);
      aggiornaBozza();
    });
    mostraRegistro();
    autenticata = true;
    mostraVista();
  } catch (errore) {
    console.error(errore);
    document.querySelector('#stato-accesso-docente').textContent = `Non è stato possibile aprire l’area docente: ${errore.message}`;
  }
}

document.querySelector('#menu-docente').addEventListener('click', evento => {
  if (evento.target.closest('[aria-disabled="true"]')) evento.preventDefault();
});
window.addEventListener('hashchange', () => mostraVista(true));
avvia();
