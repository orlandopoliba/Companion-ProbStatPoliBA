// Misure prese una volta sola: durante il gesto tutte le card si spostano insieme.
function posizione(nodo) {
  const { left, top, width, height } = nodo.getBoundingClientRect();
  return { nodo, x: left + width / 2, y: top + height / 2 };
}

export function abilitaTrascinamento(albero, card, seleziona, cambiaLivello) {
  const dita = new Map();
  let gesto;
  let bloccaClick = false;
  let ritorno;

  function distanzaDita() {
    const [a, b] = dita.values();
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  }
  function pulisci() {
    gesto?.candidata?.classList.remove('candidata');
    albero.classList.remove('in-trascinamento');
  }
  function avvia(evento) {
    if (evento.button !== 0 || albero.classList.contains('in-transizione')) return;
    if (!dita.size && !evento.isPrimary) return;
    ritorno?.cancel();
    // La cattura sul bersaglio originale conserva il click dei tocchi senza movimento.
    evento.target.setPointerCapture(evento.pointerId);
    dita.set(evento.pointerId, evento);
    const panoramica = albero.classList.contains('panoramica');
    if (dita.size > 1) {
      bloccaClick = true;
      pulisci();
      albero.style.transform = '';
      gesto = dita.size === 2 ? { pinch: distanzaDita(), rapporto: 1, panoramica } : undefined;
      return;
    }
    bloccaClick = false;
    const centro = posizione(card);
    gesto = {
      x: evento.clientX, y: evento.clientY, centro,
      punti: [centro, ...Array.from(albero.querySelectorAll('.ramo'), posizione)],
    };
  }

  function sposta(evento) {
    if (!gesto || !dita.has(evento.pointerId)) return;
    dita.set(evento.pointerId, evento);
    if (gesto.pinch) {
      gesto.rapporto = distanzaDita() / gesto.pinch;
      const scala = gesto.panoramica ? Math.min(1.3, Math.max(1, gesto.rapporto))
        : Math.max(.7, Math.min(1, gesto.rapporto));
      albero.style.transform = `scale(${scala})`;
      return;
    }
    const dx = evento.clientX - gesto.x;
    const dy = evento.clientY - gesto.y;
    if (!bloccaClick && Math.hypot(dx, dy) < 9) return;
    bloccaClick = true;
    albero.classList.add('in-trascinamento');
    albero.style.transform = `translate(${dx}px, ${dy}px)`;
    const distanza = p => (p.x + dx - gesto.centro.x) ** 2 + (p.y + dy - gesto.centro.y) ** 2;
    const vicina = gesto.punti.reduce((a, b) => distanza(b) < distanza(a) ? b : a).nodo;
    if (gesto.candidata !== vicina) {
      gesto.candidata?.classList.remove('candidata');
      gesto.candidata = vicina;
      vicina.classList.add('candidata');
    }
  }

  function termina(evento) {
    if (!dita.has(evento.pointerId)) return;
    const conferma = evento.type === 'pointerup';
    if (conferma) sposta(evento);
    dita.delete(evento.pointerId);
    if (!gesto) return;
    if (gesto.pinch) dita.clear();
    const { candidata, pinch, panoramica, rapporto } = gesto;
    pulisci();
    gesto = undefined;
    // Un solo scatto al primo rilascio. Il dito rimasto non avvia un trascinamento.
    if (pinch && conferma && (panoramica ? rapporto >= 1.2 : rapporto <= .8)) {
      cambiaLivello(!panoramica);
    } else if (conferma && candidata && candidata !== card) {
      seleziona(candidata.dataset.id);
    } else if (albero.style.transform) {
      const transform = albero.style.transform;
      albero.style.transform = '';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ritorno = albero.animate([{ transform }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
      }
    }
  }

  albero.addEventListener('pointerdown', avvia);
  albero.addEventListener('pointermove', sposta);
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) albero.addEventListener(tipo, termina);
  albero.addEventListener('dragstart', evento => evento.preventDefault());
  albero.addEventListener('click', evento => {
    if (!bloccaClick || evento.detail === 0) return;
    evento.preventDefault();
    evento.stopPropagation();
  }, true);
}
