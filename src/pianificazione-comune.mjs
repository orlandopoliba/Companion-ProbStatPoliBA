import { cambiaArgomentoPrevisto, cambiaRichiamo, nuovaLezione, scriviLezioni } from './pianificazione.mjs?v=9';

// Le operazioni sono modifiche puntuali, non una lista che sostituisce il piano esistente.
export function preparaPianoComune(corso, indice, operazioni) {
  const { programma, titoloChecklist } = corso;
  if (!Array.isArray(operazioni) || !operazioni.length || operazioni.length > programma.size * 2) {
    throw new Error('Scegli almeno una modifica alla pianificazione.');
  }
  const lezioni = corso.lezioni.map(lezione => ({ ...lezione }));
  const nuova = indice === 'nuova';
  const lezione = nuova ? nuovaLezione(lezioni) : Number.isInteger(indice) && lezioni[indice];
  if (lezione?.stato !== 'prevista') throw new Error('Scegli una lezione prevista o una nuova lezione per ogni classe.');
  if (nuova) lezioni.push(lezione);
  const visti = new Set();
  const note = [];
  let cambiata = false;
  for (const operazione of operazioni) {
    const { tipo, id, azione } = operazione ?? {};
    const argomento = programma.get(id);
    const chiave = `${tipo}:${id}`;
    if (!argomento || !['argomento', 'richiamo'].includes(tipo) || !['aggiungi', 'rimuovi'].includes(azione) ||
      (tipo === 'richiamo' && argomento.soloRegistro) || visti.has(chiave)) {
      throw new Error('Modifica non valida o ripetuta.');
    }
    visti.add(chiave);
    const aggiungi = azione === 'aggiungi';
    const voci = tipo === 'richiamo' ? lezione.richiami : lezione.argomenti;
    if (Boolean(voci?.some(voce => voce.id === id)) === aggiungi) continue;
    if (tipo === 'richiamo') {
      cambiaRichiamo(lezione, programma, id, aggiungi);
    } else {
      const prova = cambiaArgomentoPrevisto(lezioni, programma, lezione, id, aggiungi);
      if (prova.esito === 'non-disponibile') {
        note.push(`«${argomento.titolo}» è già svolto: non viene aggiunto.`);
        continue;
      }
      if (prova.esito === 'da-spostare') {
        cambiaArgomentoPrevisto(lezioni, programma, lezione, id, aggiungi, true);
        note.push(`«${argomento.titolo}» verrà spostato da «${prova.origine.titolo}» a «${lezione.titolo}».`);
      }
    }
    cambiata = true;
  }
  return { titolo: lezione.titolo, note, markdown: cambiata ? scriviLezioni(lezioni, titoloChecklist) : null };
}
