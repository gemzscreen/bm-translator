/* Offline translation engine: phrase match + longest-match glossary + Malay word-root analysis.
   Works in the browser (window.BMEngine) and in Node (module.exports) for testing. */
(function (root) {
  "use strict";

  function norm(s) {
    s = String(s || "").toLowerCase();
    if (/^[a-z0-9 ]*$/.test(s)) return (s.indexOf("  ") < 0 ? s : s.replace(/ +/g, " ")).trim();       // plain words need no cleaning (most of them)
    return s
      .normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/[‘’]/g, "'")
      .replace(/(\d)\.(?=\d)/g, "$1\u0001").replace(/(\d),(?=\d)/g, "$1\u0002")          // keep 12.50 and 1,200 together
      .replace(/[^a-z0-9\-' \u0001\u0002]+/g, " ").replace(/\u0001/g, ".").replace(/\u0002/g, ",")
      .replace(/(^|\s)[-']+|[-']+(\s|$)/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function firstAlt(en) {
    return String(en).replace(/\([^)]*\)/g, "").split(/\s*[\/,;]\s*/)[0].trim() || en;
  }
  function msVariants(ms) { return String(ms).split(/\s*\/\s*/).map(norm).filter(Boolean); }
  function enKeys(en) {
    return String(en).replace(/\([^)]*\)/g, " ").split(/\s*[\/,;]\s*/)
      .map(function (s) { return norm(s).replace(/^(to|a|an|the) /, ""); })
      .filter(function (s) { return s && s.length > 0; });
  }

  function qualified(en, k) {
    return String(en).split(/\s*[\/,;]\s*/).some(function (s) { return /\(/.test(s) && norm(s.replace(/\([^)]*\)/g, " ")).replace(/^(to|a|an|the) /, "") === k; });
  }

  function parse(raw, source) {
    var out = [], cat = "gen";
    String(raw).split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      if (line[0] === "#") { cat = line.slice(1).trim(); return; }
      var f = line.split("|");
      if (f.length < 2) return;
      out.push({ ms: f[0].trim(), en: f[1].trim(), note: (f[2] || "").trim(), ex: (f[3] || "").trim(), cat: cat,
                 phrase: cat.indexOf("p:") === 0, source: source || "built-in" });
    });
    return out;
  }

  // Malay affixes (prefix, possible restored first letters of the root)
  var PREFIXES = [
    ["meng", ["", "k"]], ["meny", ["s"]], ["mem", ["p", ""]], ["men", ["t", ""]], ["me", [""]],
    ["peng", ["", "k"]], ["peny", ["s"]], ["pem", ["p", ""]], ["pen", ["t", ""]],
    ["per", [""]], ["pe", [""]], ["ber", [""]], ["be", [""]], ["ter", [""]],
    ["di", [""]], ["ke", [""]], ["se", [""]]
  ];
  // which first letters each me-/pe- form can stand in front of (sound rules), so "berikan" is beri + kan, not ber + ikan
  function affixFits(pre, rest, add) {
    var c = rest[0], v = /[aeiou]/.test(c);
    if (add) return v;                                       // the dropped k / s / p / t only disappears before a vowel
    if (pre === "meng" || pre === "peng") return v || /[ghkq]/.test(c);
    if (pre === "mem" || pre === "pem") return /[bfvp]/.test(c);
    if (pre === "men" || pre === "pen") return /[cdjzst]/.test(c);
    if (pre === "me") return /[lmnrwy]/.test(c);
    if (pre === "be") return c === "r" || rest.indexOf("ker") === 0;
    return true;
  }
  // roots of 3 letters or fewer that really do take prefixes and endings; any other short match is a coincidence (seni is not sen + i)
  var SHORT_ROOTS = { ada: 1, cat: 1, sah: 1, isi: 1, uji: 1, had: 1, cop: 1, lap: 1 };
  var SUFFIXES = ["kan", "an", "i"];
  var CLITICS = { nya: "the / his / its", lah: "(emphasis)", kah: "(question)", tah: "(emphasis)",
                  pun: "also / even", ku: "my", mu: "your" };
  var PREFIX_TAG = {
    di: "passive: is/was ...-ed", ter: "already / accidentally / most", ber: "has / is doing",
    be: "has / is doing", ke: "", se: "one / same as", per: "make more", pe: "person / thing that",
    pem: "person / thing that", pen: "person / thing that", peng: "person / thing that", peny: "person / thing that",
    menge: "active verb", penge: "person / thing that", me: "active verb", mem: "active verb", men: "active verb", meng: "active verb", meny: "active verb"
  };
  var SUFFIX_TAG = { kan: "do it / cause", i: "do to it", an: "thing / result / place" };

  var EN_STOP = { the: 1, a: 1, an: 1, is: 1, are: 1, am: 1, was: 1, were: 1, be: 1, been: 1, of: 1,
                  do: 1, does: 1, did: 1, it: 0 };
  var EN_DEM = { "this": "ini", "that": "itu", these: "ini", those: "itu" };
  var EN_POSS = { my: "saya", your: "awda", his: "dia", her: "dia", our: "kita", their: "mereka", its: "nya" };

  function Engine(entries) { this.load(entries || []); }

  Engine.prototype.load = function (entries) {
    var self = this;
    self.entries = entries;
    self.ms = new Map(); self.en = new Map();
    self.msPhrase = new Map(); self.enPhrase = new Map();
    self.maxMs = 1; self.maxEn = 1; self.near = null; self.clean = null;
    // user words first so they win
    var ordered = entries.filter(function (e) { return e.source === "mine"; })
      .concat(entries.filter(function (e) { return e.source !== "mine" && !e.phrase && e.cat !== "brunei"; }))
      .concat(entries.filter(function (e) { return e.source !== "mine" && e.cat === "brunei"; }))   // English to Malay gives the standard word first
      .concat(entries.filter(function (e) { return e.source !== "mine" && e.phrase; }));
    ordered.forEach(function (e) {
      if (e.phrase) {
        // whole sentences: matched only as a complete input, never inside a longer sentence
        msVariants(e.ms).forEach(function (k) { if (!self.msPhrase.has(k)) self.msPhrase.set(k, e); });
        String(e.en).replace(/\([^)]*\)/g, " ").split(/\s*\/\s*/).map(norm).filter(Boolean)
          .forEach(function (k) { if (!self.enPhrase.has(k)) self.enPhrase.set(k, e); });
        return;
      }
      msVariants(e.ms).forEach(function (k) {
        if (!self.ms.has(k)) self.ms.set(k, []);
        self.ms.get(k).push(e);
        self.maxMs = Math.max(self.maxMs, Math.min(k.split(" ").length, 10));
      });
      enKeys(e.en).forEach(function (k) {
        if (!self.en.has(k)) self.en.set(k, []);
        // "ringan = light (weight)" is a special sense: list it after "lampu = light"
        if (qualified(e.en, k)) self.en.get(k).push(e);
        else { var L = self.en.get(k), at = L.findIndex(function (x) { return x.source !== "mine" && qualified(x.en, k); }); if (at < 0) L.push(e); else L.splice(at, 0, e); }
        self.maxEn = Math.max(self.maxEn, Math.min(k.split(" ").length, 10));
      });
    });
  };

  // find the root of one Malay word
  Engine.prototype.analyze = function (w) {
    var self = this;
    var has = function (k) { var l = self.ms.get(k); return l && l.some(function (e) { return !e.phrase; }); };
    if (has(w)) return { root: w, tags: [] };
    var redup = w.match(/^([a-z']+)-\1$/);
    if (redup) { var r = self.analyze(redup[1]) || self.fromDict(redup[1], "ms"); if (r) { r.tags = r.tags.concat(["plural / repeated"]); return r; } }
    var dash = w.split("-");
    if (dash.length === 2 && dash[0] && dash[1] && has(dash[0])) return { root: dash[0], tags: ["(" + dash[1] + ")"] };

    var cands = [];
    var clitic = [[w, null]];
    Object.keys(CLITICS).forEach(function (c) {
      if (w.length > c.length + 2 && w.slice(-c.length) === c) clitic.push([w.slice(0, -c.length), c]);
    });
    clitic.forEach(function (cl) {
      var base = cl[0];
      var sufs = [[base, null]];
      SUFFIXES.forEach(function (s) {
        if (base.length > s.length + 2 && base.slice(-s.length) === s) sufs.push([base.slice(0, -s.length), s]);
      });
      sufs.forEach(function (sf) {
        var stem = sf[0];
        var cost = (cl[1] ? 1 : 0) + (sf[1] ? 1 : 0);
        cands.push({ root: stem, pre: null, suf: sf[1], cl: cl[1], cost: cost });
        // meng- becomes menge- before one-syllable roots: mengecat = cat, mengepam = pam
        ["menge", "penge"].forEach(function (m) {
          var one = stem.slice(m.length);
          if (stem.indexOf(m) === 0 && one.length >= 3 && one.length <= 4) cands.push({ root: one, pre: m, suf: sf[1], cl: cl[1], cost: cost + 1 });
        });
        PREFIXES.forEach(function (p) {
          var pre = p[0];
          if (stem.length > pre.length + 1 && stem.indexOf(pre) === 0) {
            var rest = stem.slice(pre.length);
            p[1].forEach(function (add) {
              if (!affixFits(pre, rest, add)) return;
              cands.push({ root: add + rest, pre: pre, suf: sf[1], cl: cl[1], cost: cost + 1.05 + (add ? 0.1 : 0) + (pre === "se" ? 0.3 : 0) + (/^pe/.test(pre) && /an$/.test(rest) ? 1.2 : 0) });
            });
            // double prefix, e.g. memper-, diper-, ber+ke-
            PREFIXES.forEach(function (p2) {
              if (rest.length > p2[0].length + 1 && rest.indexOf(p2[0]) === 0 && (pre === "di" || pre === "mem" || pre === "ber" || pre === "ke")) {
                p2[1].forEach(function (add2) {
                  if (!affixFits(p2[0], rest.slice(p2[0].length), add2)) return;
                  cands.push({ root: add2 + rest.slice(p2[0].length), pre: pre + "+" + p2[0], suf: sf[1], cl: cl[1], cost: cost + 2.2 });
                });
              }
            });
          }
        });
      });
    });
    cands.sort(function (a, b) { return a.cost - b.cost || b.root.length - a.root.length; });
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.root.length < 4 && (c.pre || c.suf || c.cl === "tah") && !SHORT_ROOTS[c.root]) continue;
      if (c.root.length >= 2 && has(c.root)) {
        var tags = [];
        if (c.pre) {
          var p0 = c.pre.split("+")[0];
          if (p0 === "ke" && c.suf === "an") tags.push("state / quality of");
          else if (/^pe/.test(p0) && c.suf === "an") tags.push(c.pre + "-...-an: the act / process of");
          else if (PREFIX_TAG[p0]) tags.push(c.pre + "-: " + PREFIX_TAG[p0]);
        }
        if (c.suf && !(c.pre && (c.pre === "ke" || /^pe/.test(c.pre)) && c.suf === "an")) tags.push("-" + c.suf + ": " + SUFFIX_TAG[c.suf]);
        if (c.cl) tags.push("-" + c.cl + ": " + CLITICS[c.cl]);
        return { root: c.root, tags: tags, pre: c.pre ? c.pre.split("+")[0] : "", suf: c.suf, cl: c.cl };
      }
    }
    return null;
  };

  /* General dictionary (dict.js, from Wordnet Bahasa): a second layer behind the hand-made glossary.
     Lines are "word|meaning, meaning, meaning". Kept as text and only split when a word is looked up. */
  var read = {};
  Engine.prototype.loadDict = function (dict) {
    var self = this;
    self.near = null;
    if (dict && dict === read.from) { self.dict = read.dict; return self; }       // the text is split only once
    self.dict = { ms: new Map(), en: new Map(), irr: new Map() };
    if (!dict) return self;
    ["ms", "en", "irr"].forEach(function (k) {
      String(dict[k] || "").split("\n").forEach(function (l) {
        var i = l.indexOf("|"); if (i > 0) self.dict[k].set(l.slice(0, i), l.slice(i + 1));
      });
    });
    read = { from: dict, dict: self.dict };
    return self;
  };
  Engine.prototype.dictEntry = function (word, lang) {
    var v = this.dict && this.dict[lang].get(word);
    if (!v) return null;
    var list = v.split(",").join(" / ");
    return lang === "ms" ? { ms: word, en: list, note: "", ex: "", cat: "dict", phrase: false, source: "dict" }
      : { ms: list, en: word, note: "", ex: "", cat: "dict", phrase: false, source: "dict" };
  };
  Engine.prototype.fromDict = function (word, lang) {
    var e = this.dictEntry(word, lang);
    return e ? { root: word, tags: [], entry: e } : null;
  };

  // did you mean: nearest known words (one letter added, dropped, changed or swapped; two for long words)
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p2 = null, p = [], c, i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      c = [i]; var low = i;
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
        if (c[j] < low) low = c[j];
      }
      if (low > max) return max + 1;
      p2 = p; p = c;
    }
    return p[b.length];
  }
  Engine.prototype.suggest = function (word, lang) {
    if (word.length < 4) return [];
    var max = word.length >= 8 ? 2 : 1, out = [], self = this;
    if (!self.near) self.near = {};
    var by = self.near[lang];
    if (!by) {                                  // single words by length, made at the first unknown word
      by = self.near[lang] = []; var seen = new Set(), n = 0;
      [[lang === "ms" ? self.ms : self.en, 0], [self.dict && self.dict[lang], 0.6]].forEach(function (m) {
        if (m[0]) m[0].forEach(function (v, k) { if (k.length < 3 || k.indexOf(" ") >= 0 || seen.has(k)) return; seen.add(k); (by[k.length] = by[k.length] || []).push([k, m[1], n++]); });
      });
    }
    for (var len = word.length - max; len <= word.length + max; len++) (by[len] || []).forEach(function (x) {
      var d = near(word, x[0], max);
      if (d <= max) out.push({ k: x[0], s: d + x[1] + (x[0][0] === word[0] ? 0 : 0.4), n: x[2] });
    });
    return out.sort(function (a, b) { return a.s - b.s || a.n - b.n; }).slice(0, 3).map(function (x) { return x.k; });
  };

  // which language is this? Counts the words each side knows; keeps the chosen direction unless the other is clearly better.
  Engine.prototype.detect = function (text, dir) {
    var self = this, words = norm(text).split(" ").filter(function (w) { return w && !/^[\d.]+$/.test(w); });
    if (!words.length) return dir;
    if (self.msPhrase.has(words.join(" ")) !== self.enPhrase.has(words.join(" "))) return self.msPhrase.has(words.join(" ")) ? "ms-en" : "en-ms";
    var sc = function (lang) {
      return words.reduce(function (n, w) {
        if (lang === "ms") return n + (self.ms.has(w) ? 1 : self.dict && self.dict.ms.has(w) ? 0.7 : self.analyze(w) ? 0.6 : 0);
        return n + (self.en.has(w) || EN_POSS[w] || w in EN_STOP || /^(i|to|in|on|at|and)$/.test(w) ? 1
          : self.dict && (self.dict.en.has(w) || self.dict.irr.has(w)) ? 0.7
          : enStem(w).some(function (s) { return s.length > 2 && self.en.has(s); }) ? 0.6 : 0);
      }, 0) / words.length;
    };
    var a = sc("ms"), b = sc("en"), mine = dir === "en-ms" ? b : a, other = dir === "en-ms" ? a : b;
    return other - mine >= 0.35 ? (dir === "en-ms" ? "ms-en" : "en-ms") : dir;
  };

  // signs, phrases and set terms that contain a word: shown as "seen in" under a single word
  Engine.prototype.seenIn = function (word, lang, max) {
    var w = " " + norm(word) + " ", out = [];
    this.entries.forEach(function (e) {
      var t = " " + norm(lang === "ms" ? e.ms : e.en) + " ";
      if (t.indexOf(w) < 0 || t.trim() === w.trim() || (lang === "ms" ? msVariants(e.ms) : enKeys(e.en)).indexOf(w.trim()) >= 0) return;
      var rank = e.source === "mine" ? 0 : e.cat === "road" || e.cat === "sign" ? 1 : e.phrase ? 2 : 3;
      if (e.ms.indexOf(" ") > 0) out.push({ e: e, r: rank * 100 + e.ms.length });
    });
    return out.sort(function (a, b) { return a.r - b.r; }).slice(0, max || 6).map(function (x) { return x.e; });
  };

  function pickEntry(list) {
    var nonPhrase = list.filter(function (e) { return !e.phrase; });
    return (nonPhrase.length ? nonPhrase : list)[0];
  }

  // Malay -> English
  Engine.prototype.msToEn = function (text) {
    var self = this, n = norm(text);
    var res = { dir: "ms-en", input: text, phrase: null, tokens: [], rough: "", similar: [] };
    if (!n) return res;
    if (self.msPhrase.has(n) && (n.indexOf(" ") > 0 || !self.ms.has(n))) res.phrase = self.msPhrase.get(n);
    else if (self.ms.has(n)) { var ex = pickEntry(self.ms.get(n)); if (ex && n.indexOf(" ") > 0) res.phrase = ex; }
    var words = n.split(" "), i = 0, rough = [];
    while (i < words.length) {
      var hit = null;
      for (var len = Math.min(self.maxMs, words.length - i); len >= 1; len--) {
        var key = words.slice(i, i + len).join(" ");
        if (self.ms.has(key)) { hit = { key: key, len: len, list: self.ms.get(key) }; break; }
      }
      if (hit) {
        var e = pickEntry(hit.list);
        res.tokens.push({ src: hit.key, root: hit.key, known: true, entry: e, alts: hit.list, tags: [], gloss: firstAlt(e.en) });
        rough.push(firstAlt(e.en)); i += hit.len; continue;
      }
      var w = words[i], a = self.analyze(w), d = self.fromDict(w, "ms");
      // a word with its own dictionary entry beats a guess from its parts, except the plain verb forms (di-, me-, ber-, -kan, -nya)
      if (d && (!a || (!/^(di|me|ber)/.test(a.pre || "") && !(/^pe/.test(a.pre || "") && a.suf === "an") && !a.cl && !(a.suf === "kan" && !a.pre) && !a.tags.some(function (t) { return t.indexOf("plural") === 0; })))) {
        res.tokens.push({ src: w, root: w, known: true, entry: d.entry, alts: a ? [d.entry].concat(self.ms.get(a.root) || []) : [d.entry], tags: [], gloss: firstAlt(d.entry.en) });
        rough.push(firstAlt(d.entry.en)); i++; continue;
      }
      if (a) {
        var e2 = a.entry || pickEntry(self.ms.get(a.root));
        var g = firstAlt(e2.en);
        if (a.tags.some(function (t) { return t.indexOf("plural") === 0; })) g += "(s)";
        if (a.tags.some(function (t) { return t.indexOf("passive") >= 0; })) g = "(be) " + g;
        if (a.tags.some(function (t) { return t.indexOf("process of") >= 0; })) g = "(act of) " + g;
        res.tokens.push({ src: w, root: a.root, known: true, entry: e2, alts: a.entry ? [a.entry] : self.ms.get(a.root), tags: a.tags, gloss: g });
        rough.push(g);
      } else if (/^\d+([.,]\d+)*$/.test(w)) {
        res.tokens.push({ src: w, root: w, known: true, entry: null, alts: [], tags: [], gloss: w }); rough.push(w);
      } else {
        res.tokens.push({ src: w, root: w, known: false, entry: null, alts: [], tags: [], gloss: w, near: self.suggest(w, "ms") }); rough.push("[" + w + "]");
      }
      i++;
    }
    res.rough = rough.join(" ");
    res.similar = self.similar(n, "ms");
    return res;
  };

  function enStem(w) {
    var c = [];
    if (/ies$/.test(w)) c.push(w.replace(/ies$/, "y"));
    if (/es$/.test(w)) c.push(w.replace(/es$/, ""));
    if (/s$/.test(w)) c.push(w.replace(/s$/, ""));
    if (/ing$/.test(w)) { c.push(w.replace(/ing$/, "")); c.push(w.replace(/ing$/, "e")); c.push(w.replace(/(.)\1ing$/, "$1")); }
    if (/ed$/.test(w)) { c.push(w.replace(/ed$/, "")); c.push(w.replace(/d$/, "")); c.push(w.replace(/(.)\1ed$/, "$1")); c.push(w.replace(/ied$/, "y")); }
    if (/'s$/.test(w)) c.push(w.replace(/'s$/, ""));
    return c;
  }

  var NOUN_CATS = { build: 1, mep: 1, mat: 1, tool: 1, trade: 1, office: 1, daily: 1, pron: 1, unit: 1,
                    road: 1, place: 1, food: 1, home: 1, body: 1, nature: 1, animal: 1, faith: 1, dict: 1 };

  // English -> Malay
  Engine.prototype.enToMs = function (text) {
    var self = this, n = norm(text);
    var res = { dir: "en-ms", input: text, phrase: null, tokens: [], rough: "", similar: [] };
    if (!n) return res;
    if (self.enPhrase.has(n) && (n.indexOf(" ") > 0 || !self.en.has(n))) res.phrase = self.enPhrase.get(n);
    var words = n.split(" ").map(function (w) { return w === "dont" || w === "don't" ? "don't" : w; });
    var i = 0, toks = [];
    var isVerb = function (x) { var l = self.en.get(x); return !!l && l.some(function (e) { return e.cat === "verb"; }); };
    while (i < words.length) {
      var hit = null, toVerb = words[i] === "to" && i + 1 < words.length && isVerb(words[i + 1]);
      for (var len = toVerb ? 0 : Math.min(self.maxEn, words.length - i); len >= 1; len--) {
        var key = words.slice(i, i + len).join(" ");
        if (len === 1 && (EN_POSS[key] || EN_STOP[key] || EN_DEM[key])) break;
        if (self.en.has(key)) { hit = { key: key, len: len, list: self.en.get(key) }; break; }
      }
      if (hit) {
        var e = pickEntry(hit.list);
        toks.push({ src: hit.key, known: true, entry: e, alts: hit.list, tags: [], gloss: msVariants(e.ms)[0] ? e.ms.split(/\s*\/\s*/)[0] : e.ms });
        i += hit.len; continue;
      }
      var w = words[i];
      if (w === "to" && i + 1 < words.length && isVerb(words[i + 1])) { i++; continue; }   // "want to buy" = mahu beli
      if (EN_DEM[w] && i + 1 < words.length && !EN_STOP[words[i + 1]]) { toks.push({ src: w, known: true, entry: pickEntry(self.en.get(w) || [{ ms: EN_DEM[w], en: w, note: "", cat: "fn" }]), alts: self.en.get(w) || [], tags: ["goes after the noun"], gloss: EN_DEM[w], dem: true }); i++; continue; }
      if (EN_POSS[w]) { toks.push({ src: w, known: true, entry: null, alts: [], tags: ["possessive - goes after the noun"], gloss: EN_POSS[w], poss: true }); i++; continue; }
      if (EN_STOP[w]) { i++; continue; }
      var found = null;
      var irr = self.dict && self.dict.irr.get(w);
      (irr ? irr.split(",") : []).concat(enStem(w)).some(function (s) { if (s && self.en.has(s)) { found = s; return true; } return false; });
      var ed = self.dictEntry(w, "en");
      if (!found && !ed) (irr ? irr.split(",") : []).concat(enStem(w)).some(function (s) { ed = s && self.dictEntry(s, "en"); return !!ed; });
      if (found) {
        var e3 = pickEntry(self.en.get(found));
        var tags = [];
        if (/s$/.test(w) && !/ss$/.test(w)) tags.push("plural: repeat the word or add a number");
        toks.push({ src: w, known: true, entry: e3, alts: self.en.get(found), tags: tags, gloss: e3.ms.split(/\s*\/\s*/)[0] });
      } else if (ed) {
        toks.push({ src: w, known: true, entry: ed, alts: [ed], tags: [], gloss: ed.ms.split(/\s*\/\s*/)[0] });
      } else if (/^\d+([.,]\d+)*$/.test(w)) {
        toks.push({ src: w, known: true, entry: null, alts: [], tags: [], gloss: w });
      } else {
        toks.push({ src: w, known: false, entry: null, alts: [], tags: [], gloss: "[" + w + "]", near: self.suggest(w, "en") });
      }
      i++;
    }
    // Malay word order: describing words and possessives go AFTER the noun ("my new helmet" -> helmet baru saya)
    var ordered = [], k = 0;
    var isMod = function (t) { return t.poss || t.dem || (t.entry && (t.entry.cat === "adj" || t.entry.cat === "colour" || t.entry.cat === "feel")); };
    var isNoun = function (t) { return t && (!t.known || (t.entry && NOUN_CATS[t.entry.cat])); };
    while (k < toks.length) {
      if (isMod(toks[k])) {
        var j = k, mods = [];
        while (j < toks.length && isMod(toks[j])) { mods.push(toks[j]); j++; }
        if (isNoun(toks[j])) {
          var pick = function (f) { return mods.filter(f); };
          ordered.push(toks[j]);
          ordered = ordered.concat(pick(function (t) { return !t.poss && !t.dem; }), pick(function (t) { return t.poss; }), pick(function (t) { return t.dem; })); k = j + 1; continue;
        }
        ordered = ordered.concat(mods); k = j; continue;
      }
      ordered.push(toks[k]); k++;
    }
    toks = ordered;
    res.tokens = toks;
    res.rough = toks.map(function (t) { return t.gloss; }).join(" ").replace(/ nya\b/g, "nya");
    res.similar = self.similar(n, "en");
    return res;
  };

  Engine.prototype.translate = function (text, dir) {
    return dir === "en-ms" ? this.enToMs(text) : this.msToEn(text);
  };

  // phrasebook sentences that share most words with the input
  Engine.prototype.similar = function (n, lang) {
    var words = n.split(" ").filter(function (w) { return w.length > 2; });
    if (!words.length) return [];
    var scored = [];
    this.entries.forEach(function (e) {
      if (!e.phrase) return;
      var t = norm(lang === "ms" ? e.ms : e.en);
      if (t === n) return;
      var tw = t.split(" ");
      var hits = words.filter(function (w) { return tw.indexOf(w) >= 0; }).length;
      var score = hits / Math.max(words.length, tw.length * 0.6);
      if (hits && score >= 0.34) scored.push({ e: e, s: score });
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, 4).map(function (x) { return x.e; });
  };

  // dictionary search (both languages)
  Engine.prototype.search = function (q, opts) {
    opts = opts || {};
    var n = norm(q);
    var list = this.entries.filter(function (e) {
      if (opts.cat && opts.cat !== "all") {
        if (opts.cat === "phrases" ? !e.phrase : opts.cat === "words" ? e.phrase : e.cat !== opts.cat) return false;
      }
      return true;
    });
    if (!n) return list;
    var scored = [], clean = this.clean = this.clean || new Map();
    list.forEach(function (e) {
      var c = clean.get(e); if (!c) clean.set(e, c = { m: norm(e.ms), en: norm(e.en), mv: msVariants(e.ms), ek: enKeys(e.en), note: norm(e.note) });   // cleaned once, not at every letter typed
      var m = c.m, en = c.en, s = 0, mv = c.mv, ek = c.ek;
      if (mv.indexOf(n) >= 0 || ek.indexOf(n) >= 0) s = 100;
      else if (m.indexOf(n) === 0 || en.indexOf(n) === 0) s = 60;
      else if ((" " + m).indexOf(" " + n) >= 0 || (" " + en).indexOf(" " + n) >= 0) s = 40;
      else if (m.indexOf(n) >= 0 || en.indexOf(n) >= 0 || c.note.indexOf(n) >= 0) s = 20;
      if (s) scored.push({ e: e, s: s - (e.phrase ? 5 : 0) + (e.source === "mine" ? 3 : 0) });
    });
    scored.sort(function (a, b) { return b.s - a.s || a.e.ms.length - b.e.ms.length; });
    var found = scored.map(function (x) { return x.e; });
    if (this.dict && n.length > 1 && (!opts.cat || opts.cat === "all" || opts.cat === "phrases" || opts.cat === "words")) {
      var self = this, extra = [], have = {};
      found.forEach(function (e) { msVariants(e.ms).forEach(function (k) { have[k] = 1; }); });
      ["ms", "en"].forEach(function (lang) {
        self.dict[lang].forEach(function (v, k) {
          if (k.indexOf(n) !== 0 || (lang === "ms" && have[k])) return;
          extra.push({ e: self.dictEntry(k, lang), s: k === n ? 0 : k.length });
        });
      });
      extra.sort(function (a, b) { return a.s - b.s; });
      found = found.concat(extra.slice(0, 40).map(function (x) { return x.e; }));
    }
    return found;
  };

  /* Scanner clean-up: keep only lines that look like real text.
     Photos of objects, logos and textured backgrounds make the scanner "see" random symbols;
     those come back with low confidence or without real words, and are dropped here. */
  function wordLike(t) {
    var letters = (t.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
    var digits = (t.match(/[0-9]/g) || []).length;
    var core = t.replace(/^[^A-Za-z0-9\u00C0-\u024F]+|[^A-Za-z0-9\u00C0-\u024F]+$/g, "");
    if (!core) return false;
    if (letters >= 2 && letters / core.length >= 0.6) return true;
    return digits >= 3 && (digits + letters) / core.length >= 0.7;
  }
  function cleanOCR(data, opts) {
    opts = opts || {};
    var minLine = opts.minLine || 60, minWord = opts.minWord || 70, keepWord = opts.keepWord || 45;
    var kept = [], dropped = [], confs = [];
    var lines = [];
    (data.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (p) { (p.lines || []).forEach(function (l) { lines.push(l); }); }); });
    if (!lines.length && data.text) {
      // no layout info: fall back to overall confidence
      var ok = (data.confidence || 0) >= minLine;
      return { text: ok ? String(data.text).trim() : "", confidence: ok ? Math.round(data.confidence) : 0,
               kept: ok ? 1 : 0, dropped: ok ? 0 : 1, raw: String(data.text || "").trim() };
    }
    lines.forEach(function (l) {
      var words = (l.words || []).filter(function (w) { return String(w.text || "").trim(); });
      var strong = words.filter(function (w) { return w.confidence >= minWord && wordLike(w.text); });
      var raw = String(l.text || words.map(function (w) { return w.text; }).join(" ")).trim();
      if (l.confidence >= minLine && strong.length) {
        var out = words.filter(function (w) { return w.confidence >= keepWord && /[A-Za-z0-9\u00C0-\u024F]/.test(w.text); })
          .map(function (w) { return w.text; }).join(" ");
        if (out) { kept.push(out); confs.push(l.confidence); return; }
      }
      if (raw) dropped.push(raw);
    });
    var avg = confs.length ? Math.round(confs.reduce(function (a, b) { return a + b; }, 0) / confs.length) : 0;
    return { text: kept.join("\n"), confidence: avg, kept: kept.length, dropped: dropped.length,
             raw: lines.map(function (l) { return String(l.text || "").trim(); }).filter(Boolean).join("\n") };
  }

  var api = { Engine: Engine, parse: parse, norm: norm, firstAlt: firstAlt, cleanOCR: cleanOCR, wordLike: wordLike };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BMEngine = api;
})(this);
