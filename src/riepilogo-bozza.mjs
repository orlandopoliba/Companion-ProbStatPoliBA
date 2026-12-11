import { leggiLezioni } from './contenuti.mjs?v=5';

const nomi = voci => voci.map(({ titolo }) => titolo).join('; ');
const firma = voci => JSON.stringify(voci.map(({ id, titolo }) => [id, titolo]));

export function riepilogaBozza(markdownPubblicato, markdownBozza) {
  const prima = leggiLezioni(markdownPubblicato);
  const dopo = leggiLezioni(markdownBozza);
  const modifiche = [];
  for (let i = 0; i < Math.max(prima.length, dopo.length); i++) {
    const originale = prima[i];
    const attuale = dopo[i];
    const dettagli = [];
    if (!attuale) {
      modifiche.push({ titolo: originale.titolo, dettagli: ['Lezione rimossa.'] });
      continue;
    }
    if (!originale) {
      dettagli.push(`Nuova lezione (${attuale.stato}).`);
      if (attuale.data) dettagli.push(`Data: ${attuale.data}.`);
    } else {
      if (originale.titolo !== attuale.titolo) dettagli.push(`Titolo precedente: ${originale.titolo}.`);
      if (originale.stato !== attuale.stato) dettagli.push(`Stato: ${originale.stato} → ${attuale.stato}.`);
      if (originale.data !== attuale.data) dettagli.push(`Data: ${originale.data ?? 'non indicata'} → ${attuale.data ?? 'non indicata'}.`);
    }
    const precedenti = originale?.argomenti ?? [];
    const idsPrima = new Set(precedenti.map(({ id }) => id));
    const idsDopo = new Set(attuale.argomenti.map(({ id }) => id));
    const aggiunti = attuale.argomenti.filter(({ id }) => !idsPrima.has(id));
    const rimossi = precedenti.filter(({ id }) => !idsDopo.has(id));
    if (aggiunti.length) dettagli.push(`Argomenti aggiunti: ${nomi(aggiunti)}.`);
    if (rimossi.length) dettagli.push(`Argomenti rimossi: ${nomi(rimossi)}.`);
    if (firma(precedenti.filter(({ id }) => idsDopo.has(id))) !== firma(attuale.argomenti.filter(({ id }) => idsPrima.has(id)))) {
      dettagli.push(`Titoli o ordine degli argomenti aggiornati: ${nomi(attuale.argomenti)}.`);
    }
    const richiami = attuale.richiami ?? [];
    if (firma(originale?.richiami ?? []) !== firma(richiami)) {
      dettagli.push(richiami.length ? `Richiami: ${nomi(richiami)}.` : 'Richiami: torna il calcolo automatico.');
    }
    if (dettagli.length) modifiche.push({ titolo: attuale.titolo, dettagli });
  }
  return modifiche;
}
