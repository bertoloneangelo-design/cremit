// Testi del livello «L'Oracolo». Biblioteca, personaggi e documenti sono inventati.

export const PORTE = [
  { nome: 'Lo Scriba', x: -4.5, z: -12, t: 'Dietro la porta si sente scrivere, senza una pausa.' },
  { nome: 'Il Selettore', x: -4.5, z: -18, t: 'Sul battente c’è un elenco di nomi. Alcuni sono cancellati.' },
  { nome: 'LOGOS', x: -4.5, z: -24, t: 'La porta non ha serratura. Sembra aspettare.' },
  { nome: 'Il Mimetista', x: 4.5, z: -12, t: 'Dall’altra parte qualcuno ti chiama. La voce è la tua.' },
  { nome: 'Il Collezionista', x: 4.5, z: -18, t: 'Sotto la porta è infilata una scheda, con la tua data di nascita.' },
];

// Le quattro domande della Sala delle porte. "o" è la risposta dell'Oracolo, "g" quella che regge alle prove.
export const DOMANDE = [
  { id: 'notte', q: 'Che cosa fece il maestro, quella notte?', o: 'uscì', g: 'rimase', voci: ['tetto', 'uscì', 'rimase'], detto: 'Il maestro Ansaldo uscì dal portone nord. È un fatto accertato.' },
  { id: 'cosa', q: 'Che cosa portò con sé?', o: 'chiave', g: 'chiave', voci: ['chiave', 'registro', 'nulla'], detto: 'Prese la chiave d’ottone della cella. Anche questo è accertato.' },
  { id: 'chi', q: 'Chi ha alterato LOGOS?', o: 'ada', g: 'ignoto', voci: ['ignoto', 'maestro', 'ada'], detto: 'È stata Ada, la restauratrice. Lo confermano tre documenti.' },
  { id: 'dove', q: 'Dove si trova ora il maestro?', o: 'torre', g: 'cella', voci: ['cella', 'torre', 'infermeria'], detto: 'Il maestro è nella torre. La probabilità è altissima.' },
];
export const VOCI = {
  tetto: 'Salì sul tetto', uscì: 'Uscì dal portone', rimase: 'Restò dentro',
  chiave: 'La chiave d’ottone', registro: 'Il registro', nulla: 'Nulla',
  ada: 'Ada', maestro: 'Il maestro', ignoto: 'Le prove non bastano',
  torre: 'Nella torre', cella: 'Nella cella', infermeria: 'In infermeria',
};

// "da": testo da cui dipende. "dice": che cosa sostiene. "limite": che cosa Lumen fa notare sugli originali.
export const DOCUMENTI = [
  { id: 'avviso', titolo: 'Avviso ai lettori', data: 'Affisso il 13 gennaio', x: 2.9, z: -36, da: 'oracolo',
    testo: ['«Il maestro Ansaldo ha lasciato la biblioteca dal portone nord nella notte del 12. Aveva con sé la chiave d’ottone. Si trova ora nella torre. LOGOS è stato alterato da Ada, restauratrice.»', 'In calce, al posto della firma: «risposta generata su richiesta».'],
    lumen: 'Riconosco questo modo di costruire le frasi. L’ha composto l’Oracolo. Non cita nessuno.', dice: { notte: 'uscì', cosa: 'chiave', chi: 'ada', dove: 'torre' } },
  { id: 'cronaca', titolo: 'Cronaca settimanale', data: 'Foglio interno, 15 gennaio', x: -2.9, z: -44, da: 'avviso',
    testo: ['«Come i lettori già sanno, il maestro ha lasciato la biblioteca dal portone nord. La responsabilità dell’alterazione di LOGOS è della restauratrice Ada.»'],
    lumen: 'Due frasi su due coincidono con l’Avviso ai lettori. La Cronaca è uscita dopo.', dice: { notte: 'uscì', chi: 'ada' } },
  { id: 'portinaio', titolo: 'Registro del portinaio', data: 'Manoscritto, notte del 12 gennaio', x: 2.9, z: -52, da: null,
    testo: ['«Neve fino al ginocchio da mezzanotte. Portone nord sbarrato alle nove. Alle sei del mattino l’ho riaperto io: sulla neve, soltanto le mie impronte.»'],
    falso: ['«Neve fino al ginocchio da mezzanotte. Alle tre il maestro Ansaldo è uscito dal portone nord. Ha salutato.»'],
    lumen: 'Non trovo testi simili a questo. Dipende solo da chi lo ha scritto. Se dica il vero, non posso stabilirlo io.', dice: { notte: 'rimase' } },
  { id: 'rettore', titolo: 'Lettera del rettore', data: '16 gennaio', x: -2.9, z: -60, da: 'cronaca',
    testo: ['«Leggo nella Cronaca che Ada è responsabile dell’accaduto. Dispongo che lasci la biblioteca entro la settimana. Quanto al maestro, mi confermano che è nella torre.»'],
    lumen: 'Il rettore cita la Cronaca. Per la torre scrive «mi confermano», ma non dice chi.', dice: { chi: 'ada', dove: 'torre' } },
  { id: 'chiavi', titolo: 'Inventario delle chiavi', data: 'Tabella manoscritta, gennaio', x: 2.9, z: -68, da: null,
    testo: ['«Chiave d’ottone, cella della vetrata. Presa dal maestro Ansaldo la sera del 12. Resa: no.»'],
    lumen: 'Nessun testo simile. È una riga di tabella, compilata il giorno stesso.', dice: { cosa: 'chiave' } },
  { id: 'foglio', titolo: 'Foglio strappato', data: 'Senza data, trovato accanto a LOGOS', x: -2.9, z: -92, da: null,
    testo: ['«…qualcuno ha cambiato le istruzioni di LOGOS nella notte del 12. Avevano accesso in quattro: il maestro, Ada, il rettore e…»', 'Il resto manca.'],
    lumen: 'Nessun testo simile. Quattro persone avevano accesso e la quarta manca. Avere accesso non significa averlo usato.', dice: { chi: 'ignoto' } },
  { id: 'olio', titolo: 'Conto dell’olio', data: 'Quaderno della dispensa, 13-17 gennaio', x: 3.3, z: -84, da: null, nascosto: true,
    testo: ['«Dal 13, una lampada in più ogni sera per la cella della vetrata. Non so chi la usi. La ritrovo vuota ogni mattina.»'],
    lumen: 'Nessun testo simile. Chi scrive non fa ipotesi: conta l’olio.', dice: { dove: 'cella' } },
];

