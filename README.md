# Mimmo, chat didattica

Mimmo è una web app per la scuola secondaria che mostra, passo dopo passo, come un modello linguistico elabora un messaggio: tokenizzazione, vettori, attenzione ed estrazione probabilistica di ogni token.

Indirizzo: `https://bertoloneangelo-design.github.io/cremit/mimmo/`

## Contenuto

- `mimmo/index.html`: l'applicazione, in un unico file.
- `mimmo/sw.js`: service worker che aggiunge le intestazioni COOP e COEP, che GitHub Pages non permette di impostare; servono al modello reale per calcolare su più thread. Al primo accesso la pagina si ricarica una volta.
- `mimmo/fonts/`: caratteri Inter e JetBrains Mono, ospitati qui per non contattare server esterni all'apertura della pagina (licenza SIL Open Font License 1.1, testi inclusi).
- `index.html`: reindirizza a `mimmo/`.
- `GUIDA-DOCENTI.md`: guida per i docenti che vogliono usare Mimmo in classe.

## Due motori

- **Mimmo didattico**: funziona interamente nella pagina e non scarica nulla.
- **Modello reale (Gemma 3 1B)**: si attiva dai Parametri. Al primo uso il browser scarica circa 910 MB da Hugging Face (pesi del modello) e da jsDelivr (Transformers.js e ONNX Runtime Web), poi li conserva nella cache. I messaggi restano nel browser e non vengono inviati a nessun server. Gemma è fornito secondo i Gemma Terms of Use (ai.google.dev/gemma/terms).

## Crediti

Web App realizzata da Angelo Bertolone, pedagogista e media educator, membro del CREMIT – Università Cattolica del Sacro Cuore, per le attività formative del Centro.

L’IA generativa è stata utilizzata a supporto della scrittura del codice. I contenuti sono stati progettati e validati dall’autore.

Contatti: angelo.bertolone@unicatt.it
