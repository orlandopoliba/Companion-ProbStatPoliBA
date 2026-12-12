import assert from 'node:assert/strict';
import test from 'node:test';
import CFB from '../vendor/cfb/cfb.mjs';
import { compilaModelloEsse3, righeRegistroEsse3 } from '../src/esse3-xls.mjs';

// Modello sintetico, senza dati o identificativi reali.
const marcatori = '!p09_reg_doc_dett_data! !p09_reg_doc_dett_ora_inizio! !p09_reg_doc_dett_ora_fine! !p09_reg_doc_dett_ore_accademiche! !p09_reg_doc_dett_tipo_att_cod! !p09_ud_cds_cod! !p09_reg_doc_dett_titolo! !p09_reg_doc_dett_des! !p09_reg_doc_dett_nota_supplenti! !errore_imp! !tipi_reg_dett_id! !docenti_docente_id! !p09_reg_doc_dett_reg_id! !p09_reg_doc_aa_off_id! !docente! !insegnamento! !att_rend! #p09_reg_doc_dett_dett_reg_id#'.split(' ');
const str = ['HEADER', 'Export Registro Docente', 'DETAIL', ...marcatori, '2026/2027', 'Docente di prova', 'Corso di prova', 'Attività di prova'];
const buf16 = (...numeri) => {
  const b = Buffer.alloc(numeri.length * 2);
  numeri.forEach((n, i) => b.writeUInt16LE(n, 2 * i));
  return b;
};
const buf32 = (...numeri) => {
  const b = Buffer.alloc(numeri.length * 4);
  numeri.forEach((n, i) => b.writeUInt32LE(n, 4 * i));
  return b;
};
const numero = n => { const b = Buffer.alloc(8); b.writeDoubleLE(n); return b; };
const record = (id, ...blocchi) => {
  const corpo = Buffer.concat(blocchi);
  return Buffer.concat([buf16(id, corpo.length), corpo]);
};
const riga = (r, nascosta) => record(0x0208, buf16(r, 0, 18, 255, 0, 0, nascosta ? 0x20 : 0, 0));
const stringa = (r, c, s) => record(0x00fd, buf16(r, c, 5), buf32(s));
const eof = record(0x000a);
function modello() {
  const bof = record(0x0809, buf16(0x0600, 0x0005));
  const sst = record(0x00fc, buf32(str.length, str.length), ...str.map(s => Buffer.concat([buf16(s.length), Buffer.from([0]), Buffer.from(s, 'latin1')])));
  const sheet = off => record(0x0085, buf32(off), Buffer.from([0, 0, 1, 0, 70]));
  const globali = [bof, sheet(bof.length + sheet(0).length + sst.length + eof.length), sst, eof];
  const celle = Array.from({ length: 18 }, (_, c) => {
    if (c === 11 || c === 12) return record(0x0203, buf16(14, c, 5), numero(c === 12 ? 54321 : 12345));
    if (c >= 13 && c <= 16) return stringa(14, c, str.length - 4 + c - 13);
    return record(0x0201, buf16(14, c, c + 20));
  });
  const foglio = [record(0x0809, buf16(0x0600, 0x0010)), record(0x020b, buf32(0)),
    record(0x0200, buf32(0, 15), buf16(0, 18, 0)), riga(13, true), riga(14, false),
    stringa(0, 0, 0), stringa(1, 0, 1), stringa(12, 0, 2), ...marcatori.map((_, c) => stringa(13, c, c + 3)),
    ...celle, record(0x00d7, buf32(0)), eof];
  const cont = CFB.utils.cfb_new();
  CFB.utils.cfb_add(cont, 'Workbook', Buffer.concat([...globali, ...foglio]));
  CFB.utils.cfb_add(cont, '\x05SummaryInformation', Buffer.from([10, 20, 30]));
  return new Uint8Array(CFB.write(cont, { type: 'array' }));
}
function records(dati, pos) {
  const result = [];
  for (;;) {
    const tipo = dati.readUInt16LE(pos), len = dati.readUInt16LE(pos + 2);
    result.push([tipo, dati.subarray(pos + 4, pos + 4 + len)]);
    if (tipo === 0x000a) return result;
    pos += len + 4;
  }
}
const lezioni = [
  { titolo: 'Lezione 1', stato: 'svolta', data: '2026-12-10', argomenti: [{ titolo: 'Probabilità' }, { titolo: 'Dadi' }], richiami: [{ titolo: 'Non esportare' }] },
  { titolo: 'Lezione 2', stato: 'prevista', argomenti: [] },
  { titolo: 'Lezione 3', stato: 'svolta', data: '2026-12-12', argomenti: [{ titolo: 'Condizionamento' }] },
];

test('l’export usa solo le svolte e include i titoli degli argomenti ma non i richiami', () => {
  const righe = righeRegistroEsse3(lezioni);
  assert.deepEqual(righe.map(r => [r.data, r.titolo, r.descrizione]), [
    ['2026-12-10', 'Lezione 1', 'Probabilità\nDadi'], ['2026-12-12', 'Lezione 3', 'Condizionamento'],
  ]);
  assert.deepEqual(righeRegistroEsse3(lezioni, true), righe.slice(0, 1));
  assert.throws(() => righeRegistroEsse3([{ ...lezioni[0], data: undefined }]), /Manca una data valida/);
});

test('il modello cumulativo conserva stili e metadati, inserisce le date Excel e lascia vuote le ore', () => {
  const dati = compilaModelloEsse3(modello(), righeRegistroEsse3(lezioni));
  const cont = CFB.read(dati, { type: 'array' });
  assert.deepEqual([...CFB.find(cont, '\x05SummaryInformation').content], [10, 20, 30]);
  const wb = Buffer.from(CFB.find(cont, 'Workbook').content);
  const globali = records(wb, 0);
  const foglio = records(wb, globali.find(([t]) => t === 0x0085)[1].readUInt32LE());
  const trova = (i, c) => foglio.find(([tipo, b]) => [0x0201, 0x0203, 0x00fd].includes(tipo) && b.readUInt16LE() === i && b.readUInt16LE(2) === c);
  assert.equal(foglio.find(([t]) => t === 0x0208)[1].readUInt16LE(12), 0x20);
  assert.deepEqual(foglio.filter(([t]) => t === 0x0208).map(([, b]) => b.readUInt16LE()), [13, 14, 15]);
  for (const [i, data] of [[14, 46366], [15, 46368]]) {
    assert.equal(trova(i, 0)[1].readDoubleLE(6), data);
    for (const c of [1, 2, 3]) assert.equal(trova(i, c)[0], 0x0201);
    assert.equal(trova(i, 3)[1].readUInt16LE(4), 23);
    assert.equal(trova(i, 12)[1].readDoubleLE(6), 54321);
    assert.equal(trova(i, 13)[1].readUInt32LE(6), str.length - 4);
  }
  const sst = globali.find(([t]) => t === 0x00fc)[1];
  assert.equal(sst.readUInt32LE(4), str.length + 6);
  assert.ok(sst.includes(Buffer.from('Probabilità\nDadi', 'utf16le')));
  assert.ok(!sst.includes(Buffer.from('Non esportare', 'utf16le')));
  assert.throws(() => compilaModelloEsse3(dati, righeRegistroEsse3(lezioni)), /Modello non riconosciuto/);
});

test('file arbitrari non vengono scambiati per un modello Esse3', () => {
  assert.throws(() => compilaModelloEsse3(Buffer.from('Colonna1,Colonna2'), righeRegistroEsse3(lezioni)), /Modello non riconosciuto/);
});
