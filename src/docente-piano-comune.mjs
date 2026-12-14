import { classi } from './classi.mjs';
import { leggiCorso } from './contenuti.mjs?v=5';
import { api } from './docente-pubblicazione.mjs?v=22';
import { preparaPianoComune } from './pianificazione-comune.mjs?v=22';
import { assegnazioni } from './pianificazione.mjs?v=9';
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
  const anteprima = $('anteprima-bozza-comune');
  const dialogo = $('anteprima-piano-comune');
  const esito = $('esito-piano-comune');
  const salva = $('salva-piano-comune');
  const apri = $('apri-piano-comune');
  const indietro = $('indietro-piano-comune');
  const conferma = $('pubblica-piano-comune');
  const campi = $('campi-piano-comune');
  const destinazioni = classi.map(({ id, nome }) => {
    const { testo, sha } = registri[id];
    const corso = leggiCorso(testo, programma.testo);
    const scelta = nodo('select');
    scelta.id = `comune-destinazione-${id}`;
    scelta.append(opzione('', 'Nessuna lezione selezionata'), opzione('nuova', 'Nuova lezione in coda'));
    corso.lezioni.forEach(({ titolo, stato }, i) => {
      if (stato === 'prevista') scelta.append(opzione(String(i), titolo));
    });
    const etichetta = nodo('label', `Lezione per ${nome}`);
    etichetta.htmlFor = scelta.id;
    $('destinazioni-comuni').append(etichetta, scelta);
    return { id, nome, corso, testo, sha, scelta, valore: '', assegnate: assegnazioni(corso.lezioni), celle: [] };
  });

  for (const [tipo, contenitore] of [['argomento', 'operazioni-argomenti'], ['richiamo', 'operazioni-richiami']]) {
    for (const { id, titolo, soloRegistro } of destinazioni[0].corso.programma.values()) {
      if (tipo === 'richiamo' && soloRegistro) continue;
      const riga = nodo('div');
      riga.className = 'piano-voce-comune';
      const scelte = nodo('div');
      scelte.className = 'piano-classi-voce';
      for (const classe of destinazioni) {
        const spunta = nodo('input');
        spunta.type = 'checkbox';
        spunta.id = `comune-${tipo}-${id}-${classe.id}`;
        spunta.setAttribute('aria-label', `${classe.nome}: ${titolo} (${tipo})`);
        const etichetta = nodo('label');
        etichetta.className = 'piano-argomento';
        etichetta.dataset.classe = classe.id;
        const testo = nodo('span', classe.nome);
        const dettaglio = nodo('small');
        dettaglio.id = `${spunta.id}-stato`;
        spunta.setAttribute('aria-describedby', dettaglio.id);
        testo.append(dettaglio);
        etichetta.append(spunta, testo);
        scelte.append(etichetta);
        classe.celle.push({ tipo, id, spunta, dettaglio, iniziale: false });
      }
      riga.append(nodo('strong', titolo), scelte);
      $(contenitore).append(riga);
    }
  }
  const modificata = ({ spunta, iniziale }) => !spunta.disabled && spunta.checked !== iniziale;
  function mostraClasse(classe) {
    const selezionata = classe.valore !== '';
    const lezione = selezionata ? classe.corso.lezioni[classe.valore] : undefined;
    for (const cella of classe.celle) {
      const { tipo, id, spunta, dettaglio } = cella;
      const origine = tipo === 'argomento' ? classe.assegnate.get(id) : undefined;
      const richiami = tipo === 'richiamo' ? classe.corso.lezioni.filter(voce => voce !== lezione &&
        voce.richiami?.some(argomento => argomento.id === id)) : [];
      cella.iniziale = Boolean(lezione && (tipo === 'argomento' ? origine === lezione :
        lezione.richiami?.some(voce => voce.id === id)));
      spunta.checked = cella.iniziale;
      spunta.disabled = !selezionata || origine?.stato === 'svolta';
      const posizione = origine?.stato === 'svolta' ? `Già svolto · ${origine.titolo}` :
        cella.iniziale ? 'In questa lezione' : origine ? `Previsto · ${origine.titolo}` : '';
      const altrove = richiami.length ? `Richiamo in: ${richiami.map(({ titolo }) => titolo).join('; ')}` : '';
      dettaglio.textContent = [posizione, altrove].filter(Boolean).join(' · ') ||
        (selezionata ? 'Non in questa lezione' : 'Nessuna lezione selezionata');
    }
  }
  for (const classe of destinazioni) mostraClasse(classe);

  let bozza;
  const avvisaUscita = evento => { evento.preventDefault(); evento.returnValue = ''; };
  $('piano-comune').addEventListener('change', evento => {
    const classe = destinazioni.find(({ scelta }) => scelta === evento.target);
    if (classe && classe.scelta.value !== classe.valore) {
      if (classe.celle.some(modificata) && !window.confirm(`Cambiare lezione per ${classe.nome} e scartare le modifiche a quella destinazione?`)) {
        classe.scelta.value = classe.valore;
        return;
      }
      classe.valore = classe.scelta.value;
      mostraClasse(classe);
    }
    bozza = undefined;
    anteprima.hidden = true;
    apri.disabled = true;
    salva.disabled = !destinazioni.some(({ valore, celle }) => valore === 'nuova' || celle.some(modificata));
    if (salva.disabled) window.removeEventListener('beforeunload', avvisaUscita);
    else window.addEventListener('beforeunload', avvisaUscita);
    stato.textContent = salva.disabled ? '' : 'Modifiche da salvare nella bozza.';
  });

  $('piano-comune').addEventListener('submit', evento => {
    evento.preventDefault();
    if (salva.disabled || campi.disabled) return;
    try {
      const scelte = destinazioni.filter(({ valore }) => valore !== '').map(voce => {
        const indice = voce.valore === 'nuova' ? 'nuova' : Number(voce.valore);
        const operazioni = voce.celle.filter(modificata).map(({ tipo, id, spunta }) => ({
          tipo, id, azione: spunta.checked ? 'aggiungi' : 'rimuovi',
        }));
        return { ...voce, indice, operazioni, piano: preparaPianoComune(voce.corso, indice, operazioni) };
      }).filter(({ piano }) => piano.markdown !== null);
      if (!scelte.length) throw new Error('Nessuna modifica da pubblicare.');
      const riepilogo = document.createDocumentFragment();
      for (const { nome, testo, piano } of scelte) {
        riepilogo.append(nodo('h3', `${nome} → ${piano.titolo}`));
        for (const nota of piano.note) riepilogo.append(nodo('p', nota));
        for (const { titolo, dettagli } of riepilogaBozza(testo, piano.markdown)) {
          const lista = nodo('ul');
          for (const dettaglio of dettagli) lista.append(nodo('li', dettaglio));
          riepilogo.append(nodo('h4', titolo), lista);
        }
      }
      bozza = {
        programma: programma.sha,
        destinazioni: Object.fromEntries(scelte.map(({ id, indice, sha, operazioni }) => [id, { indice, sha, operazioni }])),
      };
      $('modifiche-bozza-comune').replaceChildren(riepilogo.cloneNode(true));
      $('riepilogo-piano-comune').replaceChildren(riepilogo);
      anteprima.hidden = false;
      salva.disabled = true;
      apri.disabled = false;
      stato.textContent = `Bozza salvata in questa pagina per ${scelte.map(({ nome }) => nome).join(' e ')}. Non ancora pubblicata.`;
      $('titolo-bozza-comune').focus();
    } catch (errore) {
      stato.textContent = errore.message;
      stato.focus();
    }
  });

  apri.addEventListener('click', () => {
    if (!bozza) return;
    esito.textContent = '';
    dialogo.showModal();
  });
  indietro.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('cancel', evento => {
    if (indietro.disabled) evento.preventDefault();
  });
  conferma.addEventListener('click', async () => {
    if (conferma.disabled || !bozza) return;
    indietro.disabled = conferma.disabled = true;
    esito.textContent = 'Pubblicazione in corso…';
    try {
      const { commit, url } = await api('pubblica-comune', bozza);
      window.removeEventListener('beforeunload', avvisaUscita);
      bozza = undefined;
      anteprima.hidden = true;
      campi.disabled = apri.disabled = true;
      dialogo.close();
      const link = nodo('a', `Commit ${commit.slice(0, 7)}`);
      link.href = url;
      const ricomincia = nodo('a', 'Prepara un’altra modifica');
      ricomincia.href = '?piano=entrambe#gestisci';
      stato.replaceChildren('Pianificazione pubblicata. Attendi il deploy di Pages. ', link, ' · ', ricomincia);
      stato.focus();
    } catch (errore) {
      esito.textContent = errore.message;
      indietro.disabled = false;
      conferma.disabled = [401, 409].includes(errore.stato);
      if (conferma.disabled) {
        campi.disabled = apri.disabled = true;
        stato.textContent = errore.message;
      }
    }
  });
}
