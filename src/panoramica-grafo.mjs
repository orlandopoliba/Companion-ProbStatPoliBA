import { disegnaLineeSecondarie } from './rami-secondari.mjs?v=3';

// Distanza senza verso; il verso di ciascun passo determina invece la riga.
export function secondiVicini(righe, id) {
  const { prima, dopo } = righe.get(id);
  const noti = new Set([id, ...prima.map(n => n.id), ...dopo.map(n => n.id)]);
  const file = [[], prima, [], dopo, []];
  for (const livello of [1, 3]) {
    for (const vicino of file[livello]) {
      const gruppo = righe.get(vicino.id);
      for (const [riga, candidati] of [[livello - 1, gruppo.prima], [livello + 1, gruppo.dopo]]) {
        for (const nodo of candidati) {
          if (noti.has(nodo.id)) continue;
          noti.add(nodo.id);
          file[riga].push(nodo);
        }
      }
    }
  }
  // I vicini condivisi stanno ai lati del centro, nell'ordine del programma.
  file[2].sort((a, b) => righe.get(a.id).indice - righe.get(b.id).indice);
  file[2].splice(Math.floor(file[2].length / 2), 0, righe.get(id).centro);
  return file;
}

// Calcola insieme gli attacchi delle frecce complete e delle anteprime.
// La frontiera è definita dai nodi della panoramica, non dal ritaglio dello schermo.
export function lineePanoramica(archi, posizioni, righe) {
  const porte = new Map();
  function attacco(id, vicino, uscita, laterale) {
    const r = posizioni.get(id);
    if (!r) return;
    const alto = !uscita || laterale;
    const chiave = `${id}/${alto}`;
    if (!porte.has(chiave)) porte.set(chiave, []);
    const altro = posizioni.get(vicino);
    const punto = { r, y: alto ? r.y : r.fondo };
    if (altro) {
      punto.ordine = altro.x;
    } else {
      const fila = uscita ? righe.get(id).dopo : righe.get(id).prima;
      const direzione = (2 * fila.findIndex(n => n.id === vicino) + 1 - fila.length) / fila.length;
      punto.ordine = r.x + direzione * r.larghezza;
      punto.apertura = direzione * 15;
    }
    porte.get(chiave).push(punto);
    return punto;
  }
  const linee = [];
  for (const { da, a } of archi) {
    const p = posizioni.get(da);
    const q = posizioni.get(a);
    if (!p && !q) continue;
    const laterale = p && q && p.y === q.y;
    const inizio = attacco(da, a, true, laterale);
    const fine = attacco(a, da, false, laterale);
    linee.push({ da, a, inizio, fine, laterale });
  }
  for (const punti of porte.values()) {
    punti.sort((a, b) => a.ordine - b.ordine);
    punti.forEach((p, i) => {
      p.x = p.r.x + p.r.larghezza * ((i + 1) / (punti.length + 1) - .5);
    });
  }
  return linee.map(({ da, a, inizio, fine, laterale }) => {
    let sfumatura;
    if (!inizio || !fine) {
      const p = inizio ?? fine;
      const y = p.y + (inizio ? 1 : -1) * 23;
      const estremo = { x: p.x + p.apertura, y };
      sfumatura = [p.y, y];
      inizio ??= estremo;
      fine ??= estremo;
    }
    const m = laterale ? inizio.y - 25 : (inizio.y + fine.y) / 2;
    const d = `M ${inizio.x} ${inizio.y} C ${inizio.x} ${m} ${fine.x} ${m} ${fine.x} ${fine.y - 2} M ${fine.x - 3} ${fine.y - 7} l 3 5 3 -5`;
    return { da, a, d, sfumatura };
  });
}

export function collegaPanoramica(svg, archi, centro, elementi, righe) {
  const origine = svg.getBoundingClientRect();
  const posizioni = new Map();
  for (const nodo of elementi) {
    const r = nodo.getBoundingClientRect();
    posizioni.set(nodo.dataset.id, {
      x: r.left + r.width / 2 - origine.left, y: r.top - origine.top,
      fondo: r.bottom - origine.top, larghezza: r.width,
    });
  }
  const linee = lineePanoramica(archi, posizioni, righe);
  disegnaLineeSecondarie(svg, linee.filter(l => l.sfumatura));
  for (const { da, a, d, sfumatura } of linee) {
    if (sfumatura) continue;
    const linea = document.createElementNS(svg.namespaceURI, 'path');
    linea.dataset.da = da;
    linea.dataset.a = a;
    linea.setAttribute('d', d);
    if (da !== centro && a !== centro) {
      linea.classList.add('secondaria', 'anteprima');
      linea.setAttribute('stroke', 'currentColor');
      svg.prepend(linea);
    } else svg.append(linea);
  }
}
