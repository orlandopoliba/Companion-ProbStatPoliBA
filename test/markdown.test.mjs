import assert from 'node:assert/strict';
import test from 'node:test';
import { impaginaInline } from '../src/markdown.mjs';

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
