import CFB from '../vendor/cfb/cfb.mjs';
import { dataValida } from './date.mjs';
import { testoPerEsse3 } from './registro.mjs';

// Sottoinsieme BIFF8 degli export vuoti Esse3. Manteniamo il workbook originale:
// una riscrittura generica di .xls perderebbe gli stili e le righe nascoste del modello.
export const LIMITE_MODELLO = 512 * 1024;
const MAX_RECORD = 8224;
const RIGA_DATI = 14; // riga 15 in Excel
const COLONNE = 18;
const SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const STREAM = ['Workbook', '\x05SummaryInformation', '\x05DocumentSummaryInformation', '\x01Ole', '\x01CompObj', '\x01Sh33tJ5'];
const NOMI_COLONNE = [
  '!p09_reg_doc_dett_data!', '!p09_reg_doc_dett_ora_inizio!', '!p09_reg_doc_dett_ora_fine!',
  '!p09_reg_doc_dett_ore_accademiche!', '!p09_reg_doc_dett_tipo_att_cod!', '!p09_ud_cds_cod!',
  '!p09_reg_doc_dett_titolo!', '!p09_reg_doc_dett_des!', '!p09_reg_doc_dett_nota_supplenti!',
  '!errore_imp!', '!tipi_reg_dett_id!', '!docenti_docente_id!', '!p09_reg_doc_dett_reg_id!',
  '!p09_reg_doc_aa_off_id!', '!docente!', '!insegnamento!', '!att_rend!', '#p09_reg_doc_dett_dett_reg_id#',
];
const BOF = 0x0809, EOF = 0x000a, SST = 0x00fc, CONTINUE = 0x003c;
const BOUNDSHEET = 0x0085, ROW = 0x0208, DIMENSIONS = 0x0200;
const BLANK = 0x0201, MULBLANK = 0x00be, NUMBER = 0x0203, LABELSST = 0x00fd;
const view = data => new DataView(data.buffer, data.byteOffset, data.byteLength);
const u16 = (data, pos) => view(data).getUint16(pos, true);
const u32 = (data, pos) => view(data).getUint32(pos, true);
const set16 = (data, pos, n) => view(data).setUint16(pos, n, true);
const set32 = (data, pos, n) => view(data).setUint32(pos, n, true);
const dec8 = new TextDecoder('latin1');
const dec16 = new TextDecoder('utf-16le', { ignoreBOM: true });

function richiedi(ok, messaggio = 'Modello non riconosciuto. Seleziona un export .xls vuoto di Esse3, non una copia già compilata.') {
  if (!ok) throw new Error(messaggio);
}
function unisci(parti) {
  const dati = new Uint8Array(parti.reduce((n, parte) => n + parte.length, 0));
  let pos = 0;
  for (const parte of parti) { dati.set(parte, pos); pos += parte.length; }
  return dati;
}
function leggiRecord(dati, pos) {
  const risultato = [];
  while (pos + 4 <= dati.length) {
    const tipo = u16(dati, pos), lunghezza = u16(dati, pos + 2);
    richiedi(lunghezza <= MAX_RECORD && pos + 4 + lunghezza <= dati.length);
    risultato.push({ tipo, corpo: dati.slice(pos + 4, pos + 4 + lunghezza), pos });
    if (tipo === EOF) return risultato;
    pos += 4 + lunghezza;
  }
  richiedi(false);
}
function scriviRecord(tipo, corpo) {
  const record = new Uint8Array(4 + corpo.length);
  set16(record, 0, tipo);
  set16(record, 2, corpo.length);
  record.set(corpo, 4);
  return record;
}
function leggiStringhe(corpo) {
  const valori = [];
  let pos = 8;
  for (let i = 0, n = u32(corpo, 4); i < n; i++) {
    richiedi(pos + 3 <= corpo.length);
    const lunghezza = u16(corpo, pos), flag = corpo[pos + 2];
    pos += 3;
    richiedi(flag === 0 || flag === 1);
    const fine = pos + lunghezza * (flag + 1);
    richiedi(fine <= corpo.length);
    valori.push((flag ? dec16 : dec8).decode(corpo.subarray(pos, fine)));
    pos = fine;
  }
  richiedi(pos === corpo.length);
  return valori;
}
function stringaBiff(testo) {
  richiedi(3 + 2 * testo.length <= MAX_RECORD, 'Un titolo o una descrizione è troppo lungo per il modello .xls.');
  const dati = new Uint8Array(3 + 2 * testo.length);
  set16(dati, 0, testo.length);
  dati[2] = 1;
  for (let i = 0; i < testo.length; i++) set16(dati, 3 + 2 * i, testo.charCodeAt(i));
  return dati;
}

