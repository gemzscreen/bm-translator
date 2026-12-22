// Offline engine tests: node test/t_engine.js
global.window = {};
require('../data.js');
const { Engine, parse, cleanOCR } = require('../engine.js');
require('../dict.js');
const E = new Engine(parse(window.BM_DATA)).loadDict(window.BM_DICT);
let fail = 0, n = 0;
const eq = (name, got, want) => { n++; if (got !== want) { fail++; console.error(`FAIL ${name}\n   got:  ${got}\n   want: ${want}`); } };
const has = (name, got, part) => { n++; if (!String(got).includes(part)) { fail++; console.error(`FAIL ${name}\n   got:  ${got}\n   missing: ${part}`); } };

// phrasebook matches
eq('phrase ms', E.msToEn('Sudah siap?').phrase.en, 'Is it done?');
eq('phrase en', E.enToMs('Where is the toilet?').phrase.ms, 'Di mana tandas?');
eq('thank you', E.enToMs('thank you').phrase.ms, 'Terima kasih');
// word by word + roots
eq('sentence', E.msToEn('Bumbung bangunan ini bocor dan dinding retak').rough, 'roof building this leak and wall crack');
has('passive di-', E.msToEn('Dokumen telah dihantar').rough, '(be) send');
has('plural', E.msToEn('pekerja-pekerja').rough, 'worker(s)');
has('pe-an', E.msToEn('pemasangan paip').rough, '(act of) install');
has('-nya', E.msToEn('harganya').rough, 'price');
eq('brunei dialect', E.msToEn('awu, inda apa bah').rough, 'yes no problem OK');
// english -> malay word order
eq('adj + possessive', E.enToMs('my new helmet').rough, 'topi keselamatan baru saya');
eq('en sentence', E.enToMs('bring the cement to the site tomorrow').rough, 'bawa simen ke tapak esok');
// user words win
const E2 = new Engine([{ ms: 'rasuk', en: 'floor beam (my term)', note: '', cat: 'build', phrase: false, source: 'mine' }].concat(parse(window.BM_DATA)));
eq('mine first', E2.msToEn('rasuk').tokens[0].entry.source, 'mine');
// search
eq('search beam', E.search('beam')[0].ms, 'rasuk');

// road signs and daily words must be known (v1.2.0)
const g = (t, d) => { const r = E.translate(t, d || 'ms-en'); return r.phrase ? (d === 'en-ms' ? r.phrase.ms : r.phrase.en) : r.rough; };
eq('awas', g('AWAS'), 'caution'); eq('perlahan', g('Perlahan'), 'slow'); eq('perlahan-lahan', g('perlahan-lahan'), 'slow');
eq('sign: give way', g('Beri Laluan'), 'give way'); eq('sign: speed', g('KURANGKAN LAJU'), 'reduce speed');
eq('sign: parking', g('Dilarang meletak kenderaan'), 'no parking');
eq('two signs', g('Awas! Kerja jalan raya di hadapan. Sila ikut lencongan.'), 'caution road works ahead please follow the diversion');
// language is recognised whatever direction is set
eq('detect awas', E.detect('awas', 'en-ms'), 'ms-en'); eq('detect english', E.detect('where is the cement', 'ms-en'), 'en-ms');
eq('detect keeps choice', E.detect('bank', 'en-ms'), 'en-ms'); eq('detect unknown', E.detect('zzqx', 'en-ms'), 'en-ms');
// root-word mistakes that were live in v1.1.0
eq('pekerjaan', g('pekerjaan'), 'job'); eq('berikan', g('berikan'), 'give'); eq('seluar', g('seluar'), 'trousers');
eq('setelah', g('setelah'), 'after'); eq('mengecat', g('mengecat'), 'paint'); eq('petani', g('petani'), 'farmer');
eq('amount', g('1,200.50 ringgit'), '1,200.50 Brunei dollar');
// english side
eq('want to + verb', g('i want to buy cement', 'en-ms'), 'saya mahu beli simen'); eq('this house', g('this house', 'en-ms'), 'rumah ini');
eq('light', g('light', 'en-ms'), 'lampu'); eq('went', E.enToMs('he went').rough, 'dia pergi'); eq('my big red car', g('my big red car', 'en-ms'), 'kereta besar merah saya');
// spelling help, general dictionary, signs that use a word
eq('near', E.msToEn('perlahn').tokens[0].near[0], 'perlahan');
eq('dictionary layer', E.msToEn('petani').tokens[0].entry.source, 'dict');
eq('mine beats dictionary', new Engine([{ ms: 'petani', en: 'my farmer', note: '', cat: 'gen', source: 'mine' }]).loadDict(window.BM_DICT).msToEn('petani').rough, 'my farmer');
eq('seen in', E.seenIn('awas', 'ms').every(e => /awas/i.test(e.ms)) && E.seenIn('awas', 'ms').length, 6);
// data file: every line has a known group, both languages, and examples written "Malay = English"
const badLines = parse(window.BM_DATA).filter(e => !window.BM_CATS[e.cat] || !e.ms || !e.en || (e.ex && e.ex.split(' = ').length !== 2));
eq('data.js lines', badLines.map(e => e.ms).join(', '), '');

// scanner clean-up
const L = (c, ws) => ({ confidence: c, text: ws.map(w => w[0]).join(' '), words: ws.map(w => ({ text: w[0], confidence: w[1] })) });
const blocks = lines => ({ blocks: [{ paragraphs: [{ lines }] }] });
const mouse = cleanOCR(blocks([L(5, [['bo', 5]]), L(96, [['|', 96]]), L(41, [['DY', 34], ['ow', 33], ['4', 55]]), L(28, [['rw', 30], ['aly', 28], ['=', 40]]), L(62, [['-.', 60], ['>>', 70], ['e3', 55]])]));
eq('logo/texture -> no text', mouse.text, '');
eq('logo/texture dropped', mouse.dropped, 5);
const sign = cleanOCR(blocks([L(97, [['BAHAYA', 97]]), L(96, [['Hubungi', 97], ['penyelia:', 96], ['7123456', 96]]), L(40, [['%#', 40]])]));
eq('sign kept', sign.text, 'BAHAYA\nHubungi penyelia: 7123456');
eq('sign dropped', sign.dropped, 1);

console.log(fail ? `${fail} of ${n} tests FAILED` : `OK: ${n} engine + scanner tests pass (${E.entries.length} entries)`);
process.exit(fail ? 1 : 0);
