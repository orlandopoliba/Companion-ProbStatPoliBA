import { riepilogaBozza } from './riepilogo-bozza.mjs';

const $ = id => document.getElementById(id);

export async function api(percorso, dati) {
  const opzioni = { cache: 'no-store', credentials: 'same-origin' };
  if (dati !== undefined) {
    opzioni.method = 'POST';
    opzioni.headers = { 'Content-Type': 'application/json' };
    opzioni.body = JSON.stringify(dati);
  }
  const risposta = await fetch(`/api/${percorso}`, opzioni);
  const risultato = await risposta.json();
  if (!risposta.ok) throw Object.assign(new Error(risultato.errore), { stato: risposta.status });
  return risultato;
}

export async function preparaPubblicazione(classe) {
  const stato = $('stato-accesso-docente');
  const accedi = $('accedi-docente');
  const esci = $('esci-docente');
  const dialogo = $('dialogo-pubblicazione');
  const originale = $('markdown-pubblicato');
  const anteprima = $('markdown-piano');
  const esito = $('esito-pubblicazione');
  const conferma = $('pubblica-bozza');
  const indietro = $('annulla-pubblicazione');
  const apri = [...document.querySelectorAll('[data-apri-pubblicazione]')];
  const statiBozza = [...document.querySelectorAll('[data-stato-bozza]')];
  const query = classe ? `?classe=${classe.id}` : '';
  let bozza;

  try {
    if (classe) bozza = await api(`bozza${query}`);
    else await api('sessione');
  } catch (errore) {
    const motivo = new URLSearchParams(location.search).get('accesso');
    const messaggi = new Map([
      ['non-autorizzato', 'Questo account GitHub non è autorizzato a pubblicare.'],
      ['non-valido', 'Accesso scaduto o annullato. Riprova.'],
      ['github', 'GitHub non ha completato l’accesso. Riprova.'],
    ]);
    const primoAccesso = errore.stato === 401 && errore.message === 'Accedi con GitHub per continuare.';
    stato.textContent = messaggi.get(motivo) ?? (primoAccesso ? '' : errore.message);
    accedi.hidden = errore.stato !== 401;
    return;
  }

  stato.textContent = 'Hai effettuato l’accesso con GitHub.';
  esci.hidden = false;
  let markdown = '';
  let modifiche = [];
  let inCorso = false;
  let impedimento = '';
  let erroreBozza = '';

  const avvisaUscita = evento => { evento.preventDefault(); evento.returnValue = ''; };
  function aggiornaPulsanti() {
    if (inCorso || modifiche.length || erroreBozza) window.addEventListener('beforeunload', avvisaUscita);
    else window.removeEventListener('beforeunload', avvisaUscita);
    for (const pulsante of apri) pulsante.disabled = inCorso || !modifiche.length || Boolean(erroreBozza);
    conferma.disabled = inCorso || Boolean(impedimento || erroreBozza) || !modifiche.length;
    indietro.disabled = inCorso;
    esci.disabled = inCorso;
    const messaggio = erroreBozza || (modifiche.length ? 'Bozza salvata in questa pagina, non ancora pubblicata.' : 'Nessuna modifica da pubblicare.');
    for (const nodo of statiBozza) nodo.textContent = messaggio;
  }

  function mostraRiepilogo() {
    const lista = $('riepilogo-bozza');
    lista.replaceChildren();
    for (const { titolo, dettagli } of modifiche) {
      const lezione = document.createElement('li');
      const nome = document.createElement('strong');
      nome.textContent = titolo;
      const voci = document.createElement('ul');
      for (const dettaglio of dettagli) {
        const voce = document.createElement('li');
        voce.textContent = dettaglio;
        voci.append(voce);
      }
      lezione.append(nome, voci);
      lista.append(lezione);
    }
  }

  esci.addEventListener('click', async () => {
    if ((modifiche.length || erroreBozza) && !window.confirm('Uscire e scartare la bozza non pubblicata?')) return;
    esci.disabled = true;
    try {
      await api('esci', {});
      window.removeEventListener('beforeunload', avvisaUscita);
      location.assign('/docente/');
    } catch (errore) {
      stato.textContent = errore.message;
      esci.disabled = false;
    }
  });
  if (!classe) return {};

  $('classi-docente').addEventListener('click', evento => {
    if (!evento.target.closest('a') || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    if (inCorso || ((modifiche.length || erroreBozza) && !window.confirm('Cambiare classe e scartare la bozza non pubblicata?'))) {
      evento.preventDefault();
      return;
    }
    window.removeEventListener('beforeunload', avvisaUscita);
  });

  for (const pulsante of apri) pulsante.addEventListener('click', () => {
    mostraRiepilogo();
    originale.value = bozza.lezioni;
    anteprima.value = markdown;
    $('dettagli-markdown').open = Boolean(impedimento);
    esito.textContent = impedimento;
    indietro.textContent = 'Indietro';
    aggiornaPulsanti();
    dialogo.showModal();
  });
  indietro.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('cancel', evento => { if (inCorso) evento.preventDefault(); });
  $('copia-piano').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(anteprima.value);
      esito.textContent = 'Markdown copiato.';
    } catch {
      anteprima.focus();
      anteprima.select();
      esito.textContent = 'Copia automatica non disponibile. Copia manualmente il testo selezionato.';
    }
  });
  conferma.addEventListener('click', async () => {
    if (conferma.disabled) return;
    const daPubblicare = markdown;
    inCorso = true;
    esito.textContent = 'Pubblicazione in corso…';
    aggiornaPulsanti();
    try {
      const risultato = await api(`pubblica${query}`, { markdown: daPubblicare, sha: bozza.sha });
      bozza.sha = risultato.sha;
      bozza.lezioni = daPubblicare;
      modifiche = [];
      const link = document.createElement('a');
      link.href = risultato.url;
      link.textContent = `Commit ${risultato.commit.slice(0, 7)}`;
      esito.replaceChildren('Checklist salvata su GitHub. Attendi il deploy di Pages. ', link);
      indietro.textContent = 'Chiudi';
    } catch (errore) {
      esito.textContent = errore.message;
      if (errore.stato === 409 || errore.stato === 401) {
        impedimento = errore.message;
        $('dettagli-markdown').open = true;
      }
      if (errore.stato === 401) {
        stato.textContent = 'Sessione scaduta. Copia il Markdown prima di accedere di nuovo.';
        accedi.hidden = false;
      }
    } finally {
      inCorso = false;
      aggiornaPulsanti();
    }
  });
  aggiornaPulsanti();

  return {
    lezioni: bozza.lezioni,
    programma: bozza.programma,
    aggiorna(testo, errore = '') {
      markdown = testo;
      erroreBozza = errore;
      modifiche = testo ? riepilogaBozza(bozza.lezioni, testo) : [];
      aggiornaPulsanti();
    },
  };
}