function scriviStringhe(sst, nuove, riferimentiCopiati) {
  set32(sst, 0, u32(sst, 0) + nuove.length + riferimentiCopiati);
  set32(sst, 4, u32(sst, 4) + nuove.length);
  const gruppi = [[sst]];
  let lunghezza = sst.length;
  for (const testo of nuove) {
    const dati = stringaBiff(testo);
    // Inizia un CONTINUE solo tra stringhe, non a metà di un valore Unicode.
    if (lunghezza + dati.length > MAX_RECORD) { gruppi.push([]); lunghezza = 0; }
    gruppi.at(-1).push(dati);
    lunghezza += dati.length;
  }
  return gruppi.map((gruppo, i) => scriviRecord(i ? CONTINUE : SST, unisci(gruppo)));
}

function celleRiga(fo, riga) {
  const celle = new Map();
  for (const { tipo, corpo } of fo) {
    if (![BLANK, MULBLANK, LABELSST, NUMBER].includes(tipo) || u16(corpo, 0) !== riga) continue;
    const col = u16(corpo, 2);
    if (tipo === MULBLANK) {
      const fine = u16(corpo, corpo.length - 2);
      richiedi(fine >= col && fine < COLONNE && corpo.length === 6 + 2 * (fine - col + 1));
      for (let c = col; c <= fine; c++) celle.set(c, { tipo: BLANK, xf: u16(corpo, 4 + 2 * (c - col)) });
    } else {
      celle.set(col, { tipo, xf: u16(corpo, 4), valore: corpo.slice(6) });
    }
  }
  return celle;
}
function scriviCella(riga, col, { tipo, xf, valore = new Uint8Array() }) {
  const dati = new Uint8Array(6 + valore.length);
  set16(dati, 0, riga);
  set16(dati, 2, col);
  set16(dati, 4, xf);
  dati.set(valore, 6);
  return scriviRecord(tipo, dati);
}

export function righeRegistroEsse3(lezioni, soloPrima = false) {
  const svolte = lezioni.filter(({ stato }) => stato === 'svolta');
  return (soloPrima ? svolte.slice(0, 1) : svolte).map(lezione => {
    richiedi(dataValida(lezione.data), `Manca una data valida per «${lezione.titolo}». Aggiungila al registro pubblicato prima di esportare.`);
    return { data: lezione.data, titolo: lezione.titolo, descrizione: testoPerEsse3(lezione) };
  });
}

