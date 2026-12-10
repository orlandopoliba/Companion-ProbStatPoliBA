import { prossimaLezione } from './contenuti.mjs?v=5';

export function preparaChiusura(lezioni, programma, lezione, selezione) {
  if (!lezione || lezione !== prossimaLezione(lezioni)) return { esito: 'non-disponibile' };

  const selezionati = new Set(selezione);
  const giaSvolti = new Set(lezioni.filter(voce => voce.stato === 'svolta')
    .flatMap(voce => voce.argomenti.map(({ id }) => id)));
  if ([...selezionati].some(id => !programma.has(id) || giaSvolti.has(id))) return { esito: 'non-disponibile' };

  const pianificati = new Map(lezione.argomenti.map(voce => [voce.id, voce]));
  const future = lezioni.slice(lezioni.indexOf(lezione) + 1).filter(voce => voce.stato === 'prevista');
  const successiva = future[0];
  const rinviati = lezione.argomenti.filter(({ id }) => !selezionati.has(id));
  const svolti = [...programma.values()].filter(({ id }) => selezionati.has(id))
    .map(voce => pianificati.get(voce.id) ?? voce);
  const anticipati = future.flatMap(futura => futura.argomenti.filter(({ id }) => selezionati.has(id)));
  return {
    esito: rinviati.length && !successiva ? 'manca-successiva' : 'ok',
    svolti, rinviati, anticipati, successiva, future,
  };
}

export function chiudiLezione(lezioni, programma, lezione, selezione) {
  const piano = preparaChiusura(lezioni, programma, lezione, selezione);
  if (piano.esito !== 'ok') return piano;

  const svolti = new Set(piano.svolti.map(({ id }) => id));
  for (const futura of piano.future) {
    const argomenti = futura.argomenti.filter(({ id }) => !svolti.has(id));
    if (futura === piano.successiva && piano.rinviati.length) {
      const rimasti = new Map([...argomenti, ...piano.rinviati].map(voce => [voce.id, voce]));
      futura.argomenti = [...programma.keys()].filter(id => rimasti.has(id)).map(id => rimasti.get(id));
    } else {
      futura.argomenti = argomenti;
    }
  }
  lezione.argomenti = piano.svolti;
  lezione.stato = 'svolta';
  return piano;
}
