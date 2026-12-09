export async function caricaGrafoGuidato(trattati, caricaScheda) {
  const nodi = await Promise.all([...trattati.values()].map(async ({ id, titolo }) => {
    const { prerequisiti } = await caricaScheda(id);
    return { id, titolo, prerequisiti: [...new Set(prerequisiti)].filter(ref => trattati.has(ref)) };
  }));
  return {
    nodi,
    archi: nodi.flatMap(({ id, prerequisiti }) => prerequisiti.map(da => ({ da, a: id }))),
  };
}

// Righe dall’alto verso il basso: ciascun argomento segue tutti i suoi prerequisiti.
export function disponiGrafo({ nodi, archi }) {
  const inIngresso = new Map(nodi.map(({ id, prerequisiti }) => [id, prerequisiti.length]));
  const successivi = new Map(nodi.map(({ id }) => [id, []]));
  for (const { da, a } of archi) successivi.get(da).push(a);

  const livelli = new Map(nodi.map(({ id }) => [id, 0]));
  const coda = nodi.filter(({ id }) => inIngresso.get(id) === 0).map(({ id }) => id);
  for (let i = 0; i < coda.length; i++) {
    const id = coda[i];
    for (const a of successivi.get(id)) {
      livelli.set(a, Math.max(livelli.get(a), livelli.get(id) + 1));
      inIngresso.set(a, inIngresso.get(a) - 1);
      if (inIngresso.get(a) === 0) coda.push(a);
    }
  }
  if (coda.length !== nodi.length) throw new Error('Il grafo dei prerequisiti contiene un ciclo.');

  const righe = new Map();
  const posizioni = new Map();
  const nodoW = 156;
  const nodoH = 104;
  const gapX = 20;
  const gapY = 46;
  const margine = 10;
  let colonne = 0;
  let altezza = 0;
  for (const { id } of nodi) {
    const riga = livelli.get(id);
    const colonna = righe.get(riga) ?? 0;
    righe.set(riga, colonna + 1);
    colonne = Math.max(colonne, colonna + 1);
    const x = margine + colonna * (nodoW + gapX);
    const y = margine + riga * (nodoH + gapY);
    altezza = Math.max(altezza, y + nodoH + margine);
    posizioni.set(id, { x, y, w: nodoW, h: nodoH });
  }
  const larghezzaNodi = colonne ? 2 * margine + colonne * nodoW + (colonne - 1) * gapX : 0;
  let corsie = 0;
  const tracciati = archi.map(({ da, a }) => {
    const partenza = posizioni.get(da);
    const arrivo = posizioni.get(a);
    const y1 = partenza.y + partenza.h;
    const y2 = arrivo.y - 2;
    const salto = livelli.get(a) - livelli.get(da) > 1;
    const x1 = partenza.x + nodoW * (salto ? 0.75 : 0.5);
    const x2 = arrivo.x + nodoW * (salto ? 0.75 : 0.5);
    if (!salto) {
      const mezzo = (y1 + y2) / 2;
      return `M ${x1} ${y1} C ${x1} ${mezzo}, ${x2} ${mezzo}, ${x2} ${y2}`;
    }
    // Passa a destra delle schede intermedie, non dietro di loro.
    const corsia = larghezzaNodi + (++corsie * 10);
    const uscita = y1 + 20;
    const entrata = y2 - 20;
    return `M ${x1} ${y1} Q ${x1} ${uscita} ${x1 + 10} ${uscita} H ${corsia - 10} Q ${corsia} ${uscita} ${corsia} ${uscita + 10} V ${entrata - 10} Q ${corsia} ${entrata} ${corsia - 10} ${entrata} H ${x2 + 10} Q ${x2} ${entrata} ${x2} ${y2}`;
  });
  return { posizioni, tracciati, larghezza: larghezzaNodi + (corsie ? (corsie + 1) * 10 : 0), altezza };
}
