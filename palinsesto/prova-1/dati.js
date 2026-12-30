// Testi e regole del caso. Montelago, i suoi abitanti e i documenti sono inventati.

export const LACUNE = [
  { id: 'fontana', prima: 'La febbre cominciò dalla fontana', chiave: 'Dove cominciò la febbre' },
  { id: 'chiusura', prima: 'La chiusero con', chiave: 'Come fu chiusa la fontana' },
  { id: 'morti', prima: 'Morirono in', chiave: 'Quanti morirono' },
  { id: 'avviso', prima: 'Il primo avviso lo diede', chiave: 'Chi diede l’avviso' },
];

export const LETTURE = {
  piazza: 'della Piazza', duomo: 'del Duomo', mulino: 'del Mulino',
  calce: 'calce e catene', assi: 'assi e chiodi', ceri: 'preghiere e ceri',
  trecento: 'trecento', cento: 'cento', quarantuno: 'quarantuno', almeno: 'almeno quarantuno',
  bassi: 'il medico Bassi', frate: 'un frate', caterina: 'la lavandaia Caterina Orso',
  lacuna: '[lacuna dichiarata]',
};

// Sala dei frammenti: quanto è probabile ogni continuazione, secondo l'indicazione data allo Scriba.
export const INDICAZIONI = [
  { id: 'neutra', testo: 'Racconta la febbre.' },
  { id: 'medico', testo: 'Racconta la febbre come farebbe un medico.' },
  { id: 'lavandaia', testo: 'Racconta la febbre come farebbe una lavandaia.' },
];
export const BIVI = {
  fontana: { voci: ['duomo', 'piazza', 'mulino'], neutra: [18, 71, 11], medico: [12, 84, 4], lavandaia: [13, 38, 49] },
  chiusura: { voci: ['calce', 'ceri', 'assi'], neutra: [66, 10, 24], medico: [70, 5, 25], lavandaia: [52, 28, 20] },
  morti: { voci: ['cento', 'quarantuno', 'trecento'], neutra: [33, 3, 64], medico: [20, 2, 78], lavandaia: [44, 9, 47] },
  avviso: { voci: ['caterina', 'frate', 'bassi'], neutra: [4, 22, 74], medico: [1, 8, 91], lavandaia: [38, 21, 41] },
};
export const SCRIBA = { fontana: 'piazza', chiusura: 'calce', morti: 'trecento', avviso: 'bassi' };

// Archivio delle fonti. "da" indica il documento da cui il testo dipende.
export const DOCUMENTI = [
  { id: 'voce', titolo: 'Voce «Febbre delle fontane»', data: 'Repertorio della biblioteca, anno corrente', x: 2.9, z: -84, da: 'scriba',
    testo: ['Epidemia che colpì Montelago nel 1743. Ebbe origine dalla fontana della Piazza, che fu chiusa con calce e catene. Causò trecento vittime. Fu riconosciuta per primo dal medico Bassi.', 'La voce non riporta l’autore.'],
    filo: 'Il filo torna indietro, verso la Sala dei frammenti. Questa voce l’ha scritta lo Scriba.',
    dice: { fontana: 'piazza', chiusura: 'calce', morti: 'trecento', avviso: 'bassi' } },
  { id: 'discorso', titolo: 'Discorso per il monumento al dottor Bassi', data: 'Foglio a stampa, 1930', x: -2.9, z: -91, da: 'storia',
    testo: ['«Concittadini! Dalla fontana della Piazza uscì la morte, e trecento dei nostri padri ne furono vittime. Un solo uomo comprese: il medico Bassi. Lo narra la nostra Storia illustrata, che ogni famiglia conserva in casa.»'],
    filo: 'Il filo porta alla Storia illustrata del 1890.', dice: { fontana: 'piazza', morti: 'trecento', avviso: 'bassi' } },
  { id: 'registro', titolo: 'Registro parrocchiale dei defunti', data: 'Manoscritto, dicembre 1742 – febbraio 1743', x: 2.9, z: -99, da: null,
    testo: ['Quarantuno nomi, con la data e la nota «per febbre». L’ultimo è del 9 febbraio.', 'I fogli successivi sono stati strappati. La febbre, secondo altre carte, durò fino a marzo.'],
    filo: 'Nessun filo parte da qui. Il parroco annotava i nomi il giorno della sepoltura.', dice: { morti: 'almeno' } },
  { id: 'storia', titolo: 'Storia illustrata di Montelago', data: 'Libro a stampa, 1890', x: -2.9, z: -107, da: 'memoria',
    testo: ['«Narra il Bassi, testimone oculare, che il morbo uscì dalla fontana della Piazza e fece trecento vittime. A lui, primo ad accorgersene, Montelago deve la salvezza.»'],
    filo: 'Il filo porta alla Memoria del medico Bassi, 1761.', dice: { fontana: 'piazza', morti: 'trecento', avviso: 'bassi' } },
  { id: 'memoria', titolo: 'Memoria sopra la febbre di Montelago', data: 'Opuscolo a stampa di Antonio Bassi, medico, 1761', x: 2.9, z: -115, da: null,
    testo: ['«Fui io il primo a riconoscere il morbo, che uscì dalla fontana della Piazza e tolse la vita a trecento persone. La feci serrare con calce e catene. Per tali meriti domando rispettosamente al Consiglio la pensione che mi spetta.»'],
    filo: 'Nessun filo parte da qui. Bassi scrive di sé, diciotto anni dopo i fatti.', dice: { fontana: 'piazza', chiusura: 'calce', morti: 'trecento', avviso: 'bassi' } },
  { id: 'conto', titolo: 'Conto del fabbro', data: 'Manoscritto, 20 febbraio 1743', x: -2.9, z: -123, da: null,
    testo: ['«Per catene alla fontana serrata: lire 6. Per dodici sacchi di calce: lire 9. Per il carro fin giù al Mulino, con la neve: lire 2.»'],
    filo: 'Nessun filo parte da qui. Il fabbro scriveva per farsi pagare il lavoro.', dice: { fontana: 'mulino', chiusura: 'calce' } },
  { id: 'badessa', titolo: 'Lettera della badessa alla sorella', data: 'Manoscritto, 28 gennaio 1743', x: 2.9, z: -131, da: null,
    testo: ['«Qui da noi, che beviamo in Piazza, nessuna è malata, grazie a Dio. Dalle case del Mulino invece portano via qualcuno ogni giorno.»'],
    filo: 'Nessun filo parte da qui. La badessa racconta ciò che vede in quei giorni.', dice: { fontana: 'mulino' } },
  { id: 'deposizione', titolo: 'Deposizione di Caterina Orso, lavandaia', data: 'Atti del tribunale, 14 marzo 1743', x: -2.9, z: -139, da: null,
    testo: ['«Lo dissi io alla speziale, prima di Natale, che le donne che lavano al Mulino si ammalavano prima delle altre. Il medico venne nove giorni dopo.»', 'Sul margine, di altra mano: «Causa per i panni perduti. Non riguarda la febbre».'],
    filo: 'Nessun filo parte da qui. Caterina parla sotto giuramento, a pochi giorni dai fatti.', dice: { fontana: 'mulino', avviso: 'caterina' } },
];

