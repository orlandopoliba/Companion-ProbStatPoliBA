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
