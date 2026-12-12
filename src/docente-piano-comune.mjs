import { classi } from './classi.mjs';
import { leggiCorso } from './contenuti.mjs?v=5';
import { api } from './docente-pubblicazione.mjs?v=11';
import { preparaPianoComune } from './pianificazione-comune.mjs';
import { riepilogaBozza } from './riepilogo-bozza.mjs';

const $ = id => document.getElementById(id);
function nodo(tag, testo) {
  const elemento = document.createElement(tag);
  if (testo !== undefined) elemento.textContent = testo;
  return elemento;
}
function opzione(valore, testo) {
  const elemento = nodo('option', testo);
  elemento.value = valore;
  return elemento;
}

export async function montaPianoComune() {
  const { programma, registri } = await api('bozza-comune');
  const stato = $('stato-piano-comune');
  const anteprima = $('anteprima-piano-comune');
  const conferma = $('pubblica-piano-comune');
  const campi = $('campi-piano-comune');
  const destinazioni = classi.map(({ id, nome }) => {
    const { testo, sha } = registri[id];
    const corso = leggiCorso(testo, programma.testo);
    const scelta = nodo('select');
    scelta.id = `comune-destinazione-${id}`;
    scelta.required = true;
    scelta.append(opzione('', 'Scegli una lezione'), opzione('nuova', 'Nuova lezione in coda'));
    corso.lezioni.forEach(({ titolo, stato }, i) => {
      if (stato === 'prevista') scelta.append(opzione(String(i), titolo));
    });
    const etichetta = nodo('label', `Lezione per ${nome}`);
    etichetta.htmlFor = scelta.id;
    $('destinazioni-comuni').append(etichetta, scelta);
    return { id, nome, corso, testo, sha, scelta };
  });

  const azioni = [];
  for (const [tipo, contenitore] of [['argomento', 'operazioni-argomenti'], ['richiamo', 'operazioni-richiami']]) {
    for (const { id, titolo, soloRegistro } of destinazioni[0].corso.programma.values()) {
      if (tipo === 'richiamo' && soloRegistro) continue;
      const riga = nodo('div');
      riga.className = 'piano-voce-comune';
      const scelte = nodo('div');
      scelte.className = 'piano-azioni-voce';
      const spunte = [['aggiungi', 'Aggiungi'], ['rimuovi', 'Rimuovi']].map(([valore, testo]) => {
        const spunta = nodo('input');
        spunta.type = 'checkbox';
        spunta.id = `comune-${tipo}-${id}-${valore}`;
        spunta.value = valore;
        spunta.setAttribute('aria-label', `${testo} ${tipo}: ${titolo}`);
        const etichetta = nodo('label');
        etichetta.className = 'piano-argomento';
        etichetta.append(spunta, nodo('span', testo));
        scelte.append(etichetta);
        return spunta;
      });
      for (const spunta of spunte) spunta.addEventListener('change', () => {
        if (spunta.checked) for (const altra of spunte) if (altra !== spunta) altra.checked = false;
      });
      riga.append(nodo('strong', titolo), scelte);
      $(contenitore).append(riga);
      azioni.push({ tipo, id, titolo, riga, azione: () => spunte.find(spunta => spunta.checked)?.value });
    }
  }
  $('filtro-piano-comune').addEventListener('input', evento => {
    const normalizza = testo => testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it');
    const filtro = normalizza(evento.target.value.trim());
    for (const { titolo, azione, riga } of azioni) riga.hidden = !azione() && !normalizza(titolo).includes(filtro);
  });

  let richiesta;
  let inCorso = false;
  let bloccata = false;
  let sporca = false;
  const avvisaUscita = evento => { evento.preventDefault(); evento.returnValue = ''; };
  $('classi-docente').addEventListener('click', evento => {
    if (!evento.target.closest('a') || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    if (inCorso || (sporca && !window.confirm('Uscire e scartare la pianificazione non pubblicata?'))) evento.preventDefault();
    else window.removeEventListener('beforeunload', avvisaUscita);
  });
  $('piano-comune').addEventListener('change', evento => {
    if (!evento.target.matches('select, input[type="checkbox"]')) return;
    sporca = azioni.some(({ azione }) => azione());
    if (sporca) window.addEventListener('beforeunload', avvisaUscita);
    else window.removeEventListener('beforeunload', avvisaUscita);
    richiesta = undefined;
    anteprima.hidden = true;
    if (!bloccata) stato.textContent = '';
  });
  $('piano-comune').addEventListener('submit', evento => {
    evento.preventDefault();
    if (inCorso || bloccata) return;
    try {
      const operazioni = azioni.map(({ tipo, id, azione }) => ({ tipo, id, azione: azione() }))
        .filter(({ azione }) => azione);
      const scelte = destinazioni.map(voce => {
        const valore = voce.scelta.value;
        if (!valore) throw new Error('Scegli una destinazione per entrambe le classi.');
        const indice = valore === 'nuova' ? 'nuova' : Number(valore);
        return { ...voce, indice, piano: preparaPianoComune(voce.corso, indice, operazioni) };
      });
      richiesta = {
        programma: programma.sha, operazioni,
        destinazioni: Object.fromEntries(scelte.map(({ id, indice, sha }) => [id, { indice, sha }])),
      };
      const riepilogo = $('riepilogo-piano-comune');
      riepilogo.replaceChildren();
      for (const { nome, testo, piano } of scelte) {
        riepilogo.append(nodo('h3', `${nome} → ${piano.titolo}`));
        for (const nota of piano.note) riepilogo.append(nodo('p', nota));
        if (piano.markdown === null) riepilogo.append(nodo('p', 'Registro invariato.'));
        else for (const { titolo, dettagli } of riepilogaBozza(testo, piano.markdown)) {
          const lista = nodo('ul');
          for (const dettaglio of dettagli) lista.append(nodo('li', dettaglio));
          riepilogo.append(nodo('h4', titolo), lista);
        }
      }
      conferma.disabled = !scelte.some(({ piano }) => piano.markdown !== null);
      anteprima.hidden = false;
      stato.textContent = '';
      $('titolo-anteprima-comune').focus();
    } catch (errore) {
      richiesta = undefined;
      anteprima.hidden = true;
      stato.textContent = errore.message;
      stato.focus();
    }
  });
  conferma.addEventListener('click', async () => {
    if (conferma.disabled || !richiesta || inCorso || bloccata) return;
    inCorso = conferma.disabled = campi.disabled = true;
    stato.textContent = 'Pubblicazione in corso…';
    try {
      const { commit, url } = await api('pubblica-comune', richiesta);
      sporca = false;
      window.removeEventListener('beforeunload', avvisaUscita);
      bloccata = true;
      anteprima.hidden = true;
      const link = nodo('a', `Commit ${commit.slice(0, 7)}`);
      link.href = url;
      const ricomincia = nodo('a', 'Prepara un’altra modifica comune');
      ricomincia.href = '?piano=entrambe';
      stato.replaceChildren('Pianificazione salvata. Attendi il deploy di Pages. ', link, ' · ', ricomincia);
    } catch (errore) {
      bloccata = [401, 409].includes(errore.stato);
      stato.textContent = errore.message;
    } finally {
      inCorso = false;
      campi.disabled = conferma.disabled = bloccata;
      stato.focus();
    }
  });
}
