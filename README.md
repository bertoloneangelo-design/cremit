# Mimmo, chat didattica

Mimmo è una web app per la scuola secondaria che mostra, passo dopo passo, come un modello linguistico elabora un messaggio: tokenizzazione, vettori, attenzione ed estrazione probabilistica di ogni token.

Indirizzo: `https://bertoloneangelo-design.github.io/cremit/mimmo/`

## Contenuto

- `mimmo/index.html`: l'applicazione, in un unico file.
- `mimmo/sw.js`: service worker che aggiunge le intestazioni COOP e COEP, che GitHub Pages non permette di impostare; servono al modello reale per calcolare su più thread. Al primo accesso la pagina si ricarica una volta.
- `mimmo/fonts/`: caratteri Inter e JetBrains Mono, ospitati qui per non contattare server esterni all'apertura della pagina (licenza SIL Open Font License 1.1, testi inclusi).
- `palinsesto/`: *Palinsesto, I custodi della memoria*, vertical slice di un'avventura 3D in terza persona sull'AI literacy (atrio, livello dell'Oracolo, missione conclusiva). `gioco.js`: regole; `dati.js`: testi; `figure.js`: personaggi; `scena.js`: ambiente, luci e camera. L'IA è simulata, non serve un account e nessun dato viene inviato; i progressi restano nel browser. Usa Three.js 0.180 (licenza MIT) e il carattere EB Garamond (SIL OFL 1.1), entrambi ospitati qui.
- `palinsesto/navata.html` e `palinsesto/motore/`: motore ambientale modulare e prima milestone, una navata esplorabile con tre atmosfere e misura delle prestazioni.
- `palinsesto/prova-1/`: primo prototipo in prima persona, con la Sala dei frammenti; base per il futuro livello dello Scriba.
- `index.html`: reindirizza a `mimmo/`.
- `GUIDA-DOCENTI.md`: guida per i docenti che vogliono usare Mimmo in classe.

## Due motori

- **Mimmo didattico**: funziona interamente nella pagina e non scarica nulla.
- **Modello reale (Gemma 3 1B)**: si attiva dai Parametri. Al primo uso il browser scarica circa 910 MB da Hugging Face (pesi del modello) e da jsDelivr (Transformers.js e ONNX Runtime Web), poi li conserva nella cache. I messaggi restano nel browser e non vengono inviati a nessun server. Gemma è fornito secondo i Gemma Terms of Use (ai.google.dev/gemma/terms).

## Crediti

A cura di Angelo Bertolone, pedagogista e media educator, membro del CREMIT (Centro di Ricerca sull'Educazione ai Media, all'Innovazione e alla Tecnologia) dell'Università Cattolica del Sacro Cuore. La web app è nata per le attività formative del Centro.

L'intelligenza artificiale generativa è stata usata come supporto nella scrittura del codice. L'autore ha ideato i contenuti e definito le scelte educative, ha guidato la revisione del codice attraverso prompt successivi e ne ha verificato il funzionamento con prove d'uso.

Contatti: angelo.bertolone@unicatt.it
