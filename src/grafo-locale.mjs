import { caricaGrafo } from './grafo.mjs';
import { cambiaCentro } from './transizione-grafo.mjs?v=6';
import { disegnaSecondari } from './rami-secondari.mjs?v=3';
import { abilitaTrascinamento } from './trascinamento-grafo.mjs?v=3';
import { secondiVicini, collegaPanoramica } from './panoramica-grafo.mjs?v=2';
import { prerequisitiLezione } from './contenuti.mjs?v=6';

export async function centroIniziale(argomenti, corso, caricaScheda, aperta) {
  if (argomenti.has(aperta)) return aperta;
  const [primo] = await prerequisitiLezione(corso, caricaScheda);
  return primo?.id ?? argomenti.keys().next().value;
}

// Stesso ordine per le card e per le anteprime, anche se il Markdown elenca
// i prerequisiti in un ordine diverso da quello del programma.
export function indicizzaRighe(nodi) {
  const righe = new Map(nodi.map((centro, indice) => [centro.id, { centro, indice, prima: [], dopo: [] }]));
  for (const { centro, prima } of righe.values()) {
    for (const id of centro.prerequisiti) {
      const origine = righe.get(id);
      origine.dopo.push(centro);
      prima.push(origine.centro);
    }
    prima.sort((a, b) => righe.get(a.id).indice - righe.get(b.id).indice);
  }
  return righe;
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
  const righe = indicizzaRighe(nodi);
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
  vista.append(albero);

  let panoramica = false;
  function disegna() {
    svg.replaceChildren();
    const elementi = albero.querySelectorAll('[data-id]');
    if (panoramica) {
      // Compensa le file di altezza diversa: il bersaglio del gesto resta al centro.
      const [a, b, , d, e] = albero.querySelectorAll('.rami');
      const scarto = a.offsetHeight + b.offsetHeight - d.offsetHeight - e.offsetHeight;
      albero.style.paddingBlock = `calc(2rem + ${Math.max(0, -scarto)}px) calc(2rem + ${Math.max(0, scarto)}px)`;
      collegaPanoramica(svg, archi, vista.dataset.centro, elementi, righe);
    } else {
      albero.style.paddingBlock = '';
      disegnaSecondari(svg, archi, card, elementi, righe);
      collega(svg, card, sopra, true);
      collega(svg, card, sotto, false);
    }
    vista.scrollLeft = (albero.offsetWidth - vista.clientWidth) / 2;
    vista.scrollTop = (albero.offsetHeight - vista.clientHeight) / 2;
  }
  function seleziona(id, espandi = panoramica) {
    cambiaCentro(albero, () => {
      albero.style.transform = '';
      panoramica = espandi;
      albero.classList.toggle('panoramica', panoramica);
      vista.setAttribute('aria-label', panoramica ? 'Collegamenti fino al secondo vicino' : 'Collegamenti diretti');
      mostra(id);
      disegna();
      card.focus({ preventScroll: true });
    });
  }
  function rami(riga, elenco, nome) {
    riga.setAttribute('role', 'group');
    riga.setAttribute('aria-label', nome);
    riga.replaceChildren(...elenco.map(({ id, titolo, prerequisiti }) => {
      if (id === vista.dataset.centro) return card;
      const pulsante = crea('button', 'ramo', titolo);
      const entrano = prerequisiti.length;
      const escono = righe.get(id).dopo.length;
      pulsante.setAttribute('aria-label', `${titolo}. Collegamenti in entrata: ${entrano}, in uscita: ${escono}.`);
      pulsante.type = 'button';
      pulsante.dataset.id = id;
      if (panoramica) pulsante.classList.add('miniatura');
      pulsante.addEventListener('click', () => seleziona(id));
      return pulsante;
    }));
  }
  function mostra(id) {
    const gruppo = righe.get(id);
    vista.dataset.centro = id;
    card.dataset.id = id;
    card.href = `#scheda/${id}?da=grafo`;
    card.textContent = gruppo.centro.titolo;
    card.setAttribute('aria-label', `Apri scheda: ${gruppo.centro.titolo}`);
    card.classList.toggle('miniatura', panoramica);
    if (panoramica) {
      const nomi = ['Prerequisiti indiretti', 'Prerequisiti', 'Argomenti collegati', 'Serve per', 'Utilizzi indiretti'];
      const file = secondiVicini(righe, id).map((elenco, i) => {
        const fila = crea('div', 'rami');
        rami(fila, elenco, nomi[i]);
        return fila;
      });
      albero.replaceChildren(svg, ...file);
      return;
    }
    albero.replaceChildren(svg, sopra, card, sotto);
    rami(sopra, gruppo.prima, 'Prerequisiti');
    rami(sotto, gruppo.dopo, 'Serve per');
  }
  mostra(iniziale);
  const cambiaLivello = espandi => seleziona(vista.dataset.centro, espandi);
  abilitaTrascinamento(albero, card, seleziona, cambiaLivello);
  vista.addEventListener('keydown', evento => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.repeat) return;
    if ((!panoramica && evento.key === '-') || (panoramica && evento.key === '+')) cambiaLivello(!panoramica);
  });
  vista.disegna = disegna;
  return [titolo, vista];
}
