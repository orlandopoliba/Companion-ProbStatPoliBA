// Topologia di collaudo indipendente dall’avanzamento dei contenuti.
const dipendenze = new Map([
  ['popolazione', []],
  ['variabili', ['popolazione']],
  ['campione', ['popolazione']],
  ['dati-campione', ['campione', 'variabili']],
  ['frequenza-assoluta', ['dati-campione']],
  ['frequenza-relativa', ['frequenza-assoluta']],
  ['media-dati', ['dati-campione', 'variabili']],
  ['media-pesata', ['media-dati']],
  ['media-frequenze', ['media-dati', 'frequenza-relativa']],
  ['media-trasformazione-affine', ['media-dati']],
  ['media-e-mediana', ['media-dati']],
  ['varianza-dati', ['media-dati']],
  ['deviazione-standard', ['varianza-dati']],
  ['varianza-formula-alternativa', ['varianza-dati']],
  ['varianza-frequenze', ['varianza-formula-alternativa', 'media-frequenze']],
]);

export const programmaGrafo = [...dipendenze.keys()].map(id => `- [${id}](schede/${id}.md)`).join('\n');
export const schedaGrafo = async id => ({ prerequisiti: dipendenze.get(id) });
