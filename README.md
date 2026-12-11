# Companion di Probabilità e Statistica

Questa versione implementa le quattro tappe del [PRD](PRD.md): **ripasso in aula**, **grafo guidato**, **consultazione completa** e **blocco esami**. I contenuti del pilota sono ricavati dagli appunti del corso. La divisione in lezioni è provvisoria e all’inizio nessuna lezione risulta svolta.

## Prova in locale

Dalla cartella del progetto, avvia `python3 -m http.server 8000 --bind 127.0.0.1` e apri <http://127.0.0.1:8000/> nel browser sullo stesso dispositivo. Non aprire `index.html` come file: la pagina carica i contenuti via HTTP. Non ci sono dipendenze da installare o comandi di build. Per i test dei contenuti: `node --test`.

## Prova su GitHub Pages

Dopo aver caricato i file su GitHub, in **Settings → Pages** seleziona **Deploy from a branch**, il branch che contiene i file e la cartella **/ (root)**. Apri sul telefono l’URL indicato da Pages dopo il deploy. Dopo una modifica, aspetta che il nuovo deploy sia completato e ricarica la pagina.

### Prova con le lezioni pilota

1. Parti da [`contenuti/lezioni.md`](contenuti/lezioni.md) con tutte le lezioni `prevista`. La home indica «Concetti di base» e non mostra prerequisiti; il grafo guidato è vuoto. Se compare «Consultazione sospesa», controlla che oggi non sia ancora incluso nel calendario usato per la prova del blocco esami.
2. Per simulare la fine della prima lezione, imposta Lezione 1 come `svolta`. La Lezione 2 diventa automaticamente la prossima. Dopo la ricarica (e il deploy, se usi GitHub Pages), la home mostra «Dati di un campione». Apri la scheda e segui il link a «Campione». Nel grafo trovi tutti gli argomenti della prima lezione e nessuno della seconda.
3. Segna Lezione 2 come `svolta`: la Lezione 3 diventa la prossima. La home mostra solo i richiami manuali della Lezione 3, tra cui «Frequenza assoluta» e «Frequenza relativa». Apri una delle due schede per verificare la formula LaTeX. Se rimuovi la sezione `### Richiami per la lezione`, tornano visibili i prerequisiti automatici. Nel grafo sono visibili anche le frequenze, ma non ancora moda e media.
4. Segna la Lezione 3 come `svolta`: la Lezione 4 su varianza e deviazione standard diventa la prossima. Non ha richiami manuali: verifica che la home ricavi i prerequisiti dalle schede degli argomenti previsti.
5. Finita la simulazione, ripristina gli stati del punto 1.

### Prova della modalità sbloccata

Finché la Lezione 3 non è `svolta`, dalla home tocca **Sblocca il programma**. Scegli **Resta in modalità guidata** per verificare che la schermata non cambi, poi apri di nuovo l’avviso e scegli **Mostra tutto**: deve aprirsi il **Glossario**. Ripeti lo sblocco partendo dal **Grafo degli argomenti trattati**: devi restare nel grafo, che ora mostra tutti i contenuti del pilota. Apri «Media calcolata sui dati di un campione» sia dal glossario sia dal grafo completo.

Il **Glossario** è disponibile anche senza sbloccare il programma: verifica che mostri solo gli argomenti trattati. Prova **Torna alla modalità guidata** da grafo, glossario, scheda trattata e scheda futura: solo dalla scheda futura torni alla home; nel glossario e nel grafo resti dove sei e gli argomenti non ancora trattati scompaiono. Ricaricando l’app, riparti sempre dalla home in modalità guidata, anche se prima eri in una scheda futura.

### Prova del registro studenti

Apri **Registro** nel menu dell’app. Devono comparire solo le lezioni `svolta`, nell’ordine della checklist, con la data se presente e i titoli degli argomenti, senza richiami manuali. Tocca un titolo collegato per aprire la relativa scheda. «Concetti di base della statistica descrittiva» è una voce di solo registro: il titolo non apre una scheda e non compare in glossario o grafo. Passa alla modalità sbloccata e riapri **Registro**: le lezioni previste non devono comparire neanche lì.

## Area docente

