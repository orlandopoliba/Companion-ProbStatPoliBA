import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = new URL('../', import.meta.url);
const build = new URL('.docente-build/', radice);
const file = [
  'styles.css', 'src/chiusura.mjs', 'src/contenuti.mjs', 'src/date.mjs',
  'src/docente.mjs', 'src/docente-chiusura.mjs', 'src/docente-pianificazione.mjs',
  'src/docente-pubblicazione.mjs', 'src/pianificazione.mjs', 'src/registro.mjs',
];

await rm(build, { recursive: true, force: true });
for (const percorso of file) {
  const destinazione = new URL(percorso, build);
  await mkdir(dirname(fileURLToPath(destinazione)), { recursive: true });
  await copyFile(new URL(percorso, radice), destinazione);
}
const docente = new URL('docente/', build);
await mkdir(docente, { recursive: true });
const html = await readFile(new URL('docente/index.html', radice), 'utf8');
await writeFile(new URL('index.html', docente), html.replace('<html lang="it">', '<html lang="it" data-pubblicazione-docente="github">'));
