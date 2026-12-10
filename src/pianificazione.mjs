import { dataValida, giornoARoma } from './date.mjs';

export function nuovaLezione(lezioni, adesso = new Date()) {
  const numeri = lezioni.map(({ titolo }) => Number(titolo.match(/^Lezione (\d+)\b/i)?.[1] ?? 0));
  return {
    titolo: `Lezione ${Math.max(lezioni.length, ...numeri) + 1}`,
    data: giornoARoma(adesso),
    stato: 'prevista',
    argomenti: [],
  };
}

export function assegnazioni(lezioni) {
  return new Map(lezioni.flatMap(lezione => lezione.argomenti.map(({ id }) => [id, lezione])));
}

export function cambiaArgomentoPrevisto(lezioni, programma, destinazione, id, selezionato, sposta = false) {
  const argomento = programma.get(id);
  if (!argomento || destinazione?.stato !== 'prevista' || !lezioni.includes(destinazione)) {
    return { esito: 'non-disponibile' };
  }
  const origine = assegnazioni(lezioni).get(id);
  if (selezionato && origine && origine !== destinazione) {
    if (origine.stato === 'svolta') return { esito: 'non-disponibile' };
    if (!sposta) return { esito: 'da-spostare', origine };
    origine.argomenti = origine.argomenti.filter(voce => voce.id !== id);
  }
  const voci = new Map(destinazione.argomenti.map(voce => [voce.id, voce]));
  if (selezionato) voci.set(id, argomento);
  else voci.delete(id);
  destinazione.argomenti = [...programma.keys()].filter(ref => voci.has(ref)).map(ref => voci.get(ref));
  return { esito: 'ok' };
}

export function cambiaRichiamo(lezione, programma, id, selezionato) {
  const argomento = programma.get(id);
  if (lezione?.stato !== 'prevista' || !argomento || argomento.soloRegistro) return;
  const richiami = new Map((lezione.richiami ?? []).map(voce => [voce.id, voce]));
  if (selezionato && !richiami.has(id)) richiami.set(id, argomento);
  if (!selezionato) richiami.delete(id);
  lezione.richiami = [...richiami.values()];
}

function listaMarkdown(voci) {
  return voci.map(({ id, titolo, soloRegistro }) => soloRegistro
    ? `- ${titolo} <!-- id: ${id} -->`
    : `- [${titolo}](schede/${id}.md)`).join('\n');
}

export function scriviLezioni(lezioni, titoloChecklist = 'Lezioni') {
  const blocchi = [`# ${titoloChecklist}`];
  for (const lezione of lezioni) {
    const titolo = lezione.titolo.trim();
    if (!titolo || /[|\r\n]/.test(titolo)) throw new Error('Dai a ogni lezione un titolo senza il carattere «|».');
    if (lezione.data && !dataValida(lezione.data)) throw new Error(`Data non valida per «${titolo}».`);
    const data = lezione.data ? ` | ${lezione.data}` : '';
    const righe = [`## ${titolo} | ${lezione.stato}${data}`];
    if (lezione.argomenti.length) righe.push(`### Argomenti\n${listaMarkdown(lezione.argomenti)}`);
    if (lezione.richiami?.length) righe.push(`### Richiami per la lezione\n${listaMarkdown(lezione.richiami)}`);
    blocchi.push(righe.join('\n\n'));
  }
  return `${blocchi.join('\n\n')}\n`;
}
