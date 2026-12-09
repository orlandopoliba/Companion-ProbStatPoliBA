# Companion di Probabilità e Statistica

Questa versione implementa le quattro tappe del [PRD](PRD.md): **ripasso in aula**, **grafo guidato**, **consultazione completa** e **blocco esami**. I contenuti sono esempi, non materiale definitivo del corso.

## Prova in locale

Dalla cartella del progetto, avvia `python3 -m http.server 8000 --bind 127.0.0.1` e apri <http://127.0.0.1:8000/> nel browser sullo stesso dispositivo. Non aprire `index.html` come file: la pagina carica i contenuti via HTTP. Non ci sono dipendenze da installare o comandi di build. Per i test dei contenuti: `node --test`.

## Prova su GitHub Pages

Dopo aver caricato i file su GitHub, in **Settings → Pages** seleziona **Deploy from a branch**, il branch che contiene i file e la cartella **/ (root)**. Apri sul telefono l’URL indicato da Pages dopo il deploy. Dopo una modifica, aspetta che il nuovo deploy sia completato e ricarica la pagina.

1. Per partire dallo scenario di prova, imposta la Lezione 3 come `prossima` in `contenuti/lezioni.md` e lascia Lezione 1 e Lezione 2 come `svolta`. La home deve indicare «Lezione 3» e mostrare varianza e media, non deviazione standard.
2. Apri «Varianza calcolata sui dati»: verifica la formula e segui il link a «Media calcolata sui dati».
3. Apri **Grafo**: devono esserci solo media e varianza, collegate da una freccia. Tocca varianza per aprire direttamente la scheda.
4. Segna la Lezione 3 come `svolta`. Dopo il deploy e la ricarica, il grafo deve includere anche deviazione standard e dati standardizzati con le loro frecce. Se invece segni la Lezione 3 come `prevista`, la home deve tornare all’ultima lezione svolta (Lezione 2) e mostrare solo la media.

### Prova della modalità sbloccata

Con la Lezione 3 ancora `prossima`, dalla home tocca **Sblocca il programma**. Scegli **Resta in modalità guidata** per verificare che la schermata non cambi, poi apri di nuovo l’avviso e scegli **Mostra tutto**: deve aprirsi il **Glossario**. Ripeti lo sblocco partendo dal **Grafo degli argomenti trattati**: devi restare nel grafo, che ora mostra tutto il programma. Cerca «Deviazione standard» sia nel glossario sia nel grafo completo.

Prova **Torna alla modalità guidata** da grafo, scheda trattata, scheda futura ed elenco: nei primi due casi rimani nella schermata, negli altri due torni alla home. Ricaricando l’app, riparti sempre dalla home in modalità guidata, anche se prima eri in una scheda futura.

## Programmare e provare il blocco esami

Apri [`contenuti/esami.json`](contenuti/esami.json) su GitHub e tocca la matita per modificarlo. Il file parte con un calendario vuoto. Inserisci le date degli appelli in `dateEsami` nel formato `AAAA-MM-GG`; ad esempio:

```json
{
  "dateEsami": ["2027-01-18", "2027-02-08"],
  "intervento": null
}
```

- **Automatico:** `"intervento": null`. Le date in calendario sono bloccate per l’intera giornata secondo l’ora di Roma.
- **Chiudi per un giorno:** sostituisci `null` con `{"data": "2027-01-18", "azione": "blocca"}`, usando la data che vuoi bloccare.
- **Apri per un giorno:** usa `{"data": "2027-01-18", "azione": "apri"}` per ignorare un blocco di calendario quel giorno.

L’intervento prevale solo nella data indicata. A mezzanotte torna a valere il calendario, senza dover modificare il file. Se vuoi annullare prima l’intervento, rimetti `null`. Salva con un commit su GitHub, aspetta il deploy e ricarica l’app. Una scheda già aperta rileva il cambio di giorno (al ritorno in primo piano o al controllo periodico, ogni 30 secondi), ma **non** rileva una nuova configurazione pubblicata finché non viene ricaricata.

**Prova sul telefono**, in un deploy di prova: aggiungi la data di oggi al calendario e verifica l’avviso con `intervento` a `null`. Imposta poi `apri` per oggi e verifica che la home torni disponibile. Infine rimuovi oggi dal calendario e imposta `blocca` per oggi: l’avviso deve ricomparire. Ripristina la configurazione reale dopo la prova.

Il controllo usa l’orologio del dispositivo e riguarda solo l’interfaccia: i file pubblici e le copie già salvate restano accessibili fuori dall’app. Se il file non si carica o non è valido, l’app non mostra i contenuti e invita a ricaricare.

## Aggiornare i contenuti

- **[`contenuti/lezioni.md`](contenuti/lezioni.md):** ogni lezione ha un titolo seguito da `| svolta`, `| prossima` oppure `| prevista`. L’ordine nel file è cronologico e può esserci al massimo una lezione `prossima`. Gli argomenti sono link alle schede: dalla vista Markdown di GitHub puoi copiare in Esse3 la sola lista dei titoli. A fine lezione, assicurati che nella lista restino solo gli argomenti effettivamente svolti prima di segnare la lezione come `svolta`; sposta quelli rinviati nella lezione a cui appartengono.
- **[`contenuti/schede/`](contenuti/schede/):** una scheda per argomento, con titolo `#`, spiegazione in testo semplice e sezioni facoltative `## Formula` e `## Prerequisiti`. Elenca solo i prerequisiti diretti come link relativi ai file delle altre schede. Il nome del file è il riferimento stabile: tienilo invariato se cambi il titolo. Se cambi anche il titolo in checklist, sarà quello nuovo ad apparire negli elenchi e nel testo da copiare in Esse3.
- Usa la struttura degli esempi: questa prima versione legge solo quel sottoinsieme di Markdown. Sotto `## Formula` inserisci un blocco LaTeX delimitato da `$$`, come nella [scheda della varianza](contenuti/schede/varianza-dati.md). L’app lo impagina con KaTeX 0.19.1, incluso in `vendor/katex/` con la sua licenza MIT: non servono CDN o richieste a servizi esterni. Le spiegazioni restano testo semplice.
