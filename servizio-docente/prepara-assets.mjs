import { copyFile, mkdir, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = new URL('../', import.meta.url);
const build = new URL('.docente-build/', radice);
const file = [
  'styles.css', 'src/chiusura.mjs', 'src/classi.mjs', 'src/contenuti.mjs', 'src/date.mjs',
  'src/docente.mjs', 'src/docente-chiusura.mjs', 'src/docente-pianificazione.mjs',
  'src/docente-pubblicazione.mjs', 'src/docente-piano-comune.mjs', 'src/pianificazione-comune.mjs',
  'src/pianificazione.mjs', 'src/registro.mjs', 'src/riepilogo-bozza.mjs',
  'src/docente-esse3.mjs', 'src/esse3-xls.mjs', 'vendor/cfb/cfb.mjs', 'vendor/cfb/LICENSE',
  'vendor/fonts/poppins-latin-400.woff2', 'vendor/fonts/poppins-latin-400-italic.woff2',
  'vendor/fonts/poppins-latin-500.woff2', 'vendor/fonts/poppins-latin-600.woff2',
  'vendor/fonts/poppins-latin-700.woff2', 'vendor/fonts/OFL-Poppins.txt',
];

await rm(build, { recursive: true, force: true });
for (const percorso of file) {
  const destinazione = new URL(percorso, build);
  await mkdir(dirname(fileURLToPath(destinazione)), { recursive: true });
  await copyFile(new URL(percorso, radice), destinazione);
}
const docente = new URL('docente/', build);
await mkdir(docente, { recursive: true });
await copyFile(new URL('pagina-docente.html', import.meta.url), new URL('index.html', docente));
