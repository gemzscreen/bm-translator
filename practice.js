/* BM Translator - daily practice: which words to ask, when to ask them again, and the answer choices.
   No screen code here, so that test/t_practice.js can run it. */
(function (root) {
  "use strict";
  var GAPS = [1, 2, 4, 8, 16, 32, 64];      // days until the next question, by step
  var PER_DAY = 5;
  // the first weeks: words met daily on the road, on site and in the office, mixed on purpose
  var FIRST = ("awas,tapak,sebut harga,beri laluan,retak|perlahan,rasuk,tarikh tutup,dilarang masuk,bocor|kurangkan laju,perancah,tawaran,simpang,tiang|" +
    "lencongan,papak,pesanan kerja,bulatan,tersumbat|jalan tutup,longkang,bayaran,bonggol,cerucuk|had laju,simen,tuntutan,selekoh,karat|dilarang meletak kenderaan,bumbung,lukisan,amaran,longgar|" +
    "jalan licin,dinding,lawatan tapak,rosak,paip|lampu isyarat,siling,senarai kuantiti,kakitangan sahaja,mendap|kerja jalan raya,pasir,lanjutan masa,tutup sementara,lembap|" +
    "dilarang memotong,jubin,jabatan,harap maaf,terkopek|jejantas,acuan,mesyuarat,kaunter,pendawaian|jambatan,tetulang,kelulusan,buka kasut,suis|kawasan sekolah,kren,laporan,sila tunggu,injap|" +
    "banjir,jengkaut,penghantaran,dilarang merokok,tangki air|sekatan jalan,topi keselamatan,resit,keluar kecemasan,tandas|tempat letak kereta,abah-abah keselamatan,permohonan,alat pemadam api,pagar|" +
    "had tinggi,bancuh,borang,pertolongan cemas,cerun|stesen minyak,cat,tandatangan,voltan tinggi,turapan|jalan sehala,kaca,salinan,mudah terbakar,penapis").split(/[|,]/);
  var POOL_CATS = { road: 1, sign: 1, safety: 1, build: 1, defect: 1, office: 1, letter: 1, mat: 1, tool: 1, mep: 1, trade: 1 };

  function first(ms) { return String(ms).split(/\s*\/\s*/)[0]; }
  function meanings(en) { return String(en).toLowerCase().split(/\s*\/\s*|\s*,\s*/).map(function (x) { return x.replace(/\([^)]*\)/g, "").trim(); }).filter(Boolean); }

  // everything that can be asked, in teaching order
  function pool(entries) {
    var by = {}, seen = {}, out = [];
    entries.forEach(function (e) { if (e.phrase || !e.ms || !e.en) return; e.ms.split(/\s*\/\s*/).forEach(function (m) { m = m.toLowerCase(); if (!by[m] || by[m].source === "dict") by[m] = e; }); });
    function add(ms, e) { if (!e || seen[ms] || meanings(e.en).indexOf(ms) >= 0) return; seen[ms] = 1; out.push({ ms: ms, en: e.en, note: e.note || "", ex: e.ex || "", cat: e.cat }); }
    FIRST.forEach(function (m) { add(m, by[m]); });
    entries.forEach(function (e) { if (e.source === "mine" && !e.phrase) add(first(e.ms).toLowerCase(), e); });
    // then the rest, one group after another so that a day is never all one subject
    var piles = {}; entries.forEach(function (e) { if (POOL_CATS[e.cat] && e.source !== "dict" && e.ms.length < 34 && e.en.length < 46) (piles[e.cat] = piles[e.cat] || []).push(e); });
    var keys = Object.keys(POOL_CATS), left = true;
    for (var i = 0; left; i++) { left = false; keys.forEach(function (k) { var e = (piles[k] || [])[i]; if (e) { left = true; add(first(e.ms).toLowerCase(), e); } }); }
    return out;
  }

  // today's words: looked-up words first, then words that are due, then new ones
  function pick(items, cards, lookups, day, n) {
    n = n || PER_DAY;
    var by = {}, out = [], used = {};
    items.forEach(function (x) { by[x.ms] = x; });
    function take(ms, max) { if (by[ms] && !used[ms] && out.length < Math.min(n, max)) { used[ms] = 1; out.push(ms); } }
    lookups.forEach(function (ms) { if (!cards[ms]) take(ms, 2); });
    Object.keys(cards).filter(function (ms) { return cards[ms].due <= day; }).sort(function (a, b) { return cards[a].due - cards[b].due || cards[a].step - cards[b].step; }).forEach(function (ms) { take(ms, n - 1); });
    items.forEach(function (x) { if (!cards[x.ms]) take(x.ms, n); });
    Object.keys(cards).sort(function (a, b) { return cards[a].due - cards[b].due; }).forEach(function (ms) { take(ms, n); });   // nothing new left
    return out;
  }

  // right: wait longer. wrong: back to the start, asked again tomorrow
  function grade(card, right, day) {
    var step = card ? card.step : 0;
    step = right ? Math.min(step + 1, GAPS.length) : 0;
    return { step: step, due: day + (right ? GAPS[step - 1] : 1) };
  }

  function shuffle(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // one question: Malay to English at first, English to Malay once the word is half known
  function question(item, items, card, rnd) {
    rnd = rnd || Math.random;
    var back = !!card && card.step >= 2, mine = meanings(item.en), sayings = {}, opts = [];
    mine.forEach(function (m) { sayings[m] = 1; });
    function clash(x) { return x.ms === item.ms || meanings(x.en).some(function (m) { return sayings[m]; }) || x.ms.indexOf(item.ms) >= 0 || item.ms.indexOf(x.ms) >= 0; }
    function draw(list) { shuffle(list, rnd).some(function (x) { if (!clash(x)) { opts.push(x); meanings(x.en).forEach(function (m) { sayings[m] = 1; }); } return opts.length >= 2; }); }
    draw(items.filter(function (x) { return x.cat === item.cat; }));
    if (opts.length < 2) draw(items);
    var all = shuffle([item].concat(opts), rnd);
    return { back: back, ask: back ? item.en : item.ms, options: all.map(function (x) { return back ? x.ms : x.en; }), answer: all.indexOf(item) };
  }
  function streak(days, day) { var n = 0, d = days.indexOf(day) >= 0 ? day : day - 1; while (days.indexOf(d) >= 0) { n++; d--; } return n; }
  function today(now) { now = now || new Date(); return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000); }

  root.BMPractice = { FIRST: FIRST, GAPS: GAPS, PER_DAY: PER_DAY, pool: pool, pick: pick, grade: grade, question: question, streak: streak, today: today, meanings: meanings };
})(typeof window !== "undefined" ? window : globalThis);
