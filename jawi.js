/* BM Translator - Jawi reading help: the alphabet and common words on Brunei signboards.
   Letters: [letter, name, sound, joins to the next letter?]. Words: "rumi|jawi|english" under a group. */
(function (root) {
  "use strict";
  var LETTERS = [
    ["ا", "alif", "a, or silent carrier of a vowel", 0], ["ب", "ba", "b", 1], ["ت", "ta", "t", 1], ["ة", "ta marbutah", "t or h, end of Arabic words", 0],
    ["ث", "sa", "s (Arabic words)", 1], ["ج", "jim", "j", 1], ["چ", "ca", "c, as in ch", 1, "m"], ["ح", "ha", "h (Arabic words)", 1], ["خ", "kha", "kh", 1],
    ["د", "dal", "d", 0], ["ذ", "zal", "z (Arabic words)", 0], ["ر", "ra", "r", 0], ["ز", "zai", "z", 0], ["س", "sin", "s", 1], ["ش", "syin", "sy, as in sh", 1],
    ["ص", "sad", "s (Arabic words)", 1], ["ض", "dad", "d (Arabic words)", 1], ["ط", "ta", "t (Arabic words)", 1], ["ظ", "za", "z (Arabic words)", 1],
    ["ع", "ain", "a, i or u in Arabic words", 1], ["غ", "ghain", "gh", 1], ["ڠ", "nga", "ng", 1, "m"], ["ف", "fa", "f", 1], ["ڤ", "pa", "p", 1, "m"],
    ["ق", "qaf", "k at the end of a word, or q", 1], ["ک", "kaf", "k", 1], ["ݢ", "ga", "g (also written ڬ)", 1, "m"], ["ل", "lam", "l", 1], ["م", "mim", "m", 1],
    ["ن", "nun", "n", 1], ["و", "wau", "w, u or o", 0], ["ۏ", "va", "v", 0, "m"], ["ه", "ha", "h", 1], ["ء", "hamzah", "a short stop", 0],
    ["ي", "ya", "y, i or e", 1], ["ى", "ye", "e at the end of a word", 0], ["ڽ", "nya", "ny", 1, "m"]
  ];
  var WORDS = {
    "Roads and places": [
      "jalan|جالن|road", "simpang|سيمڤڠ|junction / side lane", "lorong|لوروڠ|lane", "kampung|کامڤوڠ|village", "bandar|بندر|town / city", "jambatan|جمبتن|bridge", "sungai|سوڠاي|river",
      "bukit|بوکيت|hill", "kuala|کوالا|river mouth", "pasar|ڤاسر|market", "tamu|تامو|open market", "taman|تامن|park / garden"],
    "Government and public buildings": [
      "pejabat|ڤجابت|office", "kementerian|کمنترين|ministry", "jabatan|جابتن|department", "kerajaan|کراجأن|government", "sekolah|سکوله|school", "universiti|اونيۏرسيتي|university",
      "masjid|مسجد|mosque", "surau|سوراو|prayer hall", "hospital|هوسڤيتل|hospital", "klinik|کلينيک|clinic", "polis|ڤوليس|police", "bomba|بومبا|fire service", "pos|ڤوس|post"],
    "Shops and services": [
      "kedai|کداي|shop", "restoran|ريستورن|restaurant", "makan|ماکن|eat", "minum|مينوم|drink", "syarikat|شريکت|company", "sendirian berhad|سنديرين برحد|private limited (Sdn Bhd)",
      "halal|حلال|halal"],
    "Words on signs": [
      "awas|اواس|caution", "berhenti|برهنتي|stop", "perlahan|ڤرلاهن|slow", "dilarang|دلارڠ|prohibited", "masuk|ماسوق|enter", "keluar|کلوار|exit", "buka|بوک|open", "tutup|توتوڤ|closed",
      "selamat datang|سلامت داتڠ|welcome", "terima kasih|تريما کاسيه|thank you", "bahaya|بهاي|danger"],
    "Names you see often": [
      "Brunei Darussalam|بروني دارالسلام|Brunei Darussalam, Brunei the Abode of Peace", "Negara Brunei Darussalam|نݢارا بروني دارالسلام|the State of Brunei Darussalam",
      "Bandar Seri Begawan|بندر سري بݢاوان|the capital", "Tutong|توتوڠ|Tutong", "Belait|بلايت|Belait", "Temburong|تمبوروڠ|Temburong",
      "Melayu|ملايو|Malay", "Islam|اسلام|Islam", "bahasa|بهاس|language", "sultan|سلطان|sultan", "raja|راج|king"]
  };
  var LIST = [];
  Object.keys(WORDS).forEach(function (g) { WORDS[g].forEach(function (x) { var p = x.split("|"); LIST.push({ g: g, ms: p[0], jawi: p[1], en: p[2] }); }); });

  // one spelling for comparing: drop vowel marks, treat the two forms of ga, kaf, ya and alif as the same letter
  function normJawi(s) {
    return String(s || "").replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F]/g, "").replace(/[ڬگݢ]/g, "ݢ").replace(/ك/g, "ک").replace(/[أإآٱ]/g, "ا").replace(/[ىی]/g, "ي").replace(/\s+/g, " ").trim();
  }
  // names of the letters in a Jawi word, right to left as you read it
  function spell(word) {
    return Array.from(normJawi(word)).map(function (ch) {
      var l = LETTERS.find(function (x) { return normJawi(x[0]) === ch; });
      return l ? { ch: l[0], name: l[1] } : null;
    }).filter(Boolean);
  }
  function search(q) {
    var j = normJawi(q), r = String(q || "").toLowerCase().trim();
    if (!r) return LIST.slice();
    return LIST.filter(function (w) { return /[\u0600-\u06FF\u0750-\u077F]/.test(j) ? normJawi(w.jawi).indexOf(j) >= 0 || j.indexOf(normJawi(w.jawi)) >= 0 : (w.ms + " " + w.en).toLowerCase().indexOf(r) >= 0; });
  }
  root.BM_JAWI = { letters: LETTERS, list: LIST, groups: Object.keys(WORDS), norm: normJawi, spell: spell, search: search };
})(typeof window !== "undefined" ? window : globalThis);
