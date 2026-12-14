import { caricaGrafo } from './grafo.mjs';
import { cambiaCentro } from './transizione-grafo.mjs?v=4';
import { disegnaSecondari } from './rami-secondari.mjs';
import { abilitaTrascinamento } from './trascinamento-grafo.mjs';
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
  const [{ nodi, archi }, iniziale] = await Promise.all([
    caricaGrafo(argomenti, caricaScheda),
    centroIniziale(argomenti, corso, caricaScheda, aperta),
  ]);
  const titolo = crea('h1', 'visually-hidden', 'Collegamenti diretti');
  const uscite = new Map();
  for (const nodo of nodi) {
    for (const id of nodo.prerequisiti) uscite.set(id, (uscite.get(id) ?? 0) + 1);
  }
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
  albero.append(svg, sopra, card, sotto);
  vista.append(albero);

  function disegna() {
    svg.replaceChildren();
    disegnaSecondari(svg, archi, card, albero.querySelectorAll('[data-id]'));
    collega(svg, card, sopra, true);
    collega(svg, card, sotto, false);
    vista.scrollLeft = (albero.offsetWidth - vista.clientWidth) / 2;
    vista.scrollTop = (albero.offsetHeight - vista.clientHeight) / 2;
  }
  function seleziona(id) {
    cambiaCentro(albero, () => {
      albero.style.transform = '';
      mostra(id);
      disegna();
      card.focus({ preventScroll: true });
    });
  }
  function rami(riga, elenco, nome) {
    riga.setAttribute('role', 'group');
    riga.setAttribute('aria-label', nome);
    riga.replaceChildren(...elenco.map(({ id, titolo, prerequisiti }) => {
      const pulsante = crea('button', 'ramo', titolo);
      const entrano = prerequisiti.length;
      const escono = uscite.get(id) ?? 0;
      pulsante.setAttribute('aria-label', `${titolo}. Collegamenti in entrata: ${entrano}, in uscita: ${escono}.`);
      pulsante.type = 'button';
      pulsante.dataset.id = id;
      pulsante.addEventListener('click', () => seleziona(id));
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
    rami(sopra, gruppo.prima, 'Prerequisiti');
    rami(sotto, gruppo.dopo, 'Serve per');
  }
  mostra(iniziale);
  abilitaTrascinamento(albero, card, seleziona);
  vista.disegna = disegna;
  return [titolo, vista];
}
