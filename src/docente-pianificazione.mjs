import { prossimaLezione } from './contenuti.mjs?v=5';
import { nuovaLezione, assegnazioni, cambiaArgomentoPrevisto, cambiaRichiamo, scriviLezioni } from './pianificazione.mjs?v=5';
import { montaChiusura } from './docente-chiusura.mjs';

const $ = id => document.getElementById(id);
const normalizza = testo => testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it');

export function montaPianificazione({ lezioni, programma, titoloChecklist }, dopoChiusura, dopoBozza) {
  const scelta = $('scelta-piano');
  const titolo = $('titolo-lezione');
  const data = $('data-lezione');
  const filtro = $('cerca-argomento');
  const esito = $('esito-piano');
  const esporta = $('esporta-piano');
  const markdown = $('markdown-piano');
  const copia = $('copia-piano');
  const esitoMarkdown = $('esito-markdown');
  let attiva = prossimaLezione(lezioni);
  let bozzaModificata = false;

  function aggiornaMarkdown() {
    bozzaModificata = true;
    esporta.hidden = false;
    try {
      markdown.value = scriviLezioni(lezioni, titoloChecklist);
      copia.disabled = false;
      esitoMarkdown.textContent = '';
    } catch (errore) {
      markdown.value = '';
      copia.disabled = true;
      esitoMarkdown.textContent = errore.message;
    }
    dopoBozza?.(markdown.value);
  }

  function aggiornaOpzioni() {
    const prossima = prossimaLezione(lezioni);
    scelta.replaceChildren();
    lezioni.forEach((lezione, indice) => {
      if (lezione.stato !== 'prevista') return;
      const opzione = document.createElement('option');
      opzione.value = String(indice);
      opzione.textContent = `${lezione.titolo.trim() || 'Lezione senza titolo'}${lezione === prossima ? ' · Prossima' : ''}`;
      scelta.append(opzione);
    });
    if (attiva) scelta.value = String(lezioni.indexOf(attiva));
  }

  function renderChecklist(focusId) {
    const query = normalizza(filtro.value.trim());
    const proprietarie = assegnazioni(lezioni);
    const richiami = new Map((attiva.richiami ?? []).map(({ id }, i) => [id, i + 1]));
    $('conteggio-argomenti').textContent = `(${attiva.argomenti.length})`;
    $('conteggio-richiami').textContent = richiami.size ? `(${richiami.size})` : '(automatici)';

    for (const [contenitore, manuali] of [[$('argomenti-previsti'), false], [$('richiami-previsti'), true]]) {
      const frammento = document.createDocumentFragment();
      for (const { id, titolo: nome, soloRegistro } of programma.values()) {
        if (manuali && soloRegistro) continue;
        if (query && !normalizza(nome).includes(query)) continue;
        const assegnata = proprietarie.get(id);
        const riga = document.createElement('label');
        riga.className = 'piano-argomento';
        const spunta = document.createElement('input');
        spunta.type = 'checkbox';
        spunta.id = `${manuali ? 'richiamo' : 'argomento'}-${id}`;
        spunta.checked = manuali ? richiami.has(id) : assegnata === attiva;
        spunta.disabled = !manuali && assegnata?.stato === 'svolta';
        const testo = document.createElement('span');
        testo.textContent = manuali && richiami.has(id) ? `${richiami.get(id)}. ${nome}` : nome;
        const note = soloRegistro ? ['Solo registro'] : [];
        if (assegnata && (manuali || assegnata !== attiva)) {
          note.push(assegnata.stato === 'svolta' ? `Già svolto · ${assegnata.titolo}` : `Previsto · ${assegnata.titolo}`);
        }
        if (note.length) {
          const dettaglio = document.createElement('small');
          dettaglio.textContent = note.join(' · ');
          testo.append(dettaglio);
        }
        spunta.addEventListener('change', () => {
          esito.textContent = '';
          if (manuali) {
            cambiaRichiamo(attiva, programma, id, spunta.checked);
          } else {
            const risultato = cambiaArgomentoPrevisto(lezioni, programma, attiva, id, spunta.checked);
            if (risultato.esito === 'da-spostare') {
              if (!window.confirm(`Spostare «${nome}» da «${risultato.origine.titolo}» a «${attiva.titolo}»?`)) {
                spunta.checked = false;
                return;
              }
              cambiaArgomentoPrevisto(lezioni, programma, attiva, id, true, true);
              esito.textContent = `Argomento spostato da «${risultato.origine.titolo}».`;
            }
          }
          aggiornaMarkdown();
          renderChecklist(spunta.id);
        });
        riga.append(spunta, testo);
        frammento.append(riga);
      }
      if (!frammento.childNodes.length) {
        const vuoto = document.createElement('p');
        vuoto.textContent = query ? 'Nessun argomento trovato.' : 'Il programma non contiene ancora argomenti.';
        frammento.append(vuoto);
      }
      contenitore.replaceChildren(frammento);
    }
    if (focusId) $(focusId)?.focus({ preventScroll: true });
  }

  function mostraLezione() {
    $('editor-lezione').hidden = !attiva;
    $('stato-piano').textContent = attiva ? '' : 'Non ci sono lezioni previste. Puoi crearne una.';
    if (!attiva) return;
    titolo.value = attiva.titolo;
    data.value = attiva.data ?? '';
    esito.textContent = '';
    aggiornaOpzioni();
    renderChecklist();
  }

  const aggiornaChiusura = montaChiusura({ lezioni, programma }, {
    cambiaVista(aperta) {
      $('nuova-lezione').hidden = aperta;
      $('editor-lezione').hidden = aperta || !attiva;
      esporta.hidden = aperta || !bozzaModificata;
    },
    conclusa(lezione) {
      if (attiva === lezione) attiva = prossimaLezione(lezioni);
      mostraLezione();
      aggiornaMarkdown();
      dopoChiusura(lezione);
    },
  });

  $('nuova-lezione').addEventListener('click', () => {
    attiva = nuovaLezione(lezioni);
    lezioni.push(attiva);
    filtro.value = '';
    mostraLezione();
    aggiornaMarkdown();
    aggiornaChiusura();
    titolo.focus();
  });
  scelta.addEventListener('change', () => {
    attiva = lezioni[Number(scelta.value)];
    mostraLezione();
  });
  titolo.addEventListener('input', () => {
    attiva.titolo = titolo.value;
    aggiornaMarkdown();
  });
  titolo.addEventListener('change', aggiornaOpzioni);
  data.addEventListener('change', () => {
    if (data.value) attiva.data = data.value;
    else delete attiva.data;
    aggiornaMarkdown();
  });
  filtro.addEventListener('input', () => renderChecklist());
  copia.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(markdown.value);
      esitoMarkdown.textContent = 'Markdown copiato. Incollalo nell’editor di GitHub.';
    } catch {
      markdown.focus();
      markdown.select();
      esitoMarkdown.textContent = 'Copia automatica non disponibile. Copia manualmente il testo selezionato.';
    }
  });

  $('strumenti-piano').hidden = false;
  mostraLezione();
}
