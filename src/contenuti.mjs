const headingPattern = /^## (.+?)\s*\|\s*(svolta|prossima|prevista)$/;
const topicPattern = /^- \[([^\]]+)\]\(schede\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;
const prerequisitePattern = /^- \[([^\]]+)\]\(([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;

export function leggiLezioni(markdown) {
  const lezioni = [];
  const ids = new Set();
  let lezione;

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('# ')) continue;
    const heading = line.match(headingPattern);
    if (heading) {
      lezione = { titolo: heading[1], stato: heading[2], argomenti: [] };
      lezioni.push(lezione);
      continue;
    }
    const topic = line.match(topicPattern);
    if (!lezione || !topic) throw new Error(`Riga non valida nella checklist: ${line}`);
    const [, titolo, id] = topic;
    if (ids.has(id)) throw new Error(`Argomento ripetuto nella checklist: ${id}`);
    ids.add(id);
    lezione.argomenti.push({ id, titolo });
  }

  if (lezioni.filter(({ stato }) => stato === 'prossima').length > 1) {
    throw new Error('La checklist può avere una sola lezione prossima.');
  }
  return lezioni;
}

export function leggiScheda(markdown) {
  const [primaRiga, ...righe] = markdown.trim().split(/\r?\n/);
  if (!primaRiga.startsWith('# ') || !primaRiga.slice(2).trim()) {
    throw new Error('Titolo della scheda mancante.');
  }
  const descrizione = [];
  const formula = [];
  const prerequisiti = [];
  let sezione = 'descrizione';

  for (const raw of righe) {
    const line = raw.trim();
    if (line === '## Formula') sezione = 'formula';
    else if (line === '## Prerequisiti') sezione = 'prerequisiti';
    else if (line.startsWith('#')) throw new Error(`Sezione non riconosciuta: ${line}`);
    else if (sezione === 'descrizione') descrizione.push(line);
    else if (sezione === 'formula') formula.push(line);
    else if (line) {
      const match = line.match(prerequisitePattern);
      if (!match) throw new Error(`Prerequisito non valido: ${line}`);
      prerequisiti.push(match[2]);
    }
  }
  return {
    titolo: primaRiga.slice(2).trim(),
    paragrafi: descrizione.join('\n').trim().split(/\n{2,}/).filter(Boolean),
    formula: formula.join('\n').trim().replace(/^\$\$([\s\S]*?)\$\$$/, '$1').trim(),
    prerequisiti: [...new Set(prerequisiti)],
  };
}

export function riepilogoCorso(lezioni) {
  const svolte = lezioni.filter(({ stato }) => stato === 'svolta');
  return {
    corrente: lezioni.find(({ stato }) => stato === 'prossima') ?? svolte.at(-1),
    trattati: new Map(svolte.flatMap(({ argomenti }) => argomenti.map(topic => [topic.id, topic]))),
    programma: new Map(lezioni.flatMap(({ argomenti }) => argomenti.map(topic => [topic.id, topic]))),
  };
}

export function prerequisitiVisibili(ids, trattati) {
  return [...new Set(ids)].filter(id => trattati.has(id)).map(id => trattati.get(id));
}

export async function prerequisitiLezione({ corrente, trattati }, caricaScheda) {
  if (!corrente) return [];
  const schede = await Promise.all(corrente.argomenti.map(({ id }) => caricaScheda(id)));
  return prerequisitiVisibili(schede.flatMap(scheda => scheda.prerequisiti), trattati);
}
