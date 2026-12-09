const headingPattern = /^## (.+?)\s*\|\s*(svolta|prossima|prevista)$/;
const topicPattern = /^- \[([^\]]+)\]\(schede\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;
const prerequisitePattern = /^- \[([^\]]+)\]\(([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;

export function leggiLezioni(markdown) {
  const lezioni = [];
  const ids = new Set();
  let lezione;
  let richiami = false;

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('# ')) continue;
    const heading = line.match(headingPattern);
    if (heading) {
      lezione = { titolo: heading[1], stato: heading[2], argomenti: [] };
      lezioni.push(lezione);
      richiami = false;
      continue;
    }
    if (lezione && (line === '### Argomenti' || line === '### Richiami per la lezione')) {
      richiami = line === '### Richiami per la lezione';
      continue;
    }
    const topic = line.match(topicPattern);
    if (!lezione || !topic) throw new Error(`Riga non valida nella checklist: ${line}`);
    const [, titolo, id] = topic;
    if (richiami) {
      (lezione.richiami ??= []).push({ id, titolo });
      continue;
    }
    if (ids.has(id)) throw new Error(`Argomento ripetuto nella checklist: ${id}`);
    ids.add(id);
    lezione.argomenti.push({ id, titolo });
  }

  if (lezioni.filter(({ stato }) => stato === 'prossima').length > 1) {
    throw new Error('La checklist può avere una sola lezione prossima.');
  }
  return lezioni;
}

export function leggiGruppiGrafo(markdown) {
  const gruppi = new Map();
  let gruppo;
  for (const raw of markdown.split(/\r?\n/)) {
    const riga = raw.trim();
    if (!riga || riga.startsWith('# ')) continue;
    const intestazione = riga.match(/^## (.+?)\s*\|\s*(verde|blu|ocra|viola)$/);
    if (intestazione) {
      gruppo = { nome: intestazione[1], colore: intestazione[2] };
      continue;
    }
    const scheda = riga.match(topicPattern);
    if (!gruppo || !scheda) throw new Error(`Riga non valida nei gruppi del grafo: ${riga}`);
    const id = scheda[2];
    if (gruppi.has(id)) throw new Error(`Scheda assegnata a più gruppi del grafo: ${id}`);
    gruppi.set(id, gruppo);
  }
  return gruppi;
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
  if (corrente.richiami?.length) {
    const visibili = new Map(corrente.richiami.filter(({ id }) => trattati.has(id)).map(richiamo => [richiamo.id, richiamo]));
    return [...visibili.values()];
  }
  const schede = await Promise.all(corrente.argomenti.map(({ id }) => caricaScheda(id)));
  return prerequisitiVisibili(schede.flatMap(scheda => scheda.prerequisiti), trattati);
}
