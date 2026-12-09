# Companion di Probabilità e Statistica

Questa versione implementa le prime tre tappe del [PRD](PRD.md): **ripasso in aula**, **grafo guidato** e **consultazione completa**. Non include ancora il blocco esami. I contenuti sono esempi, non materiale definitivo del corso.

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

## Aggiornare i contenuti

- **[`contenuti/lezioni.md`](contenuti/lezioni.md):** ogni lezione ha un titolo seguito da `| svolta`, `| prossima` oppure `| prevista`. L’ordine nel file è cronologico e può esserci al massimo una lezione `prossima`. Gli argomenti sono link alle schede: dalla vista Markdown di GitHub puoi copiare in Esse3 la sola lista dei titoli. A fine lezione, assicurati che nella lista restino solo gli argomenti effettivamente svolti prima di segnare la lezione come `svolta`; sposta quelli rinviati nella lezione a cui appartengono.
- **[`contenuti/schede/`](contenuti/schede/):** una scheda per argomento, con titolo `#`, spiegazione in testo semplice e sezioni facoltative `## Formula` e `## Prerequisiti`. Elenca solo i prerequisiti diretti come link relativi ai file delle altre schede. Il nome del file è il riferimento stabile: tienilo invariato se cambi il titolo. Se cambi anche il titolo in checklist, sarà quello nuovo ad apparire negli elenchi e nel testo da copiare in Esse3.
- Usa la struttura degli esempi: questa prima versione legge solo quel sottoinsieme di Markdown. Sotto `## Formula` inserisci un blocco LaTeX delimitato da `$$`, come nella [scheda della varianza](contenuti/schede/varianza-dati.md). L’app lo impagina con KaTeX 0.19.1, incluso in `vendor/katex/` con la sua licenza MIT: non servono CDN o richieste a servizi esterni. Le spiegazioni restano testo semplice.
