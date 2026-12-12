import { classi } from './classi.mjs';
import { leggiCorso } from './contenuti.mjs?v=5';
import { api } from './docente-pubblicazione.mjs?v=11';
import { preparaPianoComune } from './pianificazione-comune.mjs?v=13';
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
    return { id, nome, corso, testo, sha, scelta, valore: '', assegnate: assegnazioni(corso.lezioni), celle: [] };
  });

  const azioni = [];
  for (const [tipo, contenitore] of [['argomento', 'operazioni-argomenti'], ['richiamo', 'operazioni-richiami']]) {
    for (const { id, titolo, soloRegistro } of destinazioni[0].corso.programma.values()) {
      if (tipo === 'richiamo' && soloRegistro) continue;
      const riga = nodo('div');
      riga.className = 'piano-voce-comune';
      const scelte = nodo('div');
      scelte.className = 'piano-classi-voce';
      const celle = destinazioni.map(classe => {
        const spunta = nodo('input');
        spunta.type = 'checkbox';
        spunta.id = `comune-${tipo}-${id}-${classe.id}`;
        spunta.setAttribute('aria-label', `${classe.nome}: ${titolo} (${tipo})`);
        const etichetta = nodo('label');
        etichetta.className = 'piano-argomento';
        const testo = nodo('span', classe.nome);
        const dettaglio = nodo('small');
        dettaglio.id = `${spunta.id}-stato`;
        spunta.setAttribute('aria-describedby', dettaglio.id);
        testo.append(dettaglio);
        etichetta.append(spunta, testo);
        scelte.append(etichetta);
        const cella = { tipo, id, spunta, dettaglio, iniziale: false };
        classe.celle.push(cella);
        return cella;
      });
      riga.append(nodo('strong', titolo), scelte);
      $(contenitore).append(riga);
      azioni.push({ titolo, riga, celle });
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
        (selezionata ? 'Non in questa lezione' : 'Scegli una lezione');
    }
  }
  const filtro = $('filtro-piano-comune');
  function filtra() {
    const normalizza = testo => testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it');
    const query = normalizza(filtro.value.trim());
    for (const { titolo, celle, riga } of azioni) riga.hidden = !celle.some(modificata) && !normalizza(titolo).includes(query);
  }
  for (const classe of destinazioni) mostraClasse(classe);
  filtro.addEventListener('input', filtra);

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
    const classe = destinazioni.find(({ scelta }) => scelta === evento.target);
    if (classe && classe.scelta.value !== classe.valore) {
      if (classe.celle.some(modificata) && !window.confirm(`Cambiare lezione per ${classe.nome} e scartare le modifiche a quella destinazione?`)) {
        classe.scelta.value = classe.valore;
        return;
      }
      classe.valore = classe.scelta.value;
      mostraClasse(classe);
    } else if (!evento.target.matches('input[type="checkbox"]')) return;
    sporca = destinazioni.some(({ celle }) => celle.some(modificata));
    filtra();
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
      const scelte = destinazioni.map(voce => {
        const { valore, celle } = voce;
        if (!valore) throw new Error('Scegli una destinazione per entrambe le classi.');
        const indice = valore === 'nuova' ? 'nuova' : Number(valore);
        const operazioni = celle.filter(modificata).map(({ tipo, id, spunta }) => ({
          tipo, id, azione: spunta.checked ? 'aggiungi' : 'rimuovi',
        }));
        return { ...voce, indice, operazioni, piano: preparaPianoComune(voce.corso, indice, operazioni) };
      });
      richiesta = {
        programma: programma.sha,
        destinazioni: Object.fromEntries(scelte.map(({ id, indice, sha, operazioni }) => [id, { indice, sha, operazioni }])),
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
