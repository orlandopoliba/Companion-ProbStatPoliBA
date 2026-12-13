const formatoRegistro = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' });

export function registroStudenti(lezioni) {
  return lezioni.flatMap(({ titolo, data, argomenti, stato }, indice) => stato !== 'svolta' ? [] : [{
    numeroPercorso: indice + 1,
    titolo,
    data,
    dataLeggibile: data ? formatoRegistro.format(new Date(`${data}T00:00:00Z`)) : '',
    argomenti,
  }]);
}

export function lezionePreselezionata(lezioni) {
  const ultimaSvolta = lezioni.findLastIndex(({ stato }) => stato === 'svolta');
  if (ultimaSvolta !== -1) return ultimaSvolta;
  const prossima = lezioni.findIndex(({ stato }) => stato === 'prevista');
  return prossima === -1 && lezioni.length ? 0 : prossima;
}

export function testoPerEsse3(lezione) {
  if (lezione?.stato !== 'svolta') return '';
  return lezione.argomenti.map(({ titolo }) => titolo).join('\n');
}
