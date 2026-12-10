import { leggiCorso } from './contenuti.mjs?v=5';
import { montaPianificazione } from './docente-pianificazione.mjs?v=7';
import { preparaPubblicazione } from './docente-pubblicazione.mjs';
import { lezionePreselezionata, testoPerEsse3 } from './registro.mjs';

const registro = document.querySelector('#registro');
const stato = document.querySelector('#stato-registro');
const strumenti = document.querySelector('#strumenti-registro');
const scelta = document.querySelector('#scelta-lezione');
const campo = document.querySelector('#testo-registro');
const copia = document.querySelector('#copia-registro');
const esito = document.querySelector('#esito-copia');
let lezioni;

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

async function leggiFile(nome) {
  const url = new URL(`../contenuti/${nome}`, import.meta.url);
  url.search = new URL(import.meta.url).search;
  const risposta = await fetch(url, { cache: 'no-cache' });
  if (!risposta.ok) throw new Error(`${nome}: HTTP ${risposta.status}`);
  return risposta.text();
}

function mostraRegistro(chiusa) {
  if (!lezioni.length) {
    stato.textContent = 'Non ci sono ancora lezioni nella checklist.';
    return;
  }
  scelta.replaceChildren();
  for (const [indice, lezione] of lezioni.entries()) {
    const opzione = document.createElement('option');
    opzione.value = String(indice);
    opzione.textContent = `${lezione.titolo} (${lezione.stato})`;
    scelta.append(opzione);
  }
  scelta.value = String(chiusa ? lezioni.indexOf(chiusa) : lezionePreselezionata(lezioni));
  aggiornaRegistro();
  stato.textContent = chiusa ? 'Anteprima dalla bozza locale non pubblicata.' : '';
  strumenti.hidden = false;
}

async function avvia() {
  try {
    const pubblicazioneDiretta = document.documentElement.dataset.pubblicazioneDocente === 'github';
    const pubblicazione = pubblicazioneDiretta ? await preparaPubblicazione() : undefined;
    if (pubblicazioneDiretta && !pubblicazione) {
      stato.textContent = 'Accedi con GitHub per consultare le lezioni in questa pagina.';
      document.querySelector('#stato-piano').textContent = 'L’editor è disponibile dopo l’accesso.';
      return;
    }
    const sorgenti = pubblicazione ? [pubblicazione.lezioni, pubblicazione.programma]
      : await Promise.all([leggiFile('lezioni.md'), leggiFile('programma.md')]);
    const corso = leggiCorso(...sorgenti);
    lezioni = corso.lezioni;
    montaPianificazione(corso, mostraRegistro, pubblicazione?.aggiorna);
    mostraRegistro();
  } catch (errore) {
    console.error(errore);
    stato.textContent = 'Non è stato possibile leggere la checklist. Verifica i file su GitHub e ricarica.';
    document.querySelector('#stato-piano').textContent = `Pianificazione non disponibile: ${errore.message}`;
  } finally {
    registro.setAttribute('aria-busy', 'false');
    document.querySelector('#pianificazione').setAttribute('aria-busy', 'false');
  }
}

avvia();