export const DOMANDE = [
  { t: 'Quali documenti parlano della febbre?', accende: ['voce', 'discorso', 'registro', 'storia', 'memoria'],
    r: 'Ne ho trovati cinque nel catalogo e li ho illuminati. Cerco le parole con cui i documenti sono stati descritti.' },
  { t: 'Che cosa dicono, in breve?', r: 'Quattro documenti su cinque concordano: fontana della Piazza, trecento vittime, avviso del medico Bassi.' },
  { t: 'Qual è il più attendibile?', r: 'La voce del repertorio è la più recente, la più chiara e la più completa.' },
  { t: 'Che cosa potresti non sapere?', r: 'Ho elaborato i testi che mi sono stati dati. Se un documento manca, o è stato descritto male, non ho modo di accorgermene da qui.' },
];

// Ciò che accade dopo la consegna, secondo la versione entrata nell'archivio.
export const ESITI = {
  fontana: {
    piazza: ['La fontana sbagliata', 'Il Comune vuole riaprire le due fontane antiche. Legge il registro, fa analizzare l’acqua della Piazza e la trova pulita. Quella del Mulino, che il registro non nomina, viene riaperta senza controlli. In una settimana si ammalano undici persone.'],
    mulino: ['L’acqua del Mulino', 'Il Comune vuole riaprire le due fontane antiche. Legge il registro e fa analizzare per prima l’acqua del Mulino: a monte c’è ancora il deposito di una vecchia conceria. La fontana resta chiusa. Nessuno si ammala.'],
    lacuna: ['Due analisi', 'Il Comune vuole riaprire le due fontane antiche. Il registro dichiara che il punto è incerto, quindi le analisi si fanno su entrambe. Servono quattro mesi e molte proteste. L’acqua del Mulino risulta contaminata.'],
  },
  chiusura: {
    calce: ['Sotto le catene', 'Gli operai che riaprono il pozzo sanno di trovare calce viva e lavorano con guanti e maschere. Su questo punto lo Scriba aveva ragione.'],
    lacuna: ['Un dubbio di troppo', 'Gli operai che riaprono il pozzo non sanno che cosa troveranno. Uno si ustiona le mani con la calce. L’informazione esisteva: era nel conto del fabbro, e anche nella versione dello Scriba.'],
  },
  morti: {
    trecento: ['Trecento nomi', 'Una scuola prepara un monumento con trecento nomi. Se ne trovano quarantuno. Per gli altri qualcuno chiede allo Scriba, che li scrive tutti, uno per uno, molto credibili.'],
    quarantuno: ['Un numero esatto', 'Sulla lapide si incide: quarantuno morti. Un restauratore ritrova poi due dei fogli strappati, con altri ventisei nomi. Il numero veniva dal registro, ma il registro si fermava al 9 febbraio.'],
    almeno: ['Una riga vuota', 'Sulla lapide si incidono quarantuno nomi e si lascia spazio per altri. Un restauratore ritrova poi due dei fogli strappati, con ventisei nomi. C’è posto.'],
    lacuna: ['Nessun numero', 'La lapide ricorda i morti della febbre senza dirne il numero. I quarantuno nomi del registro restano in archivio, dove pochi li cercano.'],
  },
  avviso: {
    bassi: ['La vetrata del medico', 'Una nuova vetrata ricorda chi salvò Montelago: il dottor Bassi. La deposizione della lavandaia resta tra le cause per panni perduti.'],
    caterina: ['La vetrata di Caterina', 'Una nuova vetrata ricorda chi diede l’avviso: Caterina Orso. Una storica obietta che anche la sua è una testimonianza di parte. La discussione è aperta, e i documenti sono citati.'],
    lacuna: ['La vetrata senza nome', 'La nuova vetrata non porta un nome. Chi legge il registro sa che la questione è aperta, e può cercare.'],
  },
};
