export function argomentiConsultabili(corso, sbloccata) {
  return sbloccata ? corso.schedeProgramma : corso.trattati;
}

export function schermataDopoSblocco(hash) {
  return hash === '#grafo' ? '#grafo' : '#schede';
}

export function schermataConsultabile(hash, corso, sbloccata) {
  if (hash === '#grafo' || hash === '#registro' || hash === '#schede') return hash;
  if (hash.startsWith('#scheda/') && argomentiConsultabili(corso, sbloccata).has(hash.slice(8))) {
    return hash;
  }
  return '#home';
}
