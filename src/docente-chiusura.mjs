import { prossimaLezione } from './contenuti.mjs?v=5';
import { assegnazioni } from './pianificazione.mjs?v=9';
import { chiudiLezione, preparaChiusura } from './chiusura.mjs?v=9';
import { giornoARoma } from './date.mjs';

const $ = id => document.getElementById(id);
const normalizza = testo => testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it');

export function montaChiusura({ lezioni, programma }, conclusa) {
  const editor = $('editor-chiusura');
  const titolo = $('titolo-chiusura');
  const filtro = $('cerca-chiusura');
  const data = $('data-chiusura');
  const elenco = $('argomenti-svolti');
  const riepilogo = $('riepilogo-chiusura');
  const conferma = $('conferma-chiusura');
  const esito = $('esito-chiusura');
  let corrente;
  const variazioni = new Map();

  function selezione() {
    const spuntati = new Set(corrente.argomenti.map(({ id }) => id));
    for (const [id, spuntato] of variazioni) {
      if (spuntato) spuntati.add(id);
      else spuntati.delete(id);
    }
    return spuntati;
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
      rigaRiepilogo('La selezione non è più disponibile. Ripristina le spunte e riprova.');
      return;
    }
    if (piano.esito === 'data-non-valida') rigaRiepilogo('Indica una data di svolgimento valida.');
    rigaRiepilogo(`Argomenti svolti: ${piano.svolti.length}.`);
    if (piano.rinviati.length) {
      const nomi = piano.rinviati.map(({ titolo: nome }) => nome).join('; ');
      if (piano.successiva) rigaRiepilogo(`Rinviati a «${piano.successiva.titolo}»: ${nomi}.`);
      else {
        rigaRiepilogo(`Da rinviare: ${nomi}.`);
        rigaRiepilogo('Prima di chiudere, crea una lezione successiva nella scheda Gestisci.');
      }
    }
    if (piano.anticipati.length) {
      rigaRiepilogo(`Da togliere dalle lezioni future: ${piano.anticipati.map(({ titolo: nome }) => nome).join('; ')}.`);
    }
  }

  function aggiornaRiepilogo() {
    if (corrente) mostraRiepilogo(preparaChiusura(lezioni, programma, corrente, selezione(), data.value));
  }

  function mostraArgomenti() {
    const query = normalizza(filtro.value.trim());
    const proprietarie = assegnazioni(lezioni);
    const spuntati = selezione();
    const frammento = document.createDocumentFragment();
    for (const { id, titolo: nome, soloRegistro } of programma.values()) {
      const origine = proprietarie.get(id);
      if (origine?.stato === 'svolta' || (query && !normalizza(nome).includes(query))) continue;
      const riga = document.createElement('label');
      riga.className = 'piano-argomento';
      const spunta = document.createElement('input');
      spunta.type = 'checkbox';
      spunta.id = `svolto-${id}`;
      spunta.checked = spuntati.has(id);
      const testo = document.createElement('span');
      testo.textContent = nome;
      const dettaglio = document.createElement('small');
      const piano = origine === corrente ? 'Previsto per questa lezione' : origine ? `Previsto · ${origine.titolo}` : 'Non ancora pianificato';
      dettaglio.textContent = soloRegistro ? `${piano} · Solo registro` : piano;
      testo.append(dettaglio);
      spunta.addEventListener('change', () => {
        variazioni.set(id, spunta.checked);
        aggiornaRiepilogo();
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

  function aggiorna() {
    const prossima = prossimaLezione(lezioni);
    if (prossima !== corrente) {
      variazioni.clear();
      filtro.value = '';
      corrente = prossima;
      data.value = corrente ? giornoARoma() : '';
    }
    editor.hidden = !corrente;
    $('stato-chiusura').textContent = corrente ? '' : 'Non ci sono lezioni previste da chiudere.';
    if (!corrente) return;
    titolo.textContent = `Prossima lezione: ${corrente.titolo}`;
    mostraArgomenti();
    aggiornaRiepilogo();
  }

  filtro.addEventListener('input', mostraArgomenti);
  data.addEventListener('input', aggiornaRiepilogo);
  $('annulla-chiusura').addEventListener('click', () => {
    variazioni.clear();
    aggiorna();
  });
  conferma.addEventListener('click', () => {
    if (!corrente || conferma.disabled) return;
    const lezione = corrente;
    const risultato = chiudiLezione(lezioni, programma, lezione, selezione(), data.value);
    if (risultato.esito !== 'ok') {
      mostraRiepilogo(risultato);
      return;
    }
    conclusa(lezione);
    aggiorna();
    esito.textContent = `«${lezione.titolo}» è svolta nella bozza. La copia per Esse3 è aggiornata. Usa «Pubblica su GitHub» per salvare.`;
    esito.focus();
  });
  return aggiorna;
}
