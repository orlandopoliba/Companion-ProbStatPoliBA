# Companion di Probabilità e Statistica

Questa versione implementa le quattro tappe del [PRD](PRD.md): **ripasso in aula**, **grafo guidato**, **consultazione completa** e **blocco esami**. I contenuti definitivi si preparano una lezione alla volta dagli appunti del corso, con revisione del docente prima di passare alla successiva.

## Identità visiva delle classi

L’accento identifica la classe, non la sezione: A-K e L-Z devono restare distinguibili a colpo d’occhio in ogni redesign, sia in tema chiaro sia in tema scuro. La scelta iniziale anticipa lo stesso accento che accompagna la classe nell’header e nella navigazione. Mantenere anche il nome della classe: il colore non deve essere l’unico segnale. Le palette sono centralizzate in `styles.css` tramite `data-classe`; i componenti usano `--accent` e `--highlight`. I colori dei gruppi del grafo hanno un significato separato.

## Prova in locale

Dalla cartella del progetto, avvia `python3 -m http.server 8000 --bind 127.0.0.1` e apri <http://127.0.0.1:8000/> nel browser sullo stesso dispositivo. Non aprire `index.html` come file: la pagina carica i contenuti via HTTP. Non ci sono dipendenze da installare o comandi di build. Per i test dei contenuti: `node --test`.

## Prova su GitHub Pages

Dopo aver caricato i file su GitHub, in **Settings → Pages** seleziona **Deploy from a branch**, il branch che contiene i file e la cartella **/ (root)**. Apri sul telefono l’URL indicato da Pages dopo il deploy. Dopo una modifica, aspetta che il nuovo deploy sia completato e ricarica la pagina.

### Installare ProbStat sul telefono

- **Android, Chrome:** apri il sito in Chrome e dal menu **⋮** scegli **Installa app** oppure **Aggiungi alla schermata Home → Installa** (il nome dipende dalla versione).
- **iPhone, Safari:** apri **Condividi → Aggiungi alla schermata Home**. Se compare **Apri come app web**, lascialo attivo.

L’icona **ProbStat** apre un’unica app con la scelta **A-K / L-Z**. Non serve installarla per usare i link. L’app installata richiede Internet e non conserva schede o registri per la consultazione offline.

### Prova delle due classi