Apri l’[area docente autenticata](https://companion-probstat-docente.gianluca-orlando.workers.dev/docente/). Il vecchio indirizzo `/docente/` su GitHub Pages rimanda qui; non esiste un secondo editor.

- **Accedi:** entra con GitHub o chiudi la sessione con **Esci**.
- **Chiudi lezione:** indica la data effettiva di svolgimento (oggi è già selezionato, ma puoi cambiarla), poi rivedi e conferma gli argomenti svolti della prossima lezione. I rinviati passano alla successiva; se manca, creala in **Gestisci**. Qui trovi anche **Copia per Esse3**, che preseleziona la lezione appena chiusa, ma permette di scegliere qualsiasi lezione svolta.
- **Gestisci:** crea una lezione o scegline una prevista da modificare. Puoi impostare argomenti e richiami; la data si indica solo alla chiusura. Lo spostamento da un’altra lezione prevista chiede conferma. Da qui puoi anche aprire l’editor di GitHub per correggere lezioni svolte o aggiornare il calendario degli esami.

**Prova senza pubblicare:** crea una lezione in **Gestisci**, poi chiudi la prossima in **Chiudi lezione** con un rinvio. Da una qualunque delle due schede premi **Pubblica su GitHub** per vedere il riepilogo di tutte le lezioni toccate. Il commit della sola checklist su `main` parte soltanto con **Conferma e pubblica**. Puoi usare **Indietro** e ricaricare per scartare la bozza. Dopo un commit attendi il deploy per vedere le modifiche nell’app studenti.

Per configurazione e deploy del Worker, vedi [servizio-docente/README.md](servizio-docente/README.md).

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

- **[`contenuti/programma.md`](contenuti/programma.md):** elenco fisso degli argomenti, nell’ordine del corso. Usa `- [Titolo](schede/id.md)` se esiste una scheda; altrimenti usa `- Titolo <!-- id: id-stabile -->`, come per «Concetti di base della statistica descrittiva». Entrambi i tipi si possono pianificare e copiare per Esse3. Solo le voci con scheda alimentano il glossario, il grafo e la scelta dei richiami.
- **[`contenuti/lezioni.md`](contenuti/lezioni.md):** intestazione del tipo `## Lezione 4 | prevista` oppure `## Lezione 4 | svolta | 2027-03-15`. La data di svolgimento si salva alla chiusura; le lezioni già nel file restano leggibili anche se hanno date nel vecchio formato o se non ne hanno. La prima `prevista` nel file è la prossima, indipendentemente dalle date. A fine lezione, lascia nella lista solo gli argomenti effettivamente svolti prima di segnare la lezione come `svolta`; sposta quelli rinviati nella lezione successiva.
- **Richiami manuali:** per una lezione puoi separare `### Argomenti` (la lista da copiare in Esse3) e `### Richiami per la lezione` (i link da mostrare nella home). La [Lezione 3](contenuti/lezioni.md) è un esempio. La lista manuale sostituisce quella automatica e conserva l’ordine e i titoli scelti; le schede non ancora trattate restano nascoste. Senza link manuali, l’app usa i prerequisiti automatici.
- **[`contenuti/schede/`](contenuti/schede/):** una scheda per argomento, con titolo `#`, spiegazione in testo semplice e sezioni facoltative `## Formula` e `## Prerequisiti`. Elenca solo i prerequisiti diretti come link relativi ai file delle altre schede. Il nome del file è il riferimento stabile: tienilo invariato se cambi il titolo. Se cambi anche il titolo in checklist, sarà quello nuovo ad apparire negli elenchi e nel testo da copiare in Esse3.
- Usa la struttura degli esempi: l’app legge solo quel sottoinsieme di Markdown. Sotto `## Formula` inserisci un blocco LaTeX delimitato da `$$`, come nella [scheda della frequenza assoluta](contenuti/schede/frequenza-assoluta.md). L’app lo impagina con KaTeX 0.19.1, incluso in `vendor/katex/` con la sua licenza MIT: non servono CDN o richieste a servizi esterni. Nelle spiegazioni puoi usare Markdown inline (`**grassetto**`, `*corsivo*`, codice tra backtick e link) e LaTeX nel testo con `$...$`, per esempio `La **frequenza assoluta** $f_j$ conta le occorrenze di $v_j$.` Il Markdown inline è impaginato da markdown-it 15.0.3, incluso in `vendor/markdown-it/` con la licenza MIT. Non incollare comandi da preambolo, figure o ambienti dell’intero documento LaTeX.

- **[`contenuti/gruppi-grafo.md`](contenuti/gruppi-grafo.md):** per ogni gruppo usa un titolo come `## Frequenze | blu`, seguito dai link alle schede. I colori disponibili sono `verde`, `blu`, `ocra`, `viola`, `rosa` e `turchese`. Ogni scheda può stare in un solo gruppo; quelle non elencate restano neutre. Colori ed etichette non cambiano la home, le frecce o quali nodi compaiono nel grafo guidato.

### Esempio: dalla scaletta alla scheda

«Frequenza assoluta» e «la somma delle frequenze assolute è uguale all’ampiezza del campione» sono due voci della scaletta, ma formano un’unica nozione da consultare: nella checklist diventano un solo titolo e nella scheda si trovano insieme definizione e proprietà. Invece «Frequenza relativa» ha un proprio file e rimanda alla frequenza assoluta con un link in `## Prerequisiti`. Dati di un campione è raggiungibile passando dalla scheda della frequenza assoluta, senza duplicare il link nella relativa.

Per aggiungere una nozione: crea la scheda con un nome stabile (per esempio `frequenza-assoluta.md`), inseriscila come `- [Titolo per Esse3](schede/frequenza-assoluta.md)` nel programma e poi assegnala alla lezione pertinente dal pannello docente e aggiungi nella scheda solo i link ai prerequisiti diretti. Una lezione contiene i titoli da copiare nel registro, non formule, dipendenze o spunte sui singoli argomenti. La presentazione del corso e gli esercizi non richiedono schede nel pilota; le classi modali e la media approssimata per dati raggruppati in classi restano fuori per ora.

Le fonti in `raw/` restano locali e non vengono incluse nel repository di pubblicazione: si pubblicano solo i contenuti selezionati in `contenuti/`.
