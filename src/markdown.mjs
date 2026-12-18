import MarkdownIt from '../vendor/markdown-it/markdown-it.esm.min.mjs';
import katex from '../vendor/katex/katex.mjs';

// Le schede ammettono paragrafi, elenchi e tabelle, senza HTML grezzo o immagini remote.
const markdown = new MarkdownIt({ html: false }).disable('image');
markdown.block.ruler.enableOnly(['paragraph', 'list', 'table']);

export function impaginaBlocco(testo) {
  return markdown.render(testo);
}

markdown.inline.ruler.after('escape', 'formula_inline', (state, silent) => {
  const { src, pos, posMax } = state;
  if (src[pos] !== '$' || src[pos - 1] === '$' || src[pos + 1] === '$' || /\s/.test(src[pos + 1] ?? '')) return false;

  for (let fine = pos + 1; fine < posMax && src[fine] !== '\n'; fine++) {
    if (src[fine] === '\\') {
      fine++;
      continue;
    }
    if (src[fine] !== '$') continue;
    if (/\s/.test(src[fine - 1]) || /[\d$]/.test(src[fine + 1] ?? '')) return false;
    if (!silent) state.push('formula_inline', 'math', 0).content = src.slice(pos + 1, fine);
    state.pos = fine + 1;
    return true;
  }
  return false;
});

markdown.renderer.rules.formula_inline = (tokens, indice) => katex.renderToString(tokens[indice].content, {
  displayMode: false, trust: false, throwOnError: false,
});

export function impaginaInline(testo) {
  return markdown.renderInline(testo);
}
