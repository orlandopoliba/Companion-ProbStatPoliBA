import { leggiCorso } from './contenuti.mjs?v=5';
import { montaChiusura } from './docente-chiusura.mjs?v=8';
import { montaPianificazione } from './docente-pianificazione.mjs?v=8';
import { preparaPubblicazione } from './docente-pubblicazione.mjs?v=8';
import { scriviLezioni } from './pianificazione.mjs?v=5';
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
  const richiesta = location.hash.slice(1);
  const autenticata = Boolean(aggiornaChiusura && aggiornaPianificazione);
  const vista = !autenticata ? 'accedi' : ['accedi', 'chiudi', 'gestisci'].includes(richiesta) ? richiesta : 'chiudi';
  if (vista === 'chiudi') aggiornaChiusura();
  if (vista === 'gestisci') aggiornaPianificazione();
  for (const voce of menu) {
    const nome = voce.getAttribute('href').slice(1);
    const sezione = document.getElementById(`vista-${nome}`);
    voce.hidden = !autenticata && nome !== 'accedi';
    sezione.hidden = nome !== vista;
    if (nome === vista) {
      voce.setAttribute('aria-current', 'page');
      if (focalizza) {
        const titolo = sezione.querySelector('h1');
        titolo.tabIndex = -1;
        titolo.focus();
      }
    } else voce.removeAttribute('aria-current');
  }
}

async function avvia() {
  try {
    const pubblicazione = await preparaPubblicazione();
    if (!pubblicazione) return;
    const corso = leggiCorso(pubblicazione.lezioni, pubblicazione.programma);
    lezioni = corso.lezioni;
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
    mostraVista();
  } catch (errore) {
    console.error(errore);
    document.querySelector('#stato-accesso-docente').textContent = `Non è stato possibile aprire l’area docente: ${errore.message}`;
  }
}

window.addEventListener('hashchange', () => mostraVista(true));
avvia();
