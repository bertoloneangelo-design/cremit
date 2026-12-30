# Motore ambientale

Costruisce e disegna gli ambienti. Non contiene regole di gioco, personaggi o testi: i livelli lo usano, lui non conosce i livelli.

| Modulo | Compito |
| --- | --- |
| `materiali.js` | pietra, legno, ottone, cuoio, carta, marmo (shader), alterazione delle superfici |
| `architettura.js` | pezzi riutilizzabili: navata, testata, galleria, passerella, scala, corridoio, passaggi, porte, arredi |
| `luce.js` | sole con ombre, luci vicine, componente indiretta, i tre preset |
| `fisica.js` | superfici calpestabili, ostacoli, inerzia, corpi rigidi (cannon-es) |
| `particelle.js` | polvere, pagine in volo, frammenti di testo, calcolati sulla scheda grafica |
| `camera.js` | braccio elastico, collisioni, inquadrature narrative, 80 gradi orizzontali |
| `post.js` | occlusione ambientale, profondità di campo, bagliore, grana, colore |
| `comandi.js` | tastiera, mouse, tocco |
| `motore.js` | unisce i moduli, livelli grafici, adattamento automatico |

```js
const m = creaMotore(tela, leva, ({ scena, luce }) => { A.navata(scena, luce, { campate: 16 }); /* altri pezzi */ });
m.luce.imposta('presenza');        // integro, alterato, presenza: transizione graduale
m.braccio.narra([x, y, z], [x, y, z]);   // inquadratura con profondità di campo; narra(null) per tornare
m.ogni.push((tempo, dt) => {});    // logica del livello
m.avvia();
```

`navata.js` è l'esempio completo. Il livello dell'Oracolo (`gioco.js`, `scena.js`) usa ancora il primo ambiente.
