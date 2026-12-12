import { compilaModelloEsse3, LIMITE_MODELLO } from '../src/esse3-xls.mjs';

const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, DOCENTE_D1_ID, ESSE3_MODELLO_A_K, ESSE3_MODELLO_L_Z } = process.env;
const modelli = [['a-k', ESSE3_MODELLO_A_K], ['l-z', ESSE3_MODELLO_L_Z]];
if (modelli.every(([, base64]) => !base64)) {
  console.log('Nessun modello Esse3 da aggiornare.');
  process.exit(0);
}

for (const [classe, base64] of modelli) {
  try {
    const dati = Buffer.from(base64 ?? '', 'base64');
    if (!dati.length || dati.length > LIMITE_MODELLO || dati.toString('base64') !== base64) throw new Error();
    compilaModelloEsse3(dati, [{ data: '2026-01-01', titolo: 'Prova', descrizione: 'Riga di verifica' }]);
  } catch {
    throw new Error(`Modello Esse3 non valido o mancante per ${classe.toUpperCase()}.`);
  }
}
if (!/^[\da-f]{32}$/i.test(CLOUDFLARE_ACCOUNT_ID ?? '') || !/^[\da-f-]{36}$/i.test(DOCENTE_D1_ID ?? '') || !CLOUDFLARE_API_TOKEN) {
  throw new Error('Configura account, database D1 e credenziale di deploy.');
}

// Invio parametrizzato, unico per entrambe le classi. Non scrivere il payload nei log.
const risposta = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/d1/database/${DOCENTE_D1_ID}/query`, {
  method: 'POST', redirect: 'error',
  headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sql: 'INSERT INTO modelli_esse3 (classe, base64) VALUES (?, ?), (?, ?) ON CONFLICT(classe) DO UPDATE SET base64 = excluded.base64',
    params: modelli.flat(),
  }),
});
const esito = await risposta.json();
if (!risposta.ok || esito.success !== true || esito.result?.[0]?.success !== true) {
  throw new Error(`Aggiornamento dei modelli Esse3 non riuscito (HTTP ${risposta.status}).`);
}
console.log('Modelli Esse3 A-K e L-Z aggiornati nel database privato.');
