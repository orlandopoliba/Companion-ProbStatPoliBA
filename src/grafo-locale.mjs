import { caricaGrafo } from './grafo.mjs';
import { cambiaCentro } from './transizione-grafo.mjs?v=2';
import { prerequisitiLezione } from './contenuti.mjs?v=6';

export async function centroIniziale(argomenti, corso, caricaScheda, aperta) {
  if (argomenti.has(aperta)) return aperta;
  const [primo] = await prerequisitiLezione(corso, caricaScheda);
  return primo?.id ?? argomenti.keys().next().value;
}

export function vicini(nodi, id) {
  const centro = nodi.find(nodo => nodo.id === id);
  return {
    centro,
    prima: nodi.filter(nodo => centro.prerequisiti.includes(nodo.id)),
    dopo: nodi.filter(nodo => nodo.prerequisiti.includes(id)),
  };
}

function crea(tag, classe, testo = '') {
  const nodo = document.createElement(tag);
  nodo.className = classe;
  nodo.textContent = testo;
  return nodo;
}

// Gli attacchi mantengono lo stesso ordine sulle due estremità di ogni ramo.
function collega(svg, card, riga, ingresso) {
  const centro = card.getBoundingClientRect();
  const origine = svg.getBoundingClientRect();
  const numero = riga.childElementCount;
  [...riga.children].forEach((nodo, i) => {
    const lato = nodo.getBoundingClientRect();
    const x = centro.left - origine.left + centro.width * (i + 1) / (numero + 1);
    const ramo = lato.left - origine.left + lato.width / 2;
    const da = ingresso ? ramo : x;
    const a = ingresso ? x : ramo;
    const y = (ingresso ? lato.bottom : centro.bottom) - origine.top;
    const fine = (ingresso ? centro.top : lato.top) - origine.top;
    const m = (y + fine) / 2;
    const linea = document.createElementNS(svg.namespaceURI, 'path');
    linea.dataset.da = ingresso ? nodo.dataset.id : card.dataset.id;
    linea.dataset.a = ingresso ? card.dataset.id : nodo.dataset.id;
    linea.setAttribute('d', `M ${da} ${y} C ${da} ${m}, ${a} ${m}, ${a} ${fine - 3} M ${a - 4} ${fine - 9} l 4 6 4 -6`);
    svg.append(linea);
  });
}

export async function grafoLocale(argomenti, corso, caricaScheda, aperta) {
  const [{ nodi }, iniziale] = await Promise.all([
    caricaGrafo(argomenti, caricaScheda),
    centroIniziale(argomenti, corso, caricaScheda, aperta),
  ]);
  const titolo = crea('h1', 'visually-hidden', 'Collegamenti diretti');
  const guida = crea('p', 'guida-grafo');
  if (!customElements.get('grafo-locale')) {
    customElements.define('grafo-locale', class extends HTMLElement {
      connectedCallback() {
        this.misure = new ResizeObserver(this.disegna);
        this.misure.observe(this);
        this.misure.observe(this.querySelector('.albero'));
      }
      disconnectedCallback() { this.misure.disconnect(); }
    });
  }
  const vista = crea('grafo-locale', 'graph-scroll grafo-locale');
  vista.setAttribute('role', 'region');
  vista.setAttribute('aria-label', 'Collegamenti diretti');
  const albero = crea('div', 'albero');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const card = crea('a', 'centro-grafo');
  const sopra = crea('div', 'rami');
  const sotto = crea('div', 'rami');
  const prima = crea('div', 'etichetta-rami');
  const dopo = crea('div', 'etichetta-rami');
  albero.append(svg, sopra, card, sotto);
  vista.append(prima, albero, dopo);

  function disegna() {
    svg.replaceChildren();
    collega(svg, card, sopra, true);
    collega(svg, card, sotto, false);
    vista.scrollLeft = (vista.scrollWidth - vista.clientWidth) / 2;
  }
  function rami(riga, etichetta, elenco, nome) {
    etichetta.textContent = elenco.length ? `${nome} · ${elenco.length}` : '';
    riga.setAttribute('role', 'group');
    riga.setAttribute('aria-label', nome);
    riga.replaceChildren(...elenco.map(({ id, titolo }) => {
      const pulsante = crea('button', 'ramo', titolo);
      pulsante.type = 'button';
      pulsante.dataset.id = id;
      pulsante.addEventListener('click', () => cambiaCentro(albero, () => {
        mostra(id);
        disegna();
        card.focus({ preventScroll: true });
        card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
      }));
      return pulsante;
    }));
  }
  function mostra(id) {
    const gruppo = vicini(nodi, id);
    vista.dataset.centro = id;
    card.dataset.id = id;
    card.href = `#scheda/${id}?da=grafo`;
    card.textContent = gruppo.centro.titolo;
    card.setAttribute('aria-label', `Apri scheda: ${gruppo.centro.titolo}`);
    rami(sopra, prima, gruppo.prima, 'Prerequisiti');
    rami(sotto, dopo, gruppo.dopo, 'Serve per');
    guida.textContent = gruppo.prima.length || gruppo.dopo.length
      ? 'Tocca un ramo per portarlo al centro.' : 'Nessun collegamento diretto disponibile.';
  }
  mostra(iniziale);
  vista.disegna = disegna;
  return [titolo, guida, vista];
}
