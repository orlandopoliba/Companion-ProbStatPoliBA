const $ = id => document.getElementById(id);

async function api(percorso, dati) {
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

export async function preparaPubblicazione() {
  const accesso = $('accesso-docente');
  const stato = $('stato-accesso-docente');
  const accedi = $('accedi-docente');
  const esci = $('esci-docente');
  const esito = $('esito-pubblicazione');
  const originale = $('markdown-pubblicato');
  const pulsante = $('pubblica-bozza');
  let bozza;
  accesso.hidden = false;

  try {
    bozza = await api('bozza');
  } catch (errore) {
    const motivo = new URLSearchParams(location.search).get('accesso');
    const messaggi = new Map([
      ['non-autorizzato', 'Questo account GitHub non è autorizzato a pubblicare.'],
      ['non-valido', 'Accesso scaduto o annullato. Riprova.'],
      ['github', 'GitHub non ha completato l’accesso. Riprova.'],
    ]);
    stato.textContent = messaggi.get(motivo) ?? errore.message;
    accedi.hidden = errore.stato !== 401;
    return;
  }

  stato.textContent = 'Accesso con GitHub attivo. Pubblica solo dopo aver verificato la bozza.';
  esci.hidden = false;
  originale.value = bozza.lezioni;
  $('pubblicazione-diretta').hidden = false;
  let markdown = '';
  let inCorso = false;
  let conflitto = false;
  let sessioneScaduta = false;
  const aggiornaPulsante = () => {
    pulsante.disabled = inCorso || conflitto || sessioneScaduta || !markdown || markdown === bozza.lezioni;
  };
  esci.addEventListener('click', async () => {
    if (markdown && markdown !== bozza.lezioni && !window.confirm('Uscire e scartare la bozza non pubblicata?')) return;
    esci.disabled = true;
    try {
      await api('esci', {});
      location.assign('/docente/');
    } catch (errore) {
      stato.textContent = errore.message;
      esci.disabled = false;
    }
  });
  pulsante.addEventListener('click', async () => {
    if (pulsante.disabled || !window.confirm('Fare un commit diretto su main con il Markdown mostrato sopra?')) return;
    const daPubblicare = markdown;
    inCorso = true;
    esci.disabled = true;
    esito.textContent = 'Pubblicazione in corso…';
    aggiornaPulsante();
    try {
      const risultato = await api('pubblica', { markdown: daPubblicare, sha: bozza.sha });
      bozza.sha = risultato.sha;
      bozza.lezioni = daPubblicare;
      originale.value = daPubblicare;
      const link = document.createElement('a');
      link.href = risultato.url;
      link.textContent = `Commit ${risultato.commit.slice(0, 7)}`;
      esito.replaceChildren('Checklist salvata su GitHub. Attendi il deploy di Pages. ', link);
    } catch (errore) {
      esito.textContent = errore.message;
      conflitto = errore.stato === 409;
      sessioneScaduta = errore.stato === 401;
      if (sessioneScaduta) {
        stato.textContent = 'Sessione scaduta. Copia il Markdown prima di accedere di nuovo.';
        accedi.hidden = false;
      }
    } finally {
      inCorso = false;
      esci.disabled = false;
      aggiornaPulsante();
    }
  });

  return {
    lezioni: bozza.lezioni,
    programma: bozza.programma,
    aggiorna(testo) {
      markdown = testo;
      if (!inCorso && !conflitto && !sessioneScaduta) esito.textContent = '';
      aggiornaPulsante();
    },
  };
}
