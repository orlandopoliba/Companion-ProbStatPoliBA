// Le coordinate dei rettangoli sono relative alla superficie del grafo.
export function ramiSecondari(archi, idCentro, rettangoli, righe) {
  const centro = rettangoli.get(idCentro);
  const sopra = r => r.bottom <= centro.top;
  const medio = r => (r.left + r.right) / 2;
  const porte = new Map();
  const linee = [];
  function attacco(r, alto, destinazione, id, vicino) {
    if (!porte.has(r)) porte.set(r, [[], []]);
    // La posizione futura include tutti i vicini, non solo quelli fuori campo.
    const fila = alto ? righe.get(id).prima : righe.get(id).dopo;
    const direzione = destinazione ? Math.sign(medio(destinazione) - medio(r))
      : (2 * fila.findIndex(n => n.id === vicino) + 1 - fila.length) / fila.length;
    const punto = { y: alto ? r.top : r.bottom, verso: alto ? -1 : 1, direzione };
    porte.get(r)[Number(alto)].push(punto);
    return punto;
  }
  for (const { da, a } of archi) {
    if (da === idCentro || a === idCentro) continue;
    const origine = rettangoli.get(da);
    const fine = rettangoli.get(a);
    if (!origine && !fine) continue;
    const stessaRiga = origine && fine && sopra(origine) === sopra(fine);
    // Tra sorelle passiamo all'esterno della riga, senza attraversare altre card.
    const inizio = origine && attacco(origine, stessaRiga ? sopra(origine) : false, fine, da, a);
    const arrivo = fine && attacco(fine, stessaRiga ? sopra(fine) : true, origine, a, da);
    linee.push({ da, a, inizio, arrivo, stessaRiga });
  }
  for (const [r, lati] of porte) {
    for (const punti of lati) {
      if (!punti.length) continue;
      const x = medio(r);
      const interno = punti[0].verso === (sopra(r) ? 1 : -1);
      // Sul lato interno il punto centrale è già usato dalla freccia principale.
      punti.sort((p, q) => p.direzione - q.direzione);
      const sinistra = punti.filter(p => p.direzione < 0).length;
      const destra = punti.filter(p => p.direzione > 0).length;
      const centrali = punti.length - sinistra - destra;
      const primaDelCentro = sinistra + (interno && sinistra < destra ? centrali : 0);
      const spazioLaterale = (r.right - r.left) / 2 - 12;
      const passo = Math.min(26, spazioLaterale / Math.max(1, primaDelCentro, punti.length - primaDelCentro));
      punti.forEach((p, i) => {
        let indice = i - primaDelCentro;
        if (indice >= 0 && (interno || !centrali)) indice++;
        p.x = x + indice * passo;
        p.apertura = p.direzione * 30;
        const spazio = sopra(r) ? centro.top - r.bottom : r.top - centro.bottom;
        p.lunghezza = interno ? Math.min(42, spazio * .66) : 64;
      });
    }
  }
  let corsia = 0;
  return linee.map(({ da, a, inizio, arrivo, stessaRiga }) => {
    let d, sfumatura;
    if (!inizio || !arrivo) {
      const p = inizio ?? arrivo;
      const estremo = { x: p.x + p.apertura, y: p.y + p.verso * p.lunghezza };
      sfumatura = [p.y, estremo.y];
      inizio ??= estremo;
      arrivo ??= estremo;
      const m = (inizio.y + arrivo.y) / 2;
      d = `M ${inizio.x} ${inizio.y} C ${inizio.x} ${m} ${arrivo.x} ${m} ${arrivo.x} ${arrivo.y}`;
    } else if (stessaRiga) {
      const y = inizio.y + inizio.verso * 65;
      d = `M ${inizio.x} ${inizio.y} C ${inizio.x} ${y} ${arrivo.x} ${y} ${arrivo.x} ${arrivo.y}`;
    } else {
      // Le connessioni fra righe diverse aggirano la card centrale.
      const sinistra = inizio.x + arrivo.x < 2 * medio(centro);
      const margine = 12 + 8 * corsia++;
      const x = sinistra ? centro.left - margine : centro.right + margine;
      const y1 = (inizio.y + centro.top) / 2;
      const y2 = (arrivo.y + centro.bottom) / 2;
      d = `M ${inizio.x} ${inizio.y} C ${inizio.x} ${y1} ${x} ${y1} ${x} ${centro.top} L ${x} ${centro.bottom} C ${x} ${y2} ${arrivo.x} ${y2} ${arrivo.x} ${arrivo.y}`;
    }
    const segno = arrivo.verso ?? -1;
    d += ` M ${arrivo.x - 3.5} ${arrivo.y + segno * 6} l 3.5 ${-segno * 6} 3.5 ${segno * 6}`;
    return { da, a, d, sfumatura };
  });
}

export function disegnaSecondari(svg, archi, card, elementi, righe) {
  const origine = svg.getBoundingClientRect();
  const rettangoli = new Map();
  for (const nodo of elementi) {
    const r = nodo.getBoundingClientRect();
    rettangoli.set(nodo.dataset.id, {
      left: r.left - origine.left, right: r.right - origine.left,
      top: r.top - origine.top, bottom: r.bottom - origine.top,
    });
  }
  disegnaLineeSecondarie(svg, ramiSecondari(archi, card.dataset.id, rettangoli, righe));
}

export function disegnaLineeSecondarie(svg, linee) {
  const crea = tag => document.createElementNS(svg.namespaceURI, tag);
  const defs = crea('defs');
  svg.append(defs);
  for (const { da, a, d, sfumatura } of linee) {
    const linea = crea('path');
    linea.dataset.da = da;
    linea.dataset.a = a;
    linea.classList.add('secondaria');
    linea.setAttribute('d', d);
    if (sfumatura) {
      linea.classList.add('anteprima');
      const gradiente = crea('linearGradient');
      gradiente.id = `ramo-esterno-${defs.childElementCount}`;
      gradiente.setAttribute('gradientUnits', 'userSpaceOnUse');
      gradiente.setAttribute('x1', '0');
      gradiente.setAttribute('x2', '0');
      gradiente.setAttribute('y1', sfumatura[0]);
      gradiente.setAttribute('y2', sfumatura[1]);
      for (const [offset, opacita] of [[0, 1], [1, .32]]) {
        const stop = crea('stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', 'currentColor');
        stop.setAttribute('stop-opacity', opacita);
        gradiente.append(stop);
      }
      defs.append(gradiente);
      linea.setAttribute('stroke', `url(#${gradiente.id})`);
    } else linea.setAttribute('stroke', 'currentColor');
    svg.append(linea);
  }
}
