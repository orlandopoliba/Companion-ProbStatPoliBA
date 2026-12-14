# Pubblicazione autenticata — area docente

L’app studenti resta su GitHub Pages. L’area autenticata usa un **indirizzo separato** su Cloudflare Workers (`/docente/`), così pagina docente, sessione e API sono sulla stessa origine. Il vecchio indirizzo `/docente/` su GitHub Pages rimanda al Worker. L’interfaccia è divisa in **Accedi**, **Chiudi lezione** e **Gestisci**. Le ultime due schede condividono una bozza per la classe attiva (A-K o L-Z) e mostrano lo stesso riepilogo prima del commit. Il Markdown resta copiabile da **Confronta o copia il Markdown**.

## Prima prova locale, senza credenziali

Dalla radice del progetto:

```sh
node --test test/servizio-docente.test.mjs
node servizio-docente/prepara-assets.mjs
```

Il test simula GitHub e le sessioni: non contatta il repository e non può fare commit reali. `.docente-build/` contiene solo gli asset della pagina; per provare un accesso reale serve il Worker configurato. La prova non cambia la pagina studenti né il suo deploy.

## Deploy da telefono con GitHub Actions

Wrangler non gira su Termux Android. Il workflow [Deploy area docente](../.github/workflows/deploy-docente.yml) lo esegue su Linux, solo quando premi **Run workflow** su `main` nel repository ufficiale. Non parte a ogni push e non scrive sulla checklist.

1. Su GitHub, in **Settings → Environments**, crea `docente-production`. Limita il deploy al branch `main` nell’ambiente. Aggiungi le variabili dell’ambiente (non sono segreti):
   - `DOCENTE_ORIGINE`: `https://companion-probstat-docente.gianluca-orlando.workers.dev` (senza slash finale).
   - `DOCENTE_D1_ID`: l’UUID del database D1.
   - `CLOUDFLARE_ACCOUNT_ID`: l’ID dell’account Cloudflare, non quello del database.
2. Su Cloudflare crea un **API token** limitato a questo account, con **Workers Scripts: Edit** per il deploy e **D1: Edit** per la migrazione. Salvalo direttamente nei **segreti** dell’ambiente GitHub con nome `CLOUDFLARE_API_TOKEN`. Non incollarlo in chat e non metterlo nei file. Il token è per il deploy, non per l’accesso dei docenti alla pagina.
3. Nelle impostazioni del **Worker** su Cloudflare, in **Variables and Secrets**, inserisci `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` come **Secret**, prendendoli dalle impostazioni della GitHub App. Sono credenziali diverse dal token Cloudflare. Il workflow mantiene i valori impostati nella dashboard.
4. Quando il workflow è presente su `main`, vai in **Actions → Deploy area docente → Run workflow**. Prima esegue i test, poi la migrazione D1 e infine il deploy del Worker. Il deploy studenti su GitHub Pages è indipendente.
5. Apri `/docente/` sull’indirizzo `workers.dev`. Prima prova solo accesso e lettura; un account non autorizzato deve essere respinto. Fai un commit di prova solo dopo queste verifiche.

## Configurazione da computer con Wrangler

