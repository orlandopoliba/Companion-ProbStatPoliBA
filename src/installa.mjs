if (navigator.serviceWorker) {
  navigator.serviceWorker.register(new URL('../service-worker.js', import.meta.url)).catch(errore => {
    // La normale consultazione web non dipende dal service worker.
    console.warn('Installazione di ProbStat non disponibile:', errore.message);
  });
}