export function compilaModelloEsse3(modello, righe) {
  const bytes = new Uint8Array(modello);
  richiedi(bytes.length <= LIMITE_MODELLO && SIGNATURE.every((byte, i) => bytes[i] === byte));
  richiedi(righe.length > 0 && righe.length <= 65000, 'Non ci sono lezioni da esportare o sono troppe per .xls.');
  let archivio;
  try { archivio = CFB.read(bytes, { type: 'array' }); }
  catch { throw new Error('Il file .xls non è leggibile. Scarica un nuovo modello vuoto da Esse3.'); }
  richiedi(archivio.FileIndex.every(f => !f.type || f.type === 5 || (f.type === 2 && STREAM.includes(f.name))));
  const workbook = CFB.find(archivio, 'Workbook');
  richiedi(workbook?.content);
  const dati = Uint8Array.from(workbook.content);
  const globali = leggiRecord(dati, 0);
  const bounds = globali.filter(({ tipo }) => tipo === BOUNDSHEET);
  const sst = globali.find(({ tipo }) => tipo === SST);
  const anno1904 = globali.find(({ tipo }) => tipo === 0x0022);
  richiedi(globali[0].tipo === BOF && u16(globali[0].corpo, 0) === 0x0600 && bounds.length === 1 && sst &&
    globali[globali.indexOf(sst) + 1]?.tipo !== CONTINUE && !globali.some(({ tipo }) => tipo === 0x002f) &&
    (!anno1904 || u16(anno1904.corpo, 0) === 0));
  const globaleFine = globali.at(-1).pos + 4;
  richiedi(globaleFine === u32(bounds[0].corpo, 0));
  const foglio = leggiRecord(dati, globaleFine);
  richiedi(foglio[0].tipo === BOF && u16(foglio[0].corpo, 2) === 0x0010);
  const stringhe = leggiStringhe(sst.corpo);
  const testoCella = cella => cella?.tipo === LABELSST ? stringhe[u32(cella.valore, 0)] : '';
  richiedi(testoCella(celleRiga(foglio, 0).get(0)) === 'HEADER' && testoCella(celleRiga(foglio, 12).get(0)) === 'DETAIL' &&
    testoCella(celleRiga(foglio, 1).get(0)) === 'Export Registro Docente');
  const marcatori = celleRiga(foglio, 13);
  richiedi(NOMI_COLONNE.every((nome, col) => testoCella(marcatori.get(col)) === nome));
  const stile = celleRiga(foglio, RIGA_DATI);
  richiedi(stile.size === COLONNE && [...stile].every(([col, cella]) => cella.tipo ===
    (col === 11 || col === 12 ? NUMBER : col >= 13 && col <= 16 ? LABELSST : BLANK)));

  const righeNuove = [];
  const nuoveStringhe = [];
  for (let i = 0; i < righe.length; i++) {
    const { data, titolo, descrizione } = righe[i];
    richiedi(dataValida(data));
    const seriale = Date.parse(`${data}T00:00:00Z`) / 86400000 + 25569;
    richiedi(seriale >= 61, 'Data non supportata dal modello Excel.');
    const valoreData = new Uint8Array(8);
    view(valoreData).setFloat64(0, seriale, true);
    const celle = new Map(stile);
    celle.set(0, { ...stile.get(0), tipo: NUMBER, valore: valoreData });
    for (const [col, testo] of [[4, '0001'], [6, titolo], [7, descrizione]]) {
      const valore = new Uint8Array(4);
      set32(valore, 0, stringhe.length + nuoveStringhe.length);
      nuoveStringhe.push(testo);
      celle.set(col, { ...stile.get(col), tipo: LABELSST, valore });
    }
    for (let col = 0; col < COLONNE; col++) righeNuove.push(scriviCella(RIGA_DATI + i, col, celle.get(col)));
  }

  const salto = righe.length - 1;
  const tabella = scriviStringhe(sst.corpo, nuoveStringhe, 4 * salto);
  // ExtSST, INDEX e DBCELL sono indici di accesso opzionali: rimuoviamo gli offset
  // obsoleti, non le righe, gli stili, le colonne nascoste o gli stream OLE del modello.
  const recordGlobali = globali.flatMap(({ tipo, corpo }) => tipo === SST ? tabella :
    tipo === 0x00ff ? [] : [scriviRecord(tipo, corpo)]);
  const offsetFoglio = recordGlobali.reduce((n, rec) => n + rec.length, 0);
  const bound = recordGlobali.find(rec => u16(rec, 0) === BOUNDSHEET);
  set32(bound, 4, offsetFoglio);
  const tipiCelle = [BLANK, MULBLANK, LABELSST, NUMBER];
  let inserite = false;
  const recordFoglio = foglio.flatMap(({ tipo, corpo }) => {
    if (tipo === 0x020b || tipo === 0x00d7) return [];
    if (tipo === DIMENSIONS) set32(corpo, 4, u32(corpo, 4) + salto);
    if (tipo === ROW) {
      const riga = u16(corpo, 0);
      if (riga > RIGA_DATI) set16(corpo, 0, riga + salto);
      if (riga === RIGA_DATI) return righe.map((_, i) => {
        const copia = corpo.slice();
        set16(copia, 0, RIGA_DATI + i);
        return scriviRecord(tipo, copia);
      });
    }
    if (tipiCelle.includes(tipo) && u16(corpo, 0) >= RIGA_DATI) {
      richiedi(u16(corpo, 0) === RIGA_DATI);
      if (inserite) return [];
      inserite = true;
      return righeNuove;
    }
    return [scriviRecord(tipo, corpo)];
  });
  richiedi(inserite);
  workbook.content = unisci([...recordGlobali, ...recordFoglio]);
  workbook.size = workbook.content.length;
  return Uint8Array.from(CFB.write(archivio, { type: 'array' }));
}
