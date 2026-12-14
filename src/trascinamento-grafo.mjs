// Misure prese una volta sola: durante il gesto tutte le card si spostano insieme.
function posizione(nodo) {
  const { left, top, width, height } = nodo.getBoundingClientRect();
  return { nodo, x: left + width / 2, y: top + height / 2 };
}

export function abilitaTrascinamento(albero, card, seleziona) {
  let gesto;
  let bloccaClick = false;
  let ritorno;

  function avvia(evento) {
    if (!evento.isPrimary) {
      if (gesto) termina(false);
      return;
    }
    bloccaClick = false;
    if (evento.button !== 0 || gesto || albero.classList.contains('in-transizione')) return;
    ritorno?.cancel();
    const centro = posizione(card);
    // La cattura sul bersaglio originale conserva il click dei tocchi senza movimento.
    evento.target.setPointerCapture(evento.pointerId);
    gesto = {
      id: evento.pointerId, x: evento.clientX, y: evento.clientY,
      centro, punti: [centro, ...Array.from(albero.querySelectorAll('.ramo'), posizione)],
    };
  }

  function sposta(evento) {
    if (gesto?.id !== evento.pointerId) return;
    const dx = evento.clientX - gesto.x;
    const dy = evento.clientY - gesto.y;
    if (!gesto.candidata && Math.hypot(dx, dy) < 9) return;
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

  function termina(conferma) {
    const { candidata } = gesto;
    gesto = undefined;
    if (!candidata) return;
    candidata.classList.remove('candidata');
    albero.classList.remove('in-trascinamento');
    if (conferma && candidata !== card) {
      // La transizione misura la posizione trascinata prima di ripristinare il layout.
      seleziona(candidata.dataset.id);
    } else {
      const transform = albero.style.transform;
      albero.style.transform = '';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ritorno = albero.animate([{ transform }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
      }
    }
  }

  albero.addEventListener('pointerdown', avvia);
  albero.addEventListener('pointermove', sposta);
  albero.addEventListener('pointerup', evento => {
    if (evento.pointerId !== gesto?.id) return;
    sposta(evento);
    termina(true);
  });
  for (const tipo of ['pointercancel', 'lostpointercapture']) {
    albero.addEventListener(tipo, evento => {
      if (evento.pointerId === gesto?.id) termina(false);
    });
  }
  albero.addEventListener('dragstart', evento => evento.preventDefault());
  albero.addEventListener('click', evento => {
    if (!bloccaClick || evento.detail === 0) return;
    evento.preventDefault();
    evento.stopPropagation();
  }, true);
}
