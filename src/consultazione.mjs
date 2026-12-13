export function argomentiConsultabili(corso, sbloccata) {
  return sbloccata ? corso.schedeProgramma : corso.trattati;
}

export function schermataDopoSblocco(hash) {
  return hash === '#grafo' ? '#grafo' : '#schede';
}

export function percorsoConsultabile(hash, corso, sbloccata) {
  const match = /^(#home|#scheda\/[a-z0-9-]+)(\?lezione=([1-9]\d*)|\?da=(?:glossario|registro|grafo))$/.exec(hash);
  const base = match?.[1] ?? hash;
  const vista = schermataConsultabile(base, corso, sbloccata);
  if (vista === base && vista.startsWith('#scheda/') && match?.[2].startsWith('?da=')) {
    return { vista, contesto: match[2] };
  }
  const origine = match?.[3] && vista === base ? corso.lezioni[Number(match[3]) - 1] : undefined;
  const lezione = origine && (origine.stato === 'svolta' || origine === corso.corrente) ? origine : undefined;
  return { vista, lezione, contesto: lezione ? match[2] : '' };
}

export function schermataConsultabile(hash, corso, sbloccata) {
  if (hash === '#grafo' || hash === '#registro' || hash === '#schede') return hash;
  if (hash.startsWith('#scheda/') && argomentiConsultabili(corso, sbloccata).has(hash.slice(8))) {
    return hash;
  }
  return '#home';
}
