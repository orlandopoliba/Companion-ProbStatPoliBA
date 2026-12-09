# PRD — Companion di Probabilità e Statistica

**Corso:** Ingegneria Gestionale, Politecnico di Bari  
**Stato:** prima bozza consolidata, da validare con prove progressive su smartphone

## 1. Obiettivo

Aiutare chi segue il corso a recuperare rapidamente una definizione, una formula o un termine senza perdere il filo della lezione. L’app serve anche a ripassare prima di entrare in aula. Non sostituisce gli appunti né propone un corso parallelo.

## 2. Esperienza dello studente

### Home: prerequisiti per la lezione

- A ogni apertura l’app parte in modalità guidata e mostra la lezione che il docente ha indicato come «prossima» nella checklist.
- Per impostazione predefinita la home elenca solo i prerequisiti **diretti e già trattati** degli argomenti previsti, senza duplicati. Non elenca i nuovi argomenti e non aggiunge automaticamente i prerequisiti più a monte.
- Se il docente indica una lista di **Richiami per la lezione**, questa sostituisce la lista automatica. Si vedono solo le schede già trattate, nell’ordine indicato. I richiami non cambiano le dipendenze delle schede o del grafo.
- Se non è indicata una prossima lezione, la home applica la stessa regola all’ultima lezione svolta.

### Schede: una nozione al volo

Ogni scheda contiene una spiegazione breve, la formula quando serve e, in fondo, i link ai propri prerequisiti diretti. Le formule sono scritte in LaTeX e visualizzate come notazione matematica impaginata, non come sorgente. Per esempio, da «Varianza calcolata sui dati» si può passare a «Media calcolata sui dati» senza tornare alla home. Gli appunti LaTeX del docente saranno il riferimento per formule, notazione e terminologia.

### Grafo e modalità di consultazione

- **Guidata:** il **Grafo degli argomenti trattati** è cumulativo e mostra tutti gli argomenti già trattati, anche quelli non necessari alla lezione corrente, e le dipendenze tra di essi. Gli argomenti «prossimi» compaiono solo quando vengono segnati come trattati.
- **Sbloccata:** l’intero programma è consultabile sia tramite il grafo sia tramite il **Glossario**, che elenca tutte le schede. Alla riapertura l’app riparte sempre in modalità guidata.
- **In entrambe le modalità**, toccare un nodo del grafo apre subito la scheda dell’argomento, senza un passaggio intermedio. I nodi possono condividere colore ed etichetta di gruppo, senza essere accorpati. Il gruppo è solo visivo: non crea dipendenze né modifica la home.

### Spoiler e ritorno alla modalità guidata

- Prima di sbloccare il programma, l’app mostra una conferma intitolata **Spoiler sul programma**: «Il grafo e le schede includeranno anche gli argomenti delle prossime lezioni. Vuoi continuare?» Sono sufficienti due pulsanti, senza quiz né caselle da spuntare.
- **Resta in modalità guidata** chiude l’avviso e lascia lo studente nella schermata di partenza. **Mostra tutto** attiva la modalità sbloccata: chi è nel grafo rimane nel grafo e vede tutto il programma; dalle altre schermate si apre il **Glossario**.
- Il comando **Torna alla modalità guidata** è disponibile anche dentro le schede e non chiede conferma. Dal grafo completo si rimane nel grafo, che torna a mostrare solo gli argomenti trattati. Da una scheda già trattata si rimane nella stessa scheda. Dal glossario o da una scheda futura si torna alla home normale: prossima lezione se indicata, altrimenti ultima svolta.

## 3. Contenuti e lavoro del docente

La **checklist** è raggruppata per lezione e tiene separato lo stato dai titoli. Per ogni lezione, l’elenco dei titoli si può copiare in Esse3 senza ripulirlo da formule o prerequisiti. Gli eventuali richiami manuali stanno in una sezione separata dagli argomenti svolti. Dopo ogni lezione il docente aggiorna su GitHub gli argomenti svolti e indica quelli previsti per la prossima.

Le **schede** contengono i testi e i riferimenti stabili ai propri prerequisiti diretti. Ogni dipendenza si dichiara una volta sola: lo stesso dato alimenta i prerequisiti automatici della home, i link e il grafo. Ritoccare il titolo di una scheda non deve rompere i collegamenti.

Per le prime prove si useranno pochi argomenti di esempio di probabilità e statistica, sufficienti a mostrare una lezione, una formula e una catena di prerequisiti. Gli esempi serviranno anche da modello per i contenuti effettivi del corso. Il formato testuale esatto dei file sarà definito al momento dell’implementazione.

## 4. Vincoli

- **Mobile-first:** l’uso principale è su smartphone; su desktop va bene mantenere un layout stretto.
- **Pubblicazione statica:** GitHub Pages, senza backend. L’installabilità come PWA è opzionale.
- **Privacy:** nessun login, raccolta dati o tracciamento degli studenti. Non serve `localStorage` per ripristinare lezione o modalità: la lezione iniziale viene dalla checklist e la modalità iniziale è sempre guidata.
- **Esami:** ogni data in calendario blocca l’app da mezzanotte alla mezzanotte successiva nel fuso **Europe/Rome**. L’app mostra un avviso al posto della consultazione di schede, grafo e glossario. Il docente può forzare l’apertura o la chiusura indicando una data nel file di configurazione su GitHub. L’intervento prevale sul calendario solo per quel giorno; a mezzanotte torna a valere il calendario. Le modifiche salvate su GitHub entrano in vigore dopo il deploy e una nuova apertura o ricarica dell’app. Il blocco è **dissuasivo**: non impedisce l’accesso diretto ai materiali pubblici o alle copie già salvate.

## 5. Rilascio per tappe verificabili

| Tappa | Cosa si aggiunge | Prova sul telefono |
|---|---|---|
| **1. Ripasso in aula** | Home sulla lezione corrente, poche schede di esempio e link ai prerequisiti. | Apro l’app, trovo la varianza e passo alla media. La home non mostra argomenti futuri e, se non c’è una prossima lezione, torna all’ultima svolta. |
| **2. Grafo guidato** | Grafo cumulativo dei soli argomenti trattati, con accesso diretto alle schede. | Segno una lezione come svolta e verifico che, dopo la pubblicazione, i suoi argomenti compaiano nel grafo. Tocco un nodo e si apre subito la scheda. |
| **3. Consultazione completa** | Conferma spoiler, elenco delle schede, grafo completo e ritorno alla modalità guidata. | Annullo la conferma e resto dove sono; poi scelgo «Mostra tutto»: dalla home arrivo al glossario, dal grafo resto nel grafo. Apro una scheda futura sia dal glossario sia dal grafo. Tornando alla modalità guidata, resto nel grafo o in una scheda già trattata, mentre dal glossario o da una scheda futura torno alla home. Alla riapertura l’app parte in modalità guidata. |
| **4. Blocco esami** | Calendario giornaliero, intervento manuale a scadenza e avviso, da verificare prima della diffusione agli studenti. | Verifico che una data in calendario mostri l’avviso. Forzo l’apertura in un giorno d’esame e la chiusura fuori calendario. Dal giorno successivo torna a valere il calendario. |

Ogni tappa si ferma per una prova del docente prima di passare alla successiva. Nelle prime tappe checklist e blocco si aggiornano direttamente su GitHub, anche da smartphone. La PWA e un’interfaccia docente dedicata si valutano dopo le prove: non sono condizioni per iniziare. Per l’interfaccia docente si prevede un comando **Copia per Esse3** che copia in testo semplice i titoli degli argomenti svolti della lezione, uno per riga, senza link o richiami.
