import MiniSearch from '../vendor/minisearch-7.2.0/minisearch.mjs';

const normalizza = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const parole = t => normalizza(t).match(/[\p{L}\p{N}]+/gu) ?? [];

function estratto(testo, termini) {
  const paroleTesto = testo.split(/\s+/);
  const centro = paroleTesto.findIndex(p => parole(p).some(t => termini.has(t)));
  if (centro < 0) return '';
  const inizio = Math.max(0, centro - 6);
  const fine = Math.min(paroleTesto.length, centro + 13);
  return (inizio ? '… ' : '') + paroleTesto.slice(inizio, fine).join(' ') + (fine < paroleTesto.length ? ' …' : '');
}

// La chiave è la mappa consultabile: l’indice completo non serve mai la modalità guidata.
export function preparaRicerca(caricaScheda) {
  const cache = new WeakMap();
  return function indicePer(voci, programma) {
    if (!cache.has(voci)) {
      cache.set(voci, creaIndice(voci, programma, caricaScheda).catch(errore => { cache.delete(voci); throw errore; }));
    }
    return cache.get(voci);
  };
}

async function creaIndice(voci, programma, caricaScheda) {
  const indice = new MiniSearch({ fields: ['titolo', 'spiegazione'], storeFields: ['spiegazione'], tokenize: parole });
  const dizionario = new Set();
  const documenti = await Promise.all([...voci.values()].map(async ({ id, titolo }) => {
    const { paragrafi } = await caricaScheda(id);
    const spiegazione = paragrafi.join(' ').replace(/\$[^$]+\$/g, '…').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
    for (const p of parole(`${titolo} ${spiegazione}`)) dizionario.add(p);
    return { id, titolo, spiegazione };
  }));
  indice.addAll(documenti);
  const ordine = new Intl.Collator('it', { sensitivity: 'base' });
  const alfabetico = [...voci.values()].sort((a, b) => ordine.compare(a.titolo, b.titolo));
  const perProgramma = [...programma.keys()].filter(id => voci.has(id)).map(id => voci.get(id));
  return (testo, ordinamento = 'programma') => {
    const lista = ordinamento === 'programma' ? perProgramma : alfabetico;
    const termini = parole(testo);
    if (!termini.length) return lista;
    const queries = termini.map(t => {
      const alternative = new Set();
      // MiniSearch conta uno scambio come due modifiche. Recupera anche «meida» → «media».
      if (t.length >= 3 && t.length <= 32 && !dizionario.has(t)) {
        for (let i = 1; i < t.length; i++) {
          const s = t.slice(0, i - 1) + t[i] + t[i - 1] + t.slice(i + 1);
          if (dizionario.has(s)) alternative.add(s);
        }
      }
      return alternative.size ? { combineWith: 'OR', queries: [t, { queries: [...alternative], prefix: false, fuzzy: false }] } : t;
    });
    const risultati = new Map(indice.search({ combineWith: 'AND', queries }, {
      prefix: true, fuzzy: t => t.length >= 7 ? 2 : t.length >= 3 ? 1 : false,
    }).map(risultato => [risultato.id, risultato]));
    return lista.filter(({ id }) => risultati.has(id)).map(voce => {
      const { match, spiegazione } = risultati.get(voce.id);
      if (Object.values(match).some(fields => fields.includes('titolo'))) return voce;
      return { ...voce, estratto: estratto(spiegazione, new Set(Object.keys(match))) };
    });
  };
}