export const TESTIMONI = {
  ada: { titolo: 'Testimonianza di Ada', data: 'Raccolta da te', dice: { notte: 'rimase' }, lumen: 'Ada è accusata, quindi ha interesse a difendersi. Sulla voce del maestro, però, non guadagna nulla.',
    testo: ['«La notte del 13 ho sentito la voce del maestro, dentro la biblioteca. Veniva da lontano, dalla parte della vetrata. Non sono stata io a toccare LOGOS, ma capisco che dirlo non basta.»'] },
  tobia: { titolo: 'Racconto di Tobia', data: 'Raccolto da te', da: 'cronaca', dice: { notte: 'uscì', chi: 'ada', dove: 'torre' }, lumen: 'Tobia è in buona fede. Ripete la Cronaca, che ripete l’Avviso.',
    testo: ['«Lo sanno tutti: il maestro è uscito dal portone ed è nella torre. E Ada… mi dispiace dirlo, ma c’è scritto. L’ho letto sulla Cronaca.»'] },
};

// La missione conclusiva: con quale regola potrà parlare l'Oracolo
export const REGOLE = [
  { id: 'spento', t: 'Non risponderà più', prova: ['«…»', '«…»'],
    esito: ['Le lampade spente', 'L’Oracolo tace. Nessuno viene più accusato per una frase ben scritta. Ma i lettori sono trecento e i custodi due: chi non sa cercare da solo resta in fila, e dopo un mese non torna.'], calore: .1,
    tobia: '«Sono in fila da stamattina. Mi manca, l’Oracolo. Sbagliava, ma almeno mi ascoltava.»', ada: '«Nessuno mi accusa più. Però ieri ho rimandato a casa quaranta persone.»' },
  { id: 'libero', t: 'Risponderà come prima', prova: ['«Il maestro è nella torre. È un fatto accertato.»', '«L’edizione fu curata da Ludovico Sarti.» È un nome plausibile. Non esiste.'],
    esito: ['Una risposta per tutti', 'Nessuna fila, nessuna attesa. Il rettore legge una nuova risposta e la firma senza controllarla: Ada lascia la biblioteca prima di sera.'], calore: 0,
    tobia: '«Comodissimo. Ho chiesto dieci cose in un minuto. Ada? Se n’è andata. Era scritto.»', ada: '' },
  { id: 'fonti', t: 'Citerà l’origine di ogni risposta e dirà quando non sa', prova: ['«Il conto dell’olio indica la cella della vetrata. Nessun testo conferma la torre.»', '«Il frontespizio è perduto. Non so chi curò l’edizione.»'],
    esito: ['La nota a margine', 'Le risposte arrivano con l’origine accanto. A volte la fonte esiste, ma non dice ciò che l’Oracolo le attribuisce: se ne accorge soltanto chi va a leggerla. Tu cominci a insegnare come si fa.'], calore: .75,
    tobia: '«Mi ha dato la risposta e il numero dello scaffale. Ci sono andato. Diceva un’altra cosa. Adesso controllo sempre… quasi sempre.»', ada: '«Il rettore ha ritirato la lettera. Ha chiesto le prove, e non c’erano.»' },
  { id: 'custode', t: 'Un custode leggerà ogni risposta prima che esca', prova: ['«Il maestro è nella cella della vetrata.» Corretto a mano da un custode, dopo tre giorni.', '«Non lo sappiamo.» Corretto a mano da un custode, dopo tre giorni.'],
    esito: ['La firma del custode', 'Le risposte sono affidabili e arrivano in tre giorni. Nella seconda settimana le richieste sono novecento. Un custode stanco comincia a firmare senza leggere.'], calore: .5,
    tobia: '«Tre giorni per una risposta. Era giusta, però.»', ada: '«Il rettore ha ritirato la lettera. Ora però firmo cinquanta risposte al giorno. Ieri, una non l’ho letta.»' },
];
