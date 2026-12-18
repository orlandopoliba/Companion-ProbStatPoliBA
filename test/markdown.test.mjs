import assert from 'node:assert/strict';
import test from 'node:test';
import { impaginaBlocco, impaginaInline } from '../src/markdown.mjs';

test('le tabelle Markdown delle schede impaginano le formule nelle celle', () => {
  const html = impaginaBlocco('| Valori | Frequenze |\n| :---: | :---: |\n| $v_1$ | $f_1$ |');
  assert.match(html, /<table>/);
  assert.equal(html.match(/<td[^>]*><span class="katex">/g)?.length, 2);
});
import { leggiScheda } from '../src/contenuti.mjs';

test('la scheda alterna paragrafi e formule senza richiedere righe vuote', () => {
  const scheda = leggiScheda(String.raw`# Dati
Con $Q_1$:
$$
x < Q_1 - 3 \cdot IQR
$$
Con $Q_3$:
$$x > Q_3 + 3 \cdot IQR$$

Altro testo.
## Formula
$$
IQR = Q_3 - Q_1
$$
## Prerequisiti
- [Quartili](quartili.md)`);
  assert.deepEqual(scheda.blocchi, [
    { testo: 'Con $Q_1$:' }, { formula: String.raw`x < Q_1 - 3 \cdot IQR` },
    { testo: 'Con $Q_3$:' }, { formula: String.raw`x > Q_3 + 3 \cdot IQR` },
    { testo: 'Altro testo.' },
  ]);
  assert.deepEqual(scheda.paragrafi, ['Con $Q_1$:', 'Con $Q_3$:', 'Altro testo.']);
  assert.equal(scheda.formula, 'IQR = Q_3 - Q_1');
  assert.deepEqual(scheda.prerequisiti, ['quartili']);
});

test('un blocco non chiuso non nasconde il resto della descrizione', () => {
  const scheda = leggiScheda('# Titolo\n$$\nx\n\nAltro testo.');
  assert.deepEqual(scheda.paragrafi, ['$$\nx', 'Altro testo.']);
});

test('impagina gli elenchi subito dopo il testo introduttivo', () => {
  const html = impaginaBlocco('Una variabile può essere:\n- **qualitativa**\n- **quantitativa**');
  assert.match(html, /<p>Una variabile può essere:<\/p>\s*<ul>\s*<li><strong>qualitativa<\/strong><\/li>\s*<li><strong>quantitativa<\/strong><\/li>\s*<\/ul>/);
});

test('impagina grassetto, corsivo, codice e link Markdown', () => {
  const html = impaginaInline('**Frequenza** *relativa*, `MEDIA` e [appunti](https://example.org).');
  assert.match(html, /<strong>Frequenza<\/strong> <em>relativa<\/em>, <code>MEDIA<\/code>/);
  assert.match(html, /<a href="https:\/\/example\.org">appunti<\/a>/);
});

test('impagina LaTeX nel flusso del paragrafo, anche dentro un’enfasi', () => {
  const html = impaginaInline(String.raw`Il peso **$\lambda_i$** è positivo.`);
  assert.match(html, /^Il peso <strong><span class="katex">/);
  assert.match(html, /<math\b/);
  assert.match(html, /<\/strong> è positivo\.$/);
  assert.doesNotMatch(html, /katex-display/);
});

test('non interpreta la matematica dentro il codice o dopo un dollaro escapato', () => {
  assert.equal(impaginaInline('`$x$` e \\$x'), '<code>$x$</code> e $x');
  assert.equal(impaginaInline('Da $10 a $20'), 'Da $10 a $20');
});

test('non attiva HTML grezzo, immagini remote o link non sicuri', () => {
  const html = impaginaInline('<img src=x onerror=alert(1)> ![foto](https://example.org/a.png) [link](javascript:alert(1))');
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img\b|href="javascript:/i);
});
