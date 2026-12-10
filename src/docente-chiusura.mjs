import { prossimaLezione } from './contenuti.mjs?v=5';
import { assegnazioni } from './pianificazione.mjs?v=5';
import { chiudiLezione, preparaChiusura } from './chiusura.mjs';

const $ = id => document.getElementById(id);
const normalizza = testo => testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it');

export function montaChiusura({ lezioni, programma }, { cambiaVista, conclusa }) {
  const apri = $('apri-chiusura');
  const editor = $('editor-chiusura');
  const titolo = $('titolo-chiusura');
  const filtro = $('cerca-chiusura');
  const elenco = $('argomenti-svolti');
  const riepilogo = $('riepilogo-chiusura');
  const conferma = $('conferma-chiusura');
  const esito = $('esito-chiusura');
  let corrente;
  let selezione;

  function aggiornaPulsante() {
    apri.hidden = Boolean(corrente) || !prossimaLezione(lezioni);
  }

  function rigaRiepilogo(testo) {
    const riga = document.createElement('p');
    riga.textContent = testo;
    riepilogo.append(riga);
  }

  function mostraRiepilogo(piano) {
    riepilogo.replaceChildren();
    conferma.disabled = piano.esito !== 'ok';
    if (piano.esito === 'non-disponibile') {
      rigaRiepilogo('La lezione o gli argomenti selezionati non sono più disponibili. Annulla e riprova.');
      return;
    }
    rigaRiepilogo(`Argomenti svolti: ${piano.svolti.length}.`);
    if (piano.rinviati.length) {
      const nomi = piano.rinviati.map(({ titolo: nome }) => nome).join('; ');
      if (piano.successiva) rigaRiepilogo(`Rinviati a «${piano.successiva.titolo}»: ${nomi}.`);
      else {
        rigaRiepilogo(`Da rinviare: ${nomi}.`);
        rigaRiepilogo('Prima di chiudere, annulla questa operazione e crea una lezione successiva.');
      }
    }
    if (piano.anticipati.length) {
      rigaRiepilogo(`Da togliere dalle lezioni future: ${piano.anticipati.map(({ titolo: nome }) => nome).join('; ')}.`);
    }
  }

  function mostraArgomenti() {
    const query = normalizza(filtro.value.trim());
    const proprietarie = assegnazioni(lezioni);
    const frammento = document.createDocumentFragment();
    for (const { id, titolo: nome, soloRegistro } of programma.values()) {
      const origine = proprietarie.get(id);
      if (origine?.stato === 'svolta' || (query && !normalizza(nome).includes(query))) continue;
      const riga = document.createElement('label');
      riga.className = 'piano-argomento';
      const spunta = document.createElement('input');
      spunta.type = 'checkbox';
      spunta.id = `svolto-${id}`;
      spunta.checked = selezione.has(id);
      const testo = document.createElement('span');
      testo.textContent = nome;
      const dettaglio = document.createElement('small');
      const piano = origine === corrente ? 'Previsto per questa lezione' : origine ? `Previsto · ${origine.titolo}` : 'Non ancora pianificato';
      dettaglio.textContent = soloRegistro ? `${piano} · Solo registro` : piano;
      testo.append(dettaglio);
      spunta.addEventListener('change', () => {
        if (spunta.checked) selezione.add(id);
        else selezione.delete(id);
        mostraRiepilogo(preparaChiusura(lezioni, programma, corrente, selezione));
      });
      riga.append(spunta, testo);
      frammento.append(riga);
    }
    if (!frammento.childNodes.length) {
      const vuoto = document.createElement('p');
      vuoto.textContent = query ? 'Nessun argomento trovato.' : 'Non ci sono altri argomenti da svolgere.';
      frammento.append(vuoto);
    }
    elenco.replaceChildren(frammento);
  }

  function esci() {
    corrente = undefined;
    selezione = undefined;
    editor.hidden = true;
    cambiaVista(false);
    aggiornaPulsante();
  }

  apri.addEventListener('click', () => {
    corrente = prossimaLezione(lezioni);
    if (!corrente) return;
    selezione = new Set(corrente.argomenti.map(({ id }) => id));
    titolo.textContent = `Chiudi «${corrente.titolo}»`;
    filtro.value = '';
    esito.textContent = '';
    editor.hidden = false;
    cambiaVista(true);
    aggiornaPulsante();
    mostraArgomenti();
    mostraRiepilogo(preparaChiusura(lezioni, programma, corrente, selezione));
    titolo.focus();
  });
  filtro.addEventListener('input', mostraArgomenti);
  $('annulla-chiusura').addEventListener('click', () => {
    esci();
    apri.focus();
  });
  conferma.addEventListener('click', () => {
    const lezione = corrente;
    const risultato = chiudiLezione(lezioni, programma, lezione, selezione);
    if (risultato.esito !== 'ok') {
      mostraRiepilogo(risultato);
      return;
    }
    esci();
    conclusa(lezione);
    esito.textContent = `«${lezione.titolo}» è svolta nella bozza. Copia per Esse3 e Markdown sono aggiornati.`;
    esito.focus();
  });
  aggiornaPulsante();
  return aggiornaPulsante;
}
