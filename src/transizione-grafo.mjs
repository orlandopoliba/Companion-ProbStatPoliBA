const movimento = { duration: 360, easing: 'cubic-bezier(.35, 0, .2, 1)', fill: 'both' };
const uscita = { duration: 150, fill: 'both' };
const entrata = { delay: 150, duration: 210, fill: 'both' };

// Coordinate dello schermo: il nuovo albero può avere larghezza e scorrimento diversi.
function misura(albero) {
  const elementi = new Map();
  for (const nodo of albero.querySelectorAll('[data-id]')) {
    const { color, backgroundColor, borderColor, fontSize, paddingLeft, borderLeftWidth } = getComputedStyle(nodo);
    const { left, top, width, height } = nodo.getBoundingClientRect();
    const spazioTesto = width - 2 * (parseFloat(paddingLeft) + parseFloat(borderLeftWidth));
    elementi.set(nodo.dataset.id, {
      nodo: nodo.cloneNode(true),
      testo: { fontSize, width: `${spazioTesto}px` },
      stile: { color, backgroundColor, borderColor, width: `${width}px`, height: `${height}px`,
        transform: `translate(${left}px, ${top}px)` },
    });
  }
  const svg = albero.querySelector('svg');
  const { left, top, width } = svg.getBoundingClientRect();
  const scala = width / svg.clientWidth;
  const colori = getComputedStyle(svg);
  for (const linea of svg.querySelectorAll('path')) {
    // Anteprime e frecce principali hanno la stessa sequenza di comandi SVG.
    // Le curve laterali hanno un percorso diverso e restano in dissolvenza.
    const grigia = linea.classList.contains('secondaria');
    const tipo = grigia && !linea.classList.contains('anteprima') ? 'laterale' : 'diretta';
    const { strokeWidth, opacity } = getComputedStyle(linea);
    elementi.set(`${tipo}/${linea.dataset.da}/${linea.dataset.a}`, {
      nodo: linea.cloneNode(false),
      stile: {
        transform: `translate(${left}px, ${top}px) scale(${scala})`, d: `path('${linea.getAttribute('d')}')`,
        stroke: grigia ? colori.color : colori.stroke, strokeWidth, opacity,
      },
    });
  }
  return elementi;
}

// Il contenitore cambia dimensioni, ma ciascun titolo conserva la propria impaginazione.
function preparaTitoli(nodo, da, a) {
  nodo.style.overflow = 'hidden';
  const titoli = [da, a].map(stato => {
    const testo = document.createElement('span');
    testo.append(...stato.nodo.childNodes);
    Object.assign(testo.style, stato.testo, {
      position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
    });
    testo.animate({ opacity: stato === da ? [1, 0] : [0, 1] }, {
      delay: 100, duration: 110, fill: 'both',
    });
    return testo;
  });
  nodo.replaceChildren(...titoli);
}

export function cambiaCentro(albero, aggiorna) {
  if (albero.classList.contains('in-transizione')) return;
  if (!albero.animate || !CSS.supports('d', 'path("M 0 0 L 1 1")') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return aggiorna();

  const prima = misura(albero);
  aggiorna();
  const dopo = misura(albero);
  // Il layout finale resta intatto e accessibile. Solo le copie si muovono.
  const livello = document.createElement('div');
  livello.className = 'transizione-grafo';
  livello.inert = true;
  const svg = albero.querySelector('svg').cloneNode(false);
  livello.append(svg);
  albero.after(livello);
  for (const id of new Set([...prima.keys(), ...dopo.keys()])) {
    const da = prima.get(id);
    const a = dopo.get(id);
    const { nodo, testo } = a ?? da;
    if (testo) {
      if (da && a) preparaTitoli(nodo, da, a);
      livello.append(nodo);
    } else {
      svg.append(nodo);
    }
    if (da && a) nodo.animate([da.stile, a.stile], movimento);
    else if (da) nodo.animate([da.stile, { ...da.stile, opacity: 0 }], uscita);
    else nodo.animate([{ ...a.stile, opacity: 0 }, a.stile], entrata);
  }
  albero.classList.add('in-transizione');
  const ripristina = () => {
    albero.classList.remove('in-transizione');
    livello.remove();
  };
  Promise.all(livello.getAnimations({ subtree: true }).map(anim => anim.finished)).then(ripristina, ripristina);
}
