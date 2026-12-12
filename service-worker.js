const radice = new URL(self.registration.scope);

self.addEventListener('activate', evento => evento.waitUntil(self.clients.claim()));

self.addEventListener('fetch', evento => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET' || richiesta.mode !== 'navigate') return;
  const url = new URL(richiesta.url);
  if (url.origin !== radice.origin || ![radice.pathname, `${radice.pathname}index.html`].includes(url.pathname)) return;

  // Solo navigazione in rete: non salviamo né il calendario, né i contenuti per l’uso offline.
  evento.respondWith(fetch(richiesta, { cache: 'no-store' }).catch(() => new Response(`<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Connessione necessaria · ProbStat</title>
</head>
<body>
  <main>
    <h1>Connessione necessaria</h1>
    <p>ProbStat richiede Internet per verificare il calendario degli esami e mostrare i contenuti. Controlla la connessione e riprova.</p>
    <p><a href="">Riprova</a></p>
  </main>
</body>
</html>`, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })));
});