Il [link generico](https://orlandopoliba.github.io/Companion-ProbStatPoliBA/) chiede sempre la classe. I link diretti [A-K](https://orlandopoliba.github.io/Companion-ProbStatPoliBA/A-K/) e [L-Z](https://orlandopoliba.github.io/Companion-ProbStatPoliBA/L-Z/) aprono la home della rispettiva classe; **Cambia classe** torna alla scelta. Il blocco esami vale su tutti e tre i link.

I registri studenti sono `contenuti/lezioni-a-k.md` e `contenuti/lezioni-l-z.md`. Per collaudare l’indipendenza delle classi, prepara in locale avanzamenti diversi e confronta il **Registro** e il glossario guidato delle due classi.

### Prova della modalità sbloccata

Per consultare le schede anche con un registro vuoto, dalla home della classe apri il menu e attiva **Sblocca contenuti**. Scegli **Resta sul percorso guidato** per verificare che la schermata non cambi, poi riapri l’avviso e scegli **Sblocca tutti i contenuti**: deve aprirsi il **Glossario**. Ripeti lo sblocco partendo dal grafo: devi restare nel grafo, che ora mostra tutte le schede del programma disponibile. Se il programma contiene schede, aprine una dal glossario e dal grafo completo.

La ricerca nel Glossario usa MiniSearch 7.2.0, incluso localmente in `vendor/minisearch-7.2.0/`. Indicizza titolo e spiegazione delle sole schede consultabili al primo accesso a ciascuna modalità e riusa l’indice in memoria. Supporta prefissi e refusi; una corrispondenza nella sola spiegazione mostra un breve estratto nella card.

Il **Glossario** è disponibile anche senza sbloccare il programma: verifica che mostri solo gli argomenti trattati. Prova a disattivare **Sblocca contenuti** da grafo, glossario, scheda trattata e scheda futura: solo dalla scheda futura torni alla home; nel glossario e nel grafo resti dove sei e gli argomenti non ancora trattati scompaiono. Ricaricando l’app, riparti sempre dalla home in modalità guidata, anche se prima eri in una scheda futura.

### Prova del registro studenti

Con almeno una lezione svolta nel registro di prova della classe, apri **Registro** nel menu dell’app. Devono comparire solo le lezioni `svolta`, nell’ordine della checklist, con la data se presente e i titoli degli argomenti, senza richiami manuali. Tocca un titolo collegato per aprire la relativa scheda. «Concetti di base della statistica descrittiva» è una voce di solo registro: il titolo non apre una scheda e non compare in glossario o grafo. Passa alla modalità sbloccata e riapri **Registro**: le lezioni previste non devono comparire neanche lì.

## Area docente

Dopo l’accesso scegli **A-K** o **L-Z**. La classe attiva è indicata sopra le schede e nel riepilogo di pubblicazione. Passando a un’altra classe si apre una nuova pagina: pubblica prima la bozza se vuoi conservarla. Ogni commit aggiorna solo il registro della classe attiva, che gli studenti vedono dopo il deploy di Pages. La vecchia checklist non è più usata.

Apri l’[area docente autenticata](https://companion-probstat-docente.gianluca-orlando.workers.dev/docente/). Il vecchio indirizzo `/docente/` su GitHub Pages rimanda qui; non esiste un secondo editor.

- **Accedi:** entra con GitHub o chiudi la sessione con **Esci**.
- **Chiudi lezione:** indica la data effettiva di svolgimento (oggi è già selezionato, ma puoi cambiarla), poi rivedi e conferma gli argomenti svolti della prossima lezione. I rinviati passano alla successiva; se manca, creala in **Gestisci**. Qui trovi anche **Copia per Esse3**, che preseleziona la lezione appena chiusa, ma permette di scegliere qualsiasi lezione svolta.
- **Gestisci:** crea una lezione o scegline una prevista da modificare. Puoi impostare argomenti e richiami; la data si indica solo alla chiusura. Lo spostamento da un’altra lezione prevista chiede conferma. Da qui puoi anche aprire l’editor di GitHub per correggere lezioni svolte o aggiornare il calendario degli esami.

**Prova senza pubblicare:** nella bozza di una classe, prepara due lezioni previste e assegna un argomento alla prima. In **Chiudi lezione**, togli la spunta all’argomento. Chiudi la lezione di prova e controlla che l’argomento sia rinviato alla lezione successiva e non compaia nella copia per Esse3. Da una qualunque delle due schede premi **Pubblica su GitHub** per vedere il riepilogo di tutte le lezioni toccate. Il commit della sola checklist su `main` parte soltanto con **Conferma e pubblica**. Puoi usare **Indietro** e ricaricare per scartare la bozza.

**Pianifica per entrambe:** scegli una lezione prevista o **Nuova lezione in coda** per A-K e L-Z. Ogni argomento o richiamo ha una spunta per **A-K** e una per **L-Z**. Sono preselezionate le voci già presenti nelle due lezioni scelte. L’elenco indica anche dove è previsto o già svolto ogni argomento; cambiando una spunta modifichi solo la classe relativa. Apri **Vedi anteprima per classe** per verificare le due destinazioni, gli spostamenti e gli argomenti già svolti che verranno ignorati. Solo **Conferma e pubblica su GitHub** aggiorna i registri, con un unico commit. I due piani rimangono indipendenti.

**Esse3:** apri la scheda **Esse3**, scegli la classe, seleziona il modello `.xls` vuoto della classe e premi **Prepara Excel**. Scarica il registro cumulativo: contiene soltanto le lezioni svolte e pubblicate, con data, titolo, argomenti e tipo `0001` (lezione). Aggiungi a mano gli orari e le ore accademiche prima di importarlo. Per il primo collaudo usa **File di prova: esporta solo la prima lezione**. La compilazione avviene nel browser, senza inviare il modello al server.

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
- **Checklist Markdown** (`lezioni-a-k.md` e `lezioni-l-z.md`): intestazione del tipo `## Lezione 4 | prevista` oppure `## Lezione 4 | svolta | 2027-03-15`. La data di svolgimento si salva alla chiusura; le lezioni già nel file restano leggibili anche se hanno date nel vecchio formato o se non ne hanno. La prima `prevista` nel file è la prossima, indipendentemente dalle date. A fine lezione, lascia nella lista solo gli argomenti effettivamente svolti prima di segnare la lezione come `svolta`; sposta quelli rinviati nella lezione successiva.
- **Richiami manuali:** per una lezione puoi separare `### Argomenti` (la lista da copiare in Esse3) e `### Richiami per la lezione` (i link da mostrare nella home). La lista manuale sostituisce quella automatica e conserva l’ordine e i titoli scelti; le schede non ancora trattate restano nascoste. Senza link manuali, l’app usa i prerequisiti automatici.
- **`contenuti/schede/`:** una scheda per argomento, con titolo `#`, spiegazione in testo semplice e sezioni facoltative `## Formula` e `## Prerequisiti`. Elenca solo i prerequisiti diretti come link relativi ai file delle altre schede. Il nome del file è il riferimento stabile: tienilo invariato se cambi il titolo. Se cambi anche il titolo in checklist, sarà quello nuovo ad apparire negli elenchi e nel testo da copiare in Esse3.
- Usa la struttura degli esempi: l’app legge solo quel sottoinsieme di Markdown. Nella spiegazione puoi alternare testo e più formule in blocco, anche senza righe vuote: scrivi `$$` su una riga, la formula sulle righe successive e `$$` su una nuova riga. È valido anche `$$x^2$$` su una riga a sé. La sezione facoltativa `## Formula` resta disponibile per una singola formula finale. L’app lo impagina con KaTeX 0.19.1, incluso in `vendor/katex/` con la sua licenza MIT: non servono CDN o richieste a servizi esterni. Nelle spiegazioni puoi usare Markdown inline (`**grassetto**`, `*corsivo*`, codice tra backtick e link) e LaTeX nel testo con `$...$`, per esempio `La **frequenza assoluta** $f_j$ conta le occorrenze di $v_j$.` Il Markdown inline è impaginato da markdown-it 15.0.3, incluso in `vendor/markdown-it/` con la licenza MIT. Non incollare comandi da preambolo, figure o ambienti dell’intero documento LaTeX.

- **[`contenuti/gruppi-grafo.md`](contenuti/gruppi-grafo.md):** per ogni gruppo usa un titolo come `## Frequenze | blu`, seguito dai link alle schede. I colori disponibili sono `verde`, `blu`, `ocra`, `viola`, `rosa` e `turchese`. Ogni scheda può stare in un solo gruppo; quelle non elencate restano neutre. Colori ed etichette non cambiano la home, le frecce o quali nodi compaiono nel grafo guidato.

### Esempio: dalla scaletta alla scheda

«Frequenza assoluta» e «la somma delle frequenze assolute è uguale all’ampiezza del campione» sono due voci della scaletta, ma formano un’unica nozione da consultare: nella checklist diventano un solo titolo e nella scheda si trovano insieme definizione e proprietà. Invece «Frequenza relativa» ha un proprio file e rimanda alla frequenza assoluta con un link in `## Prerequisiti`. Dati di un campione è raggiungibile passando dalla scheda della frequenza assoluta, senza duplicare il link nella relativa.

Il nome di ogni file in `contenuti/schede/` inizia con la posizione a tre cifre nel programma, contando solo le voci con scheda. Segue il titolo in minuscolo, senza accenti e con trattini tra le parole. Esempio: `- [Dati anomali e sospetti](schede/037-dati-anomali-e-sospetti.md)`. Il numero non compare nel titolo. In caso di rinumerazione vanno aggiornati anche i link nel programma, nei gruppi, nei registri e nei prerequisiti. Una lezione contiene i titoli da copiare nel registro, non formule, dipendenze o spunte sui singoli argomenti. Nella lista di redazione `raw/dettaglio_argomenti_labeled.md`, `r` indica una voce di solo registro, `o` un’osservazione da integrare in un’altra scheda e `-` una voce con scheda. Vedi [il PRD](PRD.md#6-prossimi-passi).

Le fonti in `raw/` restano locali e non vengono incluse nel repository di pubblicazione: si pubblicano solo i contenuti selezionati in `contenuti/`.
