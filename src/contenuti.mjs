import { dataValida } from './date.mjs';

const headingPattern = /^## ([^|]+?)\s*\|\s*(svolta|prossima|prevista)(?:\s*\|\s*(\S+))?$/;
const topicPattern = /^- \[([^\]]+)\]\(schede\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;
const soloRegistroPattern = /^- (.+?)\s+<!--\s*id:\s*([a-z0-9]+(?:-[a-z0-9]+)*)\s*-->$/;
const prerequisitePattern = /^- \[([^\]]+)\]\(([a-z0-9]+(?:-[a-z0-9]+)*)\.md\)$/;

function leggiArgomento(riga) {
  const conScheda = riga.match(topicPattern);
  if (conScheda) return { id: conScheda[2], titolo: conScheda[1] };
  const soloRegistro = riga.match(soloRegistroPattern);
  if (soloRegistro?.[1].trim()) return { id: soloRegistro[2], titolo: soloRegistro[1].trim(), soloRegistro: true };
}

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
      const [, titolo, stato, data] = heading;
      if (data && !dataValida(data)) throw new Error(`Data della lezione non valida: ${data}`);
      lezione = { titolo: titolo.trim(), stato: stato === 'prossima' ? 'prevista' : stato, argomenti: [] };
      if (data) lezione.data = data;
      lezioni.push(lezione);
      richiami = false;
      continue;
    }
    if (lezione && (line === '### Argomenti' || line === '### Richiami per la lezione')) {
      richiami = line === '### Richiami per la lezione';
      continue;
    }
    const argomento = leggiArgomento(line);
    if (!lezione || !argomento) throw new Error(`Riga non valida nella checklist: ${line}`);
    if (richiami) {
      (lezione.richiami ??= []).push(argomento);
      continue;
    }
    if (ids.has(argomento.id)) throw new Error(`Argomento ripetuto nella checklist: ${argomento.id}`);
    ids.add(argomento.id);
    lezione.argomenti.push(argomento);
  }

  return lezioni;
}

export function leggiProgramma(markdown) {
  const programma = new Map();
  for (const raw of markdown.split(/\r?\n/)) {
    const riga = raw.trim();
    if (!riga || /^#{1,6} /.test(riga)) continue;
    const argomento = leggiArgomento(riga);
    if (!argomento) throw new Error(`Riga non valida nel programma: ${riga}`);
    if (programma.has(argomento.id)) throw new Error(`Argomento ripetuto nel programma: ${argomento.id}`);
    programma.set(argomento.id, argomento);
  }
  return programma;
}

export function leggiCorso(testoLezioni, testoProgramma) {
  const lezioni = leggiLezioni(testoLezioni);
  const programma = leggiProgramma(testoProgramma);
  for (const lezione of lezioni) {
    for (const voce of [...lezione.argomenti, ...(lezione.richiami ?? [])]) {
      const argomento = programma.get(voce.id);
      if (!argomento) throw new Error(`Argomento non presente nel programma: ${voce.id} (${lezione.titolo})`);
      // È il programma a decidere se la voce ha una scheda, anche per le lezioni già salvate.
      if (argomento.soloRegistro) voce.soloRegistro = true;
      else delete voce.soloRegistro;
    }
    if (lezione.richiami) lezione.richiami = lezione.richiami.filter(voce => !voce.soloRegistro);
  }
  const titoloChecklist = testoLezioni.split(/\r?\n/).find(riga => riga.startsWith('# '))?.slice(2) ?? 'Lezioni';
  return { lezioni, titoloChecklist, ...riepilogoCorso(lezioni, programma) };
}

export function leggiGruppiGrafo(markdown) {
  const gruppi = new Map();
  let gruppo;
  for (const raw of markdown.split(/\r?\n/)) {
    const riga = raw.trim();
    if (!riga || riga.startsWith('# ')) continue;
    const intestazione = riga.match(/^## (.+?)\s*\|\s*(verde|blu|ocra|viola|rosa|turchese)$/);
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

function blocchiDescrizione(testo) {
  // I delimitatori devono iniziare e finire su confini di riga.
  const parti = testo.split(/^\$\$([\s\S]*?)\$\$$/m);
  return parti.flatMap((parte, indice) => {
    if (indice % 2) return [{ formula: parte.trim() }];
    return parte.trim().split(/\n{2,}/).filter(Boolean).map(testo => ({ testo }));
  });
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
  const blocchi = blocchiDescrizione(descrizione.join('\n'));
  return {
    titolo: primaRiga.slice(2).trim(),
    blocchi,
    paragrafi: blocchi.filter(blocco => blocco.testo).map(blocco => blocco.testo),
    formula: formula.join('\n').trim().replace(/^\$\$([\s\S]*?)\$\$$/, '$1').trim(),
    prerequisiti: [...new Set(prerequisiti)],
  };
}

export function prossimaLezione(lezioni) {
  return lezioni.find(({ stato }) => stato === 'prevista');
}

export function riepilogoCorso(lezioni, programma = new Map(lezioni.flatMap(
  ({ argomenti }) => argomenti.map(topic => [topic.id, topic]),
))) {
  const svolte = lezioni.filter(({ stato }) => stato === 'svolta');
  return {
    corrente: prossimaLezione(lezioni) ?? svolte.at(-1),
    trattati: new Map(svolte.flatMap(({ argomenti }) => argomenti.filter(voce => !voce.soloRegistro).map(voce => [voce.id, voce]))),
    programma,
    schedeProgramma: new Map([...programma].filter(([, voce]) => !voce.soloRegistro)),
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
  const schede = await Promise.all(corrente.argomenti.filter(voce => !voce.soloRegistro).map(({ id }) => caricaScheda(id)));
  return prerequisitiVisibili(schede.flatMap(scheda => scheda.prerequisiti), trattati);
}
