import { leggiCorso } from './contenuti.mjs?v=5';
import { montaChiusura } from './docente-chiusura.mjs?v=9';
import { montaPianificazione } from './docente-pianificazione.mjs?v=9';
import { montaEsse3 } from './docente-esse3.mjs?v=15';
import { montaPianoComune } from './docente-piano-comune.mjs?v=13';
import { classi, leggiClasse } from './classi.mjs';
import { preparaPubblicazione } from './docente-pubblicazione.mjs?v=11';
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
let pianoComuneAttivo = false;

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
  if (pianoComuneAttivo) return;
  const richiesta = location.hash.slice(1);
  const autenticata = Boolean(aggiornaChiusura && aggiornaPianificazione);
  const vista = !autenticata ? 'accedi' : ['accedi', 'chiudi', 'gestisci', 'esse3'].includes(richiesta) ? richiesta : 'chiudi';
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

function mostraClassi(classe, comune) {
  const selettore = document.querySelector('#classi-docente');
  const elenco = selettore.querySelector('nav');
  for (const { id, nome } of classi) {
    const voce = document.createElement('a');
    voce.href = `?classe=${id}`;
    voce.textContent = nome;
    if (id === classe?.id) voce.setAttribute('aria-current', 'page');
    elenco.append(voce);
  }
  const insieme = document.createElement('a');
  insieme.href = '?piano=entrambe';
  insieme.textContent = 'Pianifica per entrambe';
  if (comune) insieme.setAttribute('aria-current', 'page');
  elenco.append(insieme);
  selettore.hidden = false;
  if (!classe) return;
  document.querySelector('#classe-docente-attiva').textContent = `Classe ${classe.nome}`;
  document.querySelector('#titolo-pubblicazione').textContent = `Riepilogo prima di pubblicare · ${classe.nome}`;
  const correzione = document.querySelector('#correggi-registro');
  correzione.href = `https://github.com/orlandopoliba/Companion-ProbStatPoliBA/edit/main/contenuti/${classe.registro}`;
  correzione.textContent = `Correggi il registro ${classe.nome}`;
  document.title = `Area docente · ${classe.nome} · Probabilità e Statistica`;
}

async function avvia() {
  try {
    const classe = leggiClasse(location.search);
    const comune = !classe && new URLSearchParams(location.search).get('piano') === 'entrambe';
    const pubblicazione = await preparaPubblicazione(classe);
    if (!pubblicazione) return;
    mostraClassi(classe, comune);
    if (comune) {
      await montaPianoComune();
      pianoComuneAttivo = true;
      document.querySelector('#vista-accedi').hidden = true;
      document.querySelector('#menu-docente').hidden = true;
      document.querySelector('#vista-piano-comune').hidden = false;
      document.querySelector('#classe-docente-attiva').textContent = 'Pianificazione per A-K e L-Z';
      return;
    }
    if (!classe) return;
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
    mostraVista();
  } catch (errore) {
    console.error(errore);
    document.querySelector('#stato-accesso-docente').textContent = `Non è stato possibile aprire l’area docente: ${errore.message}`;
  }
}

window.addEventListener('hashchange', () => mostraVista(true));
avvia();
