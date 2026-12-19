# Mimmo: guida per i docenti

Mimmo è una chat didattica che mostra che cosa accade dentro un modello linguistico mentre risponde. Dentro ogni risposta compaiono, una dopo l'altra, quattro fasi: tokenizzazione, vettori, attenzione ed estrazione probabilistica dei token.

**Link per gli studenti:** https://bertoloneangelo-design.github.io/cremit/mimmo/

Destinatari: scuola secondaria di primo e secondo grado, indicativamente dai 14 ai 20 anni. Non serve alcuna registrazione e non si installa nulla.

## Due motori

Si scelgono da **Parametri**, in basso a sinistra nella casella di testo.

- **Mimmo didattico** (predefinito). Un motore trasparente scritto a mano: ogni numero è leggibile, compresa l'attenzione. Conosce pochi argomenti e funziona su qualsiasi dispositivo, anche senza rete.
- **Modello reale: Gemma 3 1B.** Un vero modello linguistico di circa un miliardo di parametri, eseguito nel browser. Tokenizzatore, vettori e probabilità sono quelli reali. Scrive in un italiano scorrevole ma sbaglia anche su fatti semplici, in modo convincente. Al primo uso scarica circa 910 MB, che il browser conserva per le volte successive.

In entrambi i casi i messaggi restano nel browser e non vengono inviati a nessun server.

## Prima della lezione

1. **Prova il modello reale da un computer della scuola, collegato alla rete dell'istituto.** Alcuni filtri bloccano `huggingface.co` o `cdn.jsdelivr.net`: in quel caso chiedi al tecnico di sbloccarli.
2. **Verifica la memoria dei dispositivi.** Il modello reale richiede un computer recente. Su dispositivi con poca memoria può non avviarsi: compare il messaggio «Non riesco a caricare il modello reale» e Mimmo torna al motore didattico, che funziona comunque.
3. **Evita che tutta la classe scarichi il modello nello stesso momento.** Circa 910 MB per dispositivo possono saturare la rete. Due soluzioni: scaricarlo in anticipo sui computer del laboratorio, aprendo la pagina e attivando il modello reale, oppure usarlo solo dalla postazione del docente, proiettato.
4. **Chiedi agli studenti di attivare il modello reale solo sotto Wi-Fi**, mai con i dati del telefono.
5. **Misura i tempi.** Il modello reale scrive un token alla volta: sui computer meno potenti una risposta può richiedere uno o due minuti. Con il pulsante **Ferma** si interrompe in qualsiasi momento.

Al primo accesso la pagina si ricarica una volta da sola: serve ad attivare il calcolo su più processori ed è normale.

## Una possibile struttura

| | |
|---|---|
| **Intenzione formativa** | Comprendere che un modello linguistico genera testo scegliendo token in base alla probabilità, e che un testo probabile e scorrevole non è per forza vero. |
| **Scelta metodologica** | Esplorazione guidata: lo studente formula ipotesi, interroga Mimmo, osserva le fasi e confronta le versioni di una stessa risposta. |
| **Attività** | Le otto attività del pulsante **Attività**, svolte in autonomia o a coppie; poi una discussione in plenaria. |
| **Evidenze di apprendimento** | Le risposte scritte alle attività, per esempio la spiegazione del perché la stessa domanda produce risposte diverse, e gli esempi di errori convincenti trovati con il modello reale. |

Le attività che funzionano meglio con il modello reale sono la 5 (parole rare in pezzi) e la 7 (modello vero, errori veri). L'attività 8 («Perché lo chiamiamo per nome?») si presta alla discussione finale sulla fiducia che attribuiamo all'IA.

## Comandi utili

- **Rigenera**: la stessa domanda, una nuova risposta. Le frecce ‹ › permettono di confrontare le versioni.
- **Parole sottolineate (bivi)**: toccandole si vedono le alternative con le loro probabilità; con **Riparti** la risposta prosegue da un'altra scelta.
- **Temperatura e top-k**: regolano quanto la scelta dei token è prevedibile o varia.
- **Passo passo**: avanza una fase alla volta con «Continua», utile alla LIM.
- **Ferma**: interrompe una risposta troppo lunga.

## Problemi frequenti

| Problema | Soluzione |
|---|---|
| Il modello reale non si carica | Controlla la rete della scuola (punto 1) o usa un computer più recente; il motore didattico funziona comunque. |
| Il modello reale scrive molto lentamente | Usa un browser aggiornato (Chrome, Edge, Firefox o Safari) e ricarica la pagina una volta. In **Parametri** scegli la velocità «rapidissima»: le fasi scorrono più in fretta e la risposta arriva prima. |
| Il download è molto lento | Probabile rete satura: scarica in anticipo o usa la sola postazione del docente. |
| Dopo un aggiornamento si vede la versione vecchia | Ricarica con Ctrl + Maiusc + R (Windows) o Cmd + Maiusc + R (Mac). |
| Le spunte delle attività sono sparite | Le spunte restano salvate nel browser del singolo dispositivo e si perdono cancellando i dati di navigazione. |

## Crediti e contatti

A cura di Angelo Bertolone, pedagogista e media educator, membro del CREMIT (Centro di Ricerca sull'Educazione ai Media, all'Innovazione e alla Tecnologia) dell'Università Cattolica del Sacro Cuore. La web app è nata per le attività formative del Centro.

L'intelligenza artificiale generativa è stata usata come supporto nella scrittura del codice. L'autore ha ideato i contenuti e definito le scelte educative, ha guidato la revisione del codice attraverso prompt successivi e ne ha verificato il funzionamento con prove d'uso.

Contatti: angelo.bertolone@unicatt.it
