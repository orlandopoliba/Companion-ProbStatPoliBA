import { readFile, writeFile } from 'node:fs/promises';

const { DOCENTE_ORIGINE, DOCENTE_D1_ID } = process.env;
let url;
try { url = new URL(DOCENTE_ORIGINE); }
catch { throw new Error('Imposta DOCENTE_ORIGINE con l’indirizzo HTTPS del Worker, senza slash finale.'); }
if (url.protocol !== 'https:' || url.origin !== DOCENTE_ORIGINE) {
  throw new Error('DOCENTE_ORIGINE deve essere un’origine HTTPS senza percorso o slash finale.');
}
if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(DOCENTE_D1_ID ?? '')) {
  throw new Error('Imposta DOCENTE_D1_ID con l’UUID del database D1.');
}

const esempio = await readFile(new URL('../wrangler.docente.example.toml', import.meta.url), 'utf8');
const configurazione = esempio
  .replace('https://companion-probstat-docente.NOME_ACCOUNT.workers.dev', () => url.origin)
  .replace('INSERISCI_ID_D1', () => DOCENTE_D1_ID);
await writeFile(process.argv[2] ?? 'wrangler.docente.toml', configurazione, { flag: 'wx' });
