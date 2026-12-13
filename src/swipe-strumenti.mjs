const distanzaMinima = 65;
const rapportoOrizzontale = 1.5;

export function abilitaSwipeStrumenti(app, toolbar) {
  const documento = app.ownerDocument;
  const attivo = () => toolbar.querySelector('a[aria-current="page"]');
  const disponibile = () => toolbar.getClientRects().length > 0 && app.getAttribute('aria-busy') !== 'true';
  let gesto;

  function avvia(evento) {
    gesto = undefined;
    if (evento.touches.length !== 1 || !disponibile()) return;
    const bersaglio = evento.target;
    // Il grafo e le formule mantengono lo scorrimento orizzontale nativo.
    const sfondo = bersaglio === documento.body || bersaglio === documento.documentElement;
    if ((!sfondo && !app.contains(bersaglio) && !toolbar.contains(bersaglio)) ||
        bersaglio.closest('.graph-scroll, .formula, input, textarea, select, button, [contenteditable]')) return;
    const voce = attivo();
    if (!voce) return;
    const { identifier, clientX, clientY } = evento.touches[0];
    // Lascia ai gesti di sistema i bordi dello schermo.
    if (clientX < 24 || clientX > documento.documentElement.clientWidth - 24) return;
    gesto = { identifier, clientX, clientY, voce };
  }

  function sposta(evento) {
    if (!gesto) return;
    const tocco = evento.touches[0];
    if (evento.touches.length !== 1 || tocco.identifier !== gesto.identifier) {
      gesto = undefined;
      return;
    }
    const dx = Math.abs(tocco.clientX - gesto.clientX);
    const dy = Math.abs(tocco.clientY - gesto.clientY);
    if (dy > 16 && dy >= dx) gesto = undefined;
  }

  function termina(evento) {
    const inizio = gesto;
    gesto = undefined;
    if (!inizio || evento.touches.length || !disponibile() || attivo() !== inizio.voce ||
        documento.getSelection()?.isCollapsed === false) return;
    const tocco = Array.from(evento.changedTouches).find(({ identifier }) => identifier === inizio.identifier);
    if (!tocco) return;
    const dx = tocco.clientX - inizio.clientX;
    const dy = tocco.clientY - inizio.clientY;
    if (Math.abs(dx) < distanzaMinima || Math.abs(dx) < Math.abs(dy) * rapportoOrizzontale) return;
    const voci = Array.from(toolbar.querySelectorAll('a[href]'));
    const indice = voci.indexOf(inizio.voce);
    const prossima = indice !== -1 && voci[indice + (dx < 0 ? 1 : -1)];
    if (!prossima) return;
    // Evita che dopo lo swipe il browser attivi anche la card sotto il dito.
    if (evento.cancelable) evento.preventDefault();
    prossima.click();
  }

  documento.addEventListener('touchstart', avvia, { passive: true });
  documento.addEventListener('touchmove', sposta, { passive: true });
  documento.addEventListener('touchend', termina, { passive: false });
  documento.addEventListener('touchcancel', () => { gesto = undefined; }, { passive: true });
}
