// Sign gallery, Jawi help and daily practice. Run: node test/t_practice.js
const path = require('path'), root = path.join(__dirname, '..');
globalThis.window = globalThis;
globalThis.BMEngine = require(path.join(root, 'engine.js'));
for (const f of ['data.js', 'dict.js', 'signs.js', 'jawi.js', 'practice.js']) require(path.join(root, f));
let n = 0, fail = 0;
const eq = (name, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; console.error(`FAIL ${name}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); } };
const P = BMPractice, entries = BMEngine.parse(BM_DATA, 'built-in'), pool = P.pool(entries), ids = pool.map(x => x.ms);

// signs
const S = BM_SIGNS.list, groups = BM_SIGNS.groups.map(g => g[0]);
eq('sign ids unique', new Set(S.map(s => s.id)).size, S.length);
eq('signs complete', S.filter(s => !s.ms || !s.en || !s.where || !s.act || !groups.includes(s.g) || !/^<svg/.test(s.svg)).map(s => s.id), []);
eq('signs drawn', S.filter(s => /undefined|NaN/.test(s.svg)).map(s => s.id), []);
eq('every group used', groups.filter(g => !S.some(s => s.g === g)), []);

const E = new BMEngine.Engine(entries).loadDict(BM_DICT);
eq('translator knows every sign word', S.filter(s => E.msToEn(s.ms).tokens.some(t => !t.known)).map(s => s.ms), []);

// jawi
eq('37 letters', BM_JAWI.letters.length, 37);
eq('jawi words complete', BM_JAWI.list.filter(w => !w.ms || !w.en || !/^[\u0600-\u06FF\u0750-\u077F ]+$/.test(w.jawi)).map(w => w.ms), []);
eq('jawi words use known letters', BM_JAWI.list.filter(w => BM_JAWI.spell(w.jawi).length !== Array.from(BM_JAWI.norm(w.jawi).replace(/ /g, '')).length).map(w => w.ms), []);
eq('jawi search both ways', [BM_JAWI.search('jalan')[0].jawi, BM_JAWI.search('جالن')[0].ms, BM_JAWI.search('road')[0].ms], ['جالن', 'jalan', 'jalan']);
eq('old and new ga are the same', BM_JAWI.norm('بڬاوان'), BM_JAWI.norm('بݢاوان'));

// practice
eq('starter words exist', P.FIRST.filter(m => !ids.includes(m)), []);
eq('starter words once', new Set(P.FIRST).size, P.FIRST.length);
eq('first day', P.pick(pool, {}, [], 100), ['awas', 'tapak', 'sebut harga', 'beri laluan', 'retak']);
eq('looked-up words first, two at most', P.pick(pool, {}, ['jambatan', 'paip', 'cat', 'nosuchword'], 100).slice(0, 3), ['jambatan', 'paip', 'awas']);
eq('due before new, not-due left out', P.pick(pool, { awas: { step: 1, due: 100 }, tapak: { step: 3, due: 109 } }, [], 100).slice(0, 2), ['awas', 'sebut harga']);
eq('always one new word', P.pick(pool, Object.fromEntries(ids.slice(0, 9).map(m => [m, { step: 1, due: 1 }])), [], 100)[4], ids[9]);
eq('grade', [P.grade(null, true, 10), P.grade({ step: 1, due: 0 }, true, 10), P.grade({ step: 4, due: 0 }, false, 10), P.grade({ step: 7, due: 0 }, true, 10)], [{ step: 1, due: 11 }, { step: 2, due: 12 }, { step: 0, due: 11 }, { step: 7, due: 74 }]);
let bad = [];
for (const it of pool) for (const card of [null, { step: 3 }]) {
  const q = P.question(it, pool, card);
  if (q.options.length !== 3 || new Set(q.options).size !== 3 || q.options[q.answer] !== (card ? it.ms : it.en)) bad.push(it.ms);
}
eq('every word makes a fair question', bad, []);
eq('streak', [P.streak([5, 6, 7], 7), P.streak([5, 6], 7), P.streak([4, 5], 7), P.streak([], 7)], [3, 2, 0, 0]);
eq('day changes at local midnight', P.today(new Date(2026, 11, 22, 23, 59)) + 1, P.today(new Date(2026, 11, 23, 0, 1)));
console.log(fail ? `${fail} of ${n} tests FAILED` : `OK: ${n} sign, Jawi and practice tests pass (${S.length} signs, ${BM_JAWI.list.length} Jawi words, ${pool.length} practice words)`);
process.exit(fail ? 1 : 0);