1. Accedi al tuo account Cloudflare con `npx wrangler@4 login`. Copia `wrangler.docente.example.toml` in `wrangler.docente.toml` (il file di lavoro è ignorato da Git).
2. Crea il database con `npx wrangler@4 d1 create companion-probstat-docente`. Inserisci l’UUID in `database_id` e l’origine HTTPS del Worker, **senza slash finale**, in `ORIGINE_DOCENTE`. L’ID GitHub configurato è quello pubblico di `orlandopoliba`. Applica la migrazione: `npx wrangler@4 d1 migrations apply companion-probstat-docente --remote --config wrangler.docente.toml`.
3. Nelle impostazioni di GitHub, crea una **GitHub App** con callback `${ORIGINE_DOCENTE}/auth/github/callback` (sostituisci il segnaposto con l’origine effettiva). Disattiva i webhook, lascia attiva la scadenza dei token utente e assegna il permesso di repository **Contents: Read and write**. Installa la GitHub App **solo** su `orlandopoliba/Companion-ProbStatPoliBA`. Non servono chiavi private dell’App né token personali.
4. Pubblica il Worker con `npx wrangler@4 deploy --config wrangler.docente.toml`. Imposta i valori usando `npx wrangler@4 secret put GITHUB_CLIENT_ID --config wrangler.docente.toml` e `npx wrangler@4 secret put GITHUB_CLIENT_SECRET --config wrangler.docente.toml`. Usa i prompt di Wrangler: non mettere il secret nel repository, nell’HTML o in chat.
5. Apri `${ORIGINE_DOCENTE}/docente/`. Verifica prima di poter accedere con il tuo account: questo non scrive nulla. Per testare il commit, fai una modifica reversibile, confronta il Markdown della bozza con la versione di partenza e premi **Pubblica su GitHub**. Il commit modifica `main` e avvia il normale deploy di Pages. Verifica il link al commit e, dopo il deploy, la home studenti.

Per una prova end-to-end che non tocchi il sito ufficiale, usa una GitHub App installata solo su un repository di prova con gli stessi file in `main` e imposta `GITHUB_REPOSITORY` di conseguenza.

## Modelli Esse3

Il docente seleziona il modello `.xls` vuoto della classe direttamente nella scheda **Esse3**. Non serve configurare modelli sul server. La procedura seguente riguarda solo la vecchia API, non più usata dall’interfaccia.

### Aggiornare i modelli della vecchia API

I modelli vuoti `.xls` si salvano nei secret dell’ambiente `docente-production`, **mai** nel repository. Dalla radice del progetto, con i file originali in `raw/`:

```sh
base64 < raw/ExportRegistroDocente-A-K.xls | tr -d '\r\n' | gh secret set ESSE3_MODELLO_A_K --env docente-production
base64 < raw/ExportRegistroDocente-L-Z.xls | tr -d '\r\n' | gh secret set ESSE3_MODELLO_L_Z --env docente-production
```

Avvia il workflow **Deploy area docente**: valida i due modelli e li aggiorna insieme nel database D1. Se non sono impostati entrambi e almeno uno è presente, il deploy si ferma; se entrambi mancano il deploy conserva i modelli già presenti in D1. L’API restituisce il modello della classe richiesta solo a una sessione docente valida.

## Cosa viene protetto

- L’accesso usa il flusso di autorizzazione della GitHub App con `state` e PKCE; il Worker controlla l’ID numerico dell’account. Una sessione dura al massimo un’ora e si può chiudere con **Esci**.
- Il cookie di sessione contiene solo un identificatore casuale (`Secure`, `HttpOnly`, `SameSite=Lax`). Il token GitHub viene conservato soltanto in D1 lato servizio. Il Worker verifica la sessione e l’origine delle richieste di modifica.
- L’API valida il Markdown contro il programma attuale e scrive su `main` unicamente il registro della classe richiesta. L’API accetta solo `a-k` e `l-z` come classe; repository, percorso e branch non sono parametri della richiesta. Se il file è cambiato dal caricamento della bozza, GitHub e il servizio rifiutano l’aggiornamento: copia la bozza, ricarica e verifica le differenze prima di riprovare.
- **Pianifica per entrambe** invia solo le destinazioni, le versioni iniziali e le modifiche puntuali. Il Worker ricalcola il piano e pubblica in un unico commit i registri che cambiano, con un avanzamento non forzato di `main`. In caso di conflitto non pubblica una classe senza l’altra.
- Il permesso **Contents** della GitHub App vale per il repository installato; il limite ai due file dei registri è imposto dal Worker. Il calendario degli esami resta modificabile soltanto dall’editor di GitHub.
