# PRD — Companion di Probabilità e Statistica

**Corso:** Ingegneria Gestionale, Politecnico di Bari  
**Stato:** app funzionante, in redazione dei contenuti definitivi. Lo stile di riferimento è implementato: Poppins, card arrotondate, verde per A-K e viola per L-Z. L’area docente usa il blu. La [priorità](#6-prossimi-passi) è la revisione dei contenuti, una lezione alla volta.

## 1. Obiettivo

Aiutare chi segue il corso a recuperare rapidamente una definizione, una formula o un termine senza perdere il filo della lezione. L’app serve anche a ripassare prima di entrare in aula. Non sostituisce gli appunti né propone un corso parallelo.

## 2. Esperienza dello studente

### Scelta della classe

Le classi **A-K** e **L-Z** condividono programma, schede e dipendenze, ma hanno pianificazione e registro indipendenti. Il link generico chiede di scegliere una classe, senza preselezioni. Ogni classe ha anche un link diretto da condividere (`/A-K/` e `/L-Z/` sotto l’indirizzo dell’app) che salta la scelta. La classe attiva resta visibile e si può cambiare senza login. In modalità guidata, home, registro, glossario e grafo usano solo l’avanzamento della classe selezionata. Il registro resta della classe selezionata anche in modalità sbloccata; glossario e grafo completi mostrano invece il programma comune.

### Home: prerequisiti per la lezione

- A ogni apertura l’app parte in modalità guidata e mostra la **prossima lezione**: la prima lezione ancora `prevista` nell’ordine della checklist. «Prossima» è calcolato dall’app, non è uno stato da assegnare; la data non determina l’ordine.
- Per impostazione predefinita la home elenca solo i prerequisiti **diretti e già trattati** degli argomenti previsti, senza duplicati. Non elenca i nuovi argomenti e non aggiunge automaticamente i prerequisiti più a monte.
- Se il docente indica una lista di **Richiami per la lezione**, questa sostituisce la lista automatica. Si vedono solo le schede già trattate, nell’ordine indicato. I richiami non cambiano le dipendenze delle schede o del grafo.
- Se non rimangono lezioni previste, la home applica la stessa regola all’ultima lezione svolta.

### Registro delle lezioni

Gli studenti possono consultare il **Registro** sia in modalità guidata sia sbloccata. Mostra solo le lezioni svolte, nell’ordine della checklist, con la data quando presente e i titoli dei soli argomenti effettivamente svolti. Toccando un titolo collegato si apre la scheda. Le voci senza scheda compaiono come testo semplice. Le lezioni previste e i richiami non fanno parte del registro.

### Schede: una nozione al volo

Ogni scheda contiene una spiegazione breve, la formula quando serve e, in fondo, i link ai propri prerequisiti diretti. Le formule sono scritte in LaTeX e visualizzate come notazione matematica impaginata, non come sorgente. Per esempio, da «Varianza calcolata sui dati» si può passare a «Media calcolata sui dati» senza tornare alla home. Gli appunti LaTeX del docente saranno il riferimento per formule, notazione e terminologia.

### Grafo e modalità di consultazione

- **Guidata:** il **Grafo degli argomenti trattati** è cumulativo e mostra tutti gli argomenti già trattati, anche quelli non necessari alla lezione corrente, e le dipendenze tra di essi. Anche il **Glossario** elenca solo le schede degli argomenti già trattati. Gli argomenti «prossimi» compaiono in entrambi solo quando vengono segnati come trattati.
- **Sbloccata:** l’intero programma è consultabile sia tramite il grafo sia tramite il **Glossario**, che elenca tutte le schede. Alla riapertura l’app riparte sempre in modalità guidata.
- **In entrambe le modalità**, toccare un nodo del grafo apre subito la scheda dell’argomento, senza un passaggio intermedio. I nodi possono condividere colore ed etichetta di gruppo, senza essere accorpati. Il gruppo è solo visivo: non crea dipendenze né modifica la home.

### Spoiler e ritorno alla modalità guidata

- L’interruttore **Sblocca contenuti** nel menu apre la conferma **Spoiler sul programma**: «Verranno inclusi anche gli strumenti delle lezioni non ancora svolte. Vuoi continuare?» L’interruttore resta spento fino alla conferma.
- **Resta sul percorso guidato** chiude l’avviso e lascia lo studente nella schermata di partenza. **Sblocca tutti i contenuti** attiva la modalità sbloccata: chi è nel grafo rimane nel grafo e vede tutto il programma; dalle altre schermate si apre il **Glossario**.
- Spegnere **Sblocca contenuti** riporta alla modalità guidata senza conferma, anche dalle schede. Dal grafo o dal glossario si rimane nella stessa vista, che torna a mostrare solo gli argomenti trattati. Si resta anche nel registro o in una scheda già trattata. Da una scheda futura si torna alla home normale: prima lezione prevista, altrimenti ultima svolta.

## 3. Contenuti e lavoro del docente

Il **programma** è una lista ordinata e fissata nel Markdown. L’area docente consente di selezionare le voci del programma con caselle di spunta, non di crearle o modificarle. Gli argomenti di una lezione si presentano nell’ordine del programma. Ogni voce può avere una scheda consultabile oppure comparire solo nel registro e nella copia per Esse3. Le voci senza scheda si possono pianificare e segnare come svolte, ma non entrano nel glossario, nel grafo o nei richiami e non generano prerequisiti automatici.

La **checklist** mantiene due registri, uno per **A-K** e uno per **L-Z**. Ciascuno conserva, per ogni lezione, data, stato (`prevista` o `svolta`), elenco degli argomenti e, separatamente, gli eventuali richiami manuali. La redazione definitiva parte da due registri vuoti e sostituisce anche il programma, le schede e i gruppi del grafo di prova. Prima della chiusura l’elenco contiene gli argomenti previsti; dopo la chiusura contiene solo quelli effettivamente svolti. La data effettiva di svolgimento si indica alla chiusura: è precompilata con oggi, si può cambiare e serve solo al registro. Una nuova lezione prevista non ha una data e l’ordine delle lezioni non cambia in base alle date. **Copia per Esse3** usa l’elenco definitivo dei titoli, senza formule, link o richiami.

Le **schede** contengono i testi e i riferimenti stabili ai propri prerequisiti diretti. Ogni dipendenza si dichiara una volta sola: lo stesso dato alimenta i prerequisiti automatici della home, i link e il grafo. Ritoccare il titolo di una scheda non deve rompere i collegamenti.

Il materiale in `contenuti/` cresce solo con la lezione in revisione e quelle già approvate. Il registro storico guida la sequenza didattica: date e stati storici non diventano lezioni svolte nei registri correnti.

## 4. Vincoli

- **Mobile-first:** l’uso principale è su smartphone; su desktop va bene mantenere un layout stretto.
- **Pubblicazione statica:** l’app studenti resta su GitHub Pages, senza backend. L’area docente autenticata resta sul Worker. L’app studenti è installabile come un’unica PWA: una nuova apertura parte dalla scelta A-K/L-Z. L’installazione non aggiunge una modalità offline; schede, registri e calendario non vengono salvati dal service worker.
- **Privacy:** nessun login, raccolta dati o tracciamento degli studenti. Non serve `localStorage` per ripristinare lezione o modalità: la lezione iniziale viene dalla checklist e la modalità iniziale è sempre guidata.
- **Esami:** ogni data in calendario blocca l’app da mezzanotte alla mezzanotte successiva nel fuso **Europe/Rome**. Il calendario e gli interventi manuali valgono per entrambe le classi: cambiare classe o usare un link diretto non riapre l’accesso. L’app mostra un avviso al posto della consultazione di schede, grafo, glossario e registro. Il docente può forzare l’apertura o la chiusura indicando una data nel file di configurazione su GitHub. L’intervento prevale sul calendario solo per quel giorno; a mezzanotte torna a valere il calendario. Le modifiche salvate su GitHub entrano in vigore dopo il deploy e una nuova apertura o ricarica dell’app. Il blocco è **dissuasivo**: non impedisce l’accesso diretto ai materiali pubblici o alle copie già salvate.

## 5. Rilascio per tappe verificabili

| Tappa | Cosa si aggiunge | Prova sul telefono |
|---|---|---|
| **1. Ripasso in aula** | Home sulla lezione corrente, poche schede di esempio e link ai prerequisiti. | Apro l’app, trovo la varianza e passo alla media. La home non mostra argomenti futuri e, se non c’è una prossima lezione, torna all’ultima svolta. |
| **2. Grafo guidato** | Grafo cumulativo dei soli argomenti trattati, con accesso diretto alle schede. | Segno una lezione come svolta e verifico che, dopo la pubblicazione, i suoi argomenti compaiano nel grafo. Tocco un nodo e si apre subito la scheda. |
| **3. Consultazione completa** | Conferma spoiler, elenco delle schede, grafo completo e ritorno alla modalità guidata. | Annullo la conferma e resto dove sono; poi scelgo «Sblocca tutti i contenuti»: dalla home arrivo al glossario, dal grafo resto nel grafo. Apro una scheda futura sia dal glossario sia dal grafo. Tornando alla modalità guidata, resto nel grafo, nel glossario o in una scheda già trattata; da una scheda futura torno alla home. Alla riapertura l’app parte in modalità guidata. |
| **4. Blocco esami** | Calendario giornaliero, intervento manuale a scadenza e avviso, da verificare prima della diffusione agli studenti. | Verifico che una data in calendario mostri l’avviso. Forzo l’apertura in un giorno d’esame e la chiusura fuori calendario. Dal giorno successivo torna a valere il calendario. |

Ogni tappa si ferma per una prova del docente prima di passare alla successiva. Nelle prime tappe checklist e blocco si aggiornano direttamente su GitHub, anche da smartphone. L’installazione della PWA resta facoltativa per chi consulta l’app: i link funzionano anche senza installarla.

### Area docente: flusso e prossime tappe

La pagina `/docente/` è separata dalla navigazione studenti. La classe attiva è esplicita durante la pianificazione, la chiusura e la copia per Esse3. **Copia per Esse3** preseleziona l’ultima lezione svolta della classe attiva e copia i titoli, uno per riga, senza link o richiami. Le lezioni svolte restano in sola lettura nell’interfaccia; eventuali correzioni si fanno direttamente nel Markdown.

L’area docente è ospitata sul Worker, separata dall’app studenti. Il vecchio `/docente/` su GitHub Pages è un rimando al Worker. Le schede sono **Accedi**, per la sessione GitHub; **Chiudi lezione**, per registrare lo svolgimento e copiare per Esse3; **Gestisci**, per creare o modificare lezioni previste; **Esse3**, per ottenere un export cumulativo.

**Chiudi lezione** e **Gestisci** condividono la stessa bozza. Da entrambe, **Pubblica su GitHub** apre un riepilogo di tutte le modifiche: solo la conferma successiva fa un commit diretto su `main`, limitato al registro della classe attiva (`contenuti/lezioni-a-k.md` o `contenuti/lezioni-l-z.md`). Il Markdown resta disponibile per confronto e copia. Se la checklist nel repository è cambiata dalla lettura iniziale, il servizio rifiuta il commit senza sovrascriverla. Il calendario degli esami resta fuori da questo flusso. Il sito studenti continua a non richiedere login.

1. **Pianifica una lezione.** Crea o modifica una lezione `prevista` e spunta argomenti e richiami dal programma, senza impostare una data. Se un argomento è già assegnato a un’altra lezione prevista, l’interfaccia propone di spostarlo e lo fa solo dopo conferma. Un argomento già svolto non si può pianificare di nuovo, ma resta selezionabile come richiamo. Si possono scegliere in anticipo anche richiami non ancora svolti: agli studenti appaiono solo quando sono stati trattati. Senza richiami manuali vale il calcolo automatico. **Prova sul telefono:** crea una lezione, sposta un argomento tra due lezioni previste, scegli un richiamo futuro e verifica il Markdown generato. La prossima lezione si ricava dall’ordine della lista, anche se le date sono in un ordine diverso.
2. **Chiudi la prossima lezione.** Si può chiudere solo la prima lezione prevista della classe attiva. Il docente conferma o modifica la data effettiva di svolgimento. Gli argomenti pianificati sono già spuntati: il docente può deselezionare quelli rimandati e aggiungerne di non pianificati da tutto il programma non ancora svolto. La selezione finale sostituisce la lista prevista e diventa l’elenco svolto. Gli argomenti previsti ma non spuntati passano alla lezione successiva, insieme a quelli già previsti, senza duplicati e in ordine di programma. Se non c’è una lezione successiva e ci sono rimandati, il docente deve crearla prima di poter chiudere quella corrente. Ogni argomento appena svolto viene tolto dalle lezioni future della sola classe attiva. Una chiusura, una data o un rinvio non cambiano l’altro registro. Dopo la chiusura, **Copia per Esse3** preseleziona la lezione appena chiusa e usa la bozza locale, anche prima del deploy. **Prova sul telefono:** chiudi una lezione con un rinvio e un argomento anticipato, poi verifica l’elenco per Esse3, il piano della lezione successiva e il Markdown da pubblicare.

### Export cumulativo per Esse3

Nella scheda **Esse3** il modello vuoto `.xls` esportato da Esse3 viene selezionato automaticamente in base alla classe attiva. L’app genera nel browser una riga per ogni lezione `svolta` e pubblicata su GitHub, nell’ordine della checklist, compilando data, titolo, descrizione con i titoli degli argomenti e tipo `0001` (lezione). Conserva i marcatori e gli identificativi del modello e lascia vuoti gli orari e le ore accademiche, che il docente completa prima di caricare manualmente il file. I modelli sono conservati nel database privato e accessibili solo all’area docente autenticata; nessun file Excel entra nel repository pubblico. Si può scaricare un file di prova con la sola prima lezione per collaudare l’importazione.

### Passaggio alle due classi: tappe da provare separatamente

| Tappa | Cosa si aggiunge | Prova sul telefono |
|---|---|---|
| **1. Scelta della classe lato studenti** | Link generico con scelta A-K/L-Z, link diretti e indicazione della classe attiva. Le viste guidate leggono solo il suo registro. | Con registri di prova diversi, apro il link generico e ciascuno dei link diretti. Verifico che le lezioni svolte e i prerequisiti di una classe non si riflettano nell’altra e che il blocco esami fermi entrambe. |
| **2. Registri indipendenti lato docente** | Scelta della classe nella pagina docente. Pianificazione, chiusura, data, rinvii e **Copia per Esse3** riguardano il registro attivo. | Chiudo una lezione di L-Z rinviando «Mediana». Verifico che il rinvio compaia solo nel piano di L-Z, che A-K resti invariata e che la copia per Esse3 dell’una non includa argomenti o lezioni dell’altra. |
| **3. Pianifica per entrambe** | Preparo una nuova lezione per entrambe oppure applico modifiche puntuali a due lezioni ancora previste, scelte esplicitamente anche se hanno numeri diversi. La checklist mostra due spunte per voce, preseleziona le voci delle lezioni scelte e indica eventuali assegnazioni ad altre lezioni. Il riepilogo è separato per classe. | Aggiungo un argomento scegliendo **A-K → Lezione 8** e **L-Z → Lezione 7**. Verifico che i richiami e i rinvii già presenti non vengano cancellati. Se A-K ha già svolto l’argomento, l’app propone l’aggiunta solo a L-Z e applica il risultato solo dopo conferma. |

Il Worker usa solo i due registri di classe. I dati di collaudo dei registri non fanno parte dei contenuti definitivi.

**Pianifica per entrambe** evita di preparare due volte lo stesso piano, ma non crea un legame permanente tra le lezioni: dopo la conferma ogni classe continua in modo indipendente. Per un argomento già assegnato a un’altra lezione prevista valgono le normali conferme di spostamento, nella classe interessata. Il riepilogo prima del commit indica cosa cambia per ciascuna classe, compresi spostamenti ed eventuali voci ignorate. Solo la conferma pubblica su `main`, con un unico commit dei registri che cambiano: se un registro o il programma è cambiato dal caricamento, la pubblicazione non parte. Un avanzamento concorrente del ramo durante il commit non viene sovrascritto.

## 6. Prossimi passi

### Priorità: redigere e approvare i contenuti lezione per lezione

1. Seguire l’ordine del registro dell’ultimo anno (`raw/A-K - Registro lezioni.md`), senza anticipare argomenti delle lezioni successive. Usare `raw/dettaglio_argomenti.md` per scomporre la lezione nelle voci del programma e segnalare eventuali accorpamenti o differenze rispetto al registro.
2. Per ogni voce decidere se basta una voce di solo registro o serve una scheda. **Ogni scheda deve basarsi sugli appunti del docente in `raw/md.zip`** per definizioni, notazione, formule ed esempi. Se manca un riscontro negli appunti, segnalarlo al docente prima di completare la scheda. Dichiarare solo i prerequisiti diretti, collegati a schede esistenti o della stessa lezione; tenere stabili gli identificativi.
3. Preparare le voci selezionabili nel programma e la checklist di revisione come `prevista`, senza data storica. Il riferimento A-K non popola automaticamente il registro L-Z. Verificare che schede, gruppi e collegamenti siano coerenti; non introdurre nuovi strumenti interattivi in questa fase senza accordo col docente.
4. Consegnare un report con fonti, voci create, schede, collegamenti diretti e scelte da confermare. Il docente può modificare i file e dare feedback. **Non iniziare la lezione successiva finché il docente non ha approvato esplicitamente quella corrente.** Le fonti in `raw/` restano locali.

### Collaudo del grafo su smartphone

**Prima prova:** aprire il grafo della stessa classe prima in modalità guidata, poi a programma sbloccato. Scegliere una scheda con più prerequisiti e provare a seguire una freccia dal prerequisito all’argomento che ne dipende. Annotare dove il titolo diventa difficile da leggere, la direzione è ambigua o lo scorrimento fa perdere il nodo di partenza. Scegliere il layout dopo questa prova.

**Criteri di verifica:** i titoli e le punte delle frecce sono distinguibili in tema chiaro e scuro; scorrere dentro il grafo non cambia strumento; un tocco sul nodo apre direttamente la scheda. Restano invariati i filtri per classe e modalità e il significato dei gruppi descritto nella sezione 2. Punti di partenza: `src/grafo.mjs` per la disposizione, `paginaGrafo` in `src/app.mjs` per la vista e `test/grafo.test.mjs` per le verifiche automatiche.
