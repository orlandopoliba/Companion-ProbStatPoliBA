import { dataValida, giornoARoma } from './date.mjs';

export function leggiCalendarioEsami(testo) {
  let config;
  try {
    config = JSON.parse(testo);
  } catch (errore) {
    throw new Error('Il file non è un JSON valido. Controlla virgolette, virgole e parentesi.', { cause: errore });
  }
  if (!Array.isArray(config?.dateEsami) || !config.dateEsami.every(dataValida)) {
    throw new Error('In «dateEsami» usa una lista di date reali, tra virgolette e nel formato AAAA-MM-GG (anno, mese, giorno).');
  }
  const { intervento } = config;
  if (intervento !== null && (!dataValida(intervento?.data) || !['blocca', 'apri'].includes(intervento?.azione))) {
    throw new Error('In «intervento» usa null senza virgolette, oppure un oggetto con «data» nel formato AAAA-MM-GG e «azione» impostata a «blocca» o «apri».');
  }
  return { dateEsami: new Set(config.dateEsami), intervento };
}

export function appBloccata({ dateEsami, intervento }, adesso = new Date()) {
  const oggi = giornoARoma(adesso);
  if (intervento?.data === oggi) return intervento.azione === 'blocca';
  return dateEsami.has(oggi);
}
