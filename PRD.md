# PRD — Companion di Probabilità e Statistica

**Corso:** Ingegneria Gestionale, Politecnico di Bari  
**Stato:** prima bozza consolidata, da validare con prove progressive su smartphone

## 1. Obiettivo

Aiutare chi segue il corso a recuperare rapidamente una definizione, una formula o un termine senza perdere il filo della lezione. L’app serve anche a ripassare prima di entrare in aula. Non sostituisce gli appunti né propone un corso parallelo.

## 2. Esperienza dello studente

### Home: prerequisiti per la lezione

- A ogni apertura l’app parte in modalità guidata e mostra la lezione che il docente ha indicato come «prossima» nella checklist.
- La home elenca solo i prerequisiti **diretti e già trattati** degli argomenti previsti, senza duplicati. Non elenca i nuovi argomenti e non aggiunge automaticamente i prerequisiti più a monte.
- Se non è indicata una prossima lezione, la home mostra i prerequisiti dell’ultima lezione svolta.

### Schede: una nozione al volo

Ogni scheda contiene una spiegazione breve, la formula quando serve e, in fondo, i link ai propri prerequisiti diretti. Le formule sono scritte in LaTeX e visualizzate come notazione matematica impaginata, non come sorgente. Per esempio, da «Varianza calcolata sui dati» si può passare a «Media calcolata sui dati» senza tornare alla home. Gli appunti LaTeX del docente saranno il riferimento per formule, notazione e terminologia.

### Grafo e modalità di consultazione

- **Guidata:** il grafo è cumulativo e mostra tutti gli argomenti già trattati, anche quelli non necessari alla lezione corrente, e le dipendenze tra di essi. Gli argomenti «prossimi» compaiono solo quando vengono segnati come trattati.
- **Sbloccata:** l’intero programma è consultabile sia tramite il grafo sia tramite un elenco di tutte le schede. Alla riapertura l’app riparte sempre in modalità guidata.
- **In entrambe le modalità**, toccare un nodo del grafo apre subito la scheda dell’argomento, senza un passaggio intermedio.

## 3. Contenuti e lavoro del docente

La **checklist** è raggruppata per lezione e tiene separato lo stato dai titoli. Per ogni lezione, l’elenco dei titoli si può copiare in Esse3 senza ripulirlo da formule o prerequisiti. Dopo ogni lezione il docente aggiorna su GitHub gli argomenti svolti e indica quelli previsti per la prossima.

Le **schede** contengono i testi e i riferimenti stabili ai propri prerequisiti diretti. Ogni dipendenza si dichiara una volta sola: lo stesso dato alimenta la home, i link e il grafo. Ritoccare il titolo di una scheda non deve rompere i collegamenti.

Per le prime prove si useranno pochi argomenti di esempio di probabilità e statistica, sufficienti a mostrare una lezione, una formula e una catena di prerequisiti. Gli esempi serviranno anche da modello per i contenuti effettivi del corso. Il formato testuale esatto dei file sarà definito al momento dell’implementazione.

## 4. Vincoli

- **Mobile-first:** l’uso principale è su smartphone; su desktop va bene mantenere un layout stretto.
- **Pubblicazione statica:** GitHub Pages, senza backend. L’installabilità come PWA è opzionale.
- **Privacy:** nessun login, raccolta dati o tracciamento degli studenti. Non serve `localStorage` per ripristinare lezione o modalità: la lezione iniziale viene dalla checklist e la modalità iniziale è sempre guidata.
- **Esami:** durante le finestre in calendario l’app mostra un avviso al posto di schede e grafo. Il docente può forzare l’attivazione o la disattivazione del blocco modificando la configurazione su GitHub. Il blocco è **dissuasivo**: non impedisce l’accesso diretto ai materiali pubblici o alle copie già salvate.

## 5. Rilascio per tappe verificabili

| Tappa | Cosa si aggiunge | Prova sul telefono |
|---|---|---|
| **1. Ripasso in aula** | Home sulla lezione corrente, poche schede di esempio e link ai prerequisiti. | Apro l’app, trovo la varianza e passo alla media. La home non mostra argomenti futuri e, se non c’è una prossima lezione, torna all’ultima svolta. |
| **2. Grafo guidato** | Grafo cumulativo dei soli argomenti trattati, con accesso diretto alle schede. | Segno una lezione come svolta e verifico che, dopo la pubblicazione, i suoi argomenti compaiano nel grafo. Tocco un nodo e si apre subito la scheda. |
| **3. Consultazione completa** | Modalità sbloccata con grafo completo ed elenco delle schede. | Accedo a un argomento futuro sia dall’elenco sia toccando il nodo nel grafo. Riapro l’app e ritrovo la modalità guidata. |
| **4. Blocco esami** | Calendario, configurazione manuale e avviso, da verificare prima della diffusione agli studenti. | Provo una finestra di blocco e verifico che l’intervento manuale possa sia attivarlo sia disattivarlo. |

Ogni tappa si ferma per una prova del docente prima di passare alla successiva. Nelle prime tappe checklist e blocco si aggiornano direttamente su GitHub, anche da smartphone. La PWA e un’interfaccia docente dedicata si valutano dopo le prove: non sono condizioni per iniziare.
