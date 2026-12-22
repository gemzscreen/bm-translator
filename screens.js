/* BM Translator - sign gallery, daily practice, "show to someone" and Jawi screens (uses BMApp from app.js) */
(function () {
  "use strict";
  var A = window.BMApp; if (!A) return;      // blocked inside a frame
  var $ = function (s) { return document.querySelector(s); }, esc = A.esc;
  var P = window.BMPractice, SIGNS = window.BM_SIGNS.list, J = window.BM_JAWI;
  var norm = window.BMEngine.norm;
  function sign(id) { return SIGNS.find(function (s) { return s.id === id; }); }

  /* ---------- buttons that work on every screen ---------- */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-show],[data-sign],[data-try]"); if (!t) return;
    if (t.dataset.show != null) show(t.dataset.show, t.dataset.en || "");
    else if (t.dataset.sign) openSign(t.dataset.sign);
    else A.translate(t.dataset.try);
  });
  ["#v-sign", "#v-practice", "#v-jawi"].forEach(function (v) {
    $(v).addEventListener("click", function (ev) { var t = ev.target.closest("[data-say]"); if (t) A.speak(t.dataset.say, "ms"); });
  });

  /* ---------- show to someone: Malay in letters as big as the screen allows ---------- */
  var showing = "", wake = null;
  function fit() {
    var box = $("#showBig"), span = $("#showBig span"), px = 120;
    span.style.fontSize = px + "px";
    while (px > 22 && (span.offsetHeight > box.clientHeight || span.scrollWidth > box.clientWidth || span.offsetWidth > box.clientWidth)) { px -= 3; span.style.fontSize = px + "px"; }
  }
  function show(ms, en) {
    showing = ms;
    $("#showBig span").textContent = ms; $("#showEn").textContent = en;
    $("#showView").classList.remove("hide"); fit(); $("#showPlay").focus();
    if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { if (showing) wake = w; else w.release(); }).catch(function () {});   // keep the screen on while someone reads
    A.pushLayer(function () { showing = ""; $("#showView").classList.add("hide"); if (wake) { wake.release().catch(function () {}); wake = null; } });
  }
  $("#showClose").addEventListener("click", A.back);
  $("#showPlay").addEventListener("click", function () { A.speak(showing, "ms"); });
  window.addEventListener("resize", function () { if (showing) fit(); });

  /* ---------- sign of the day ---------- */
  (function () {
    var s = SIGNS[(P.today() * 37) % SIGNS.length];
    $("#sod").innerHTML = '<button class="sod" data-sign="' + s.id + '">' + s.svg + "<span><b>" + esc(s.ms) + "</b><span>" + esc(s.en) + ". " + esc(s.act) + "</span></span></button>";
  })();

  /* ---------- sign gallery ---------- */
  var group = "all", GROUPS = window.BM_SIGNS.groups;
  function grid(list) {
    return '<div class="signs">' + list.map(function (s) { return '<button data-sign="' + s.id + '">' + s.svg + "<b>" + esc(s.ms) + "</b><span>" + esc(s.en) + "</span></button>"; }).join("") + "</div>";
  }
  var drawn = "";
  function renderSigns() {
    var now = group + "|" + $("#sgSearch").value; if (now === drawn) return; drawn = now;       // 92 drawings: only when something changed
    $("#sgBar").innerHTML = [["all", "All"]].concat(GROUPS).map(function (g) { return '<button data-g="' + g[0] + '" class="' + (g[0] === group ? "on" : "") + '" aria-pressed="' + (g[0] === group) + '">' + g[1] + "</button>"; }).join("");
    var q = norm($("#sgSearch").value), html = "";
    $("#sgBar").classList.toggle("hide", !!q);
    if (q) {
      var hit = SIGNS.filter(function (s) { return norm(s.ms + " " + s.en + " " + s.where).indexOf(q) >= 0; });
      html = hit.length ? '<div class="card">' + grid(hit) + "</div>" : '<div class="card empty"><b>No drawing for this sign yet</b>The translator may still know the words.<div class="row" style="margin-top:12px"><button class="btn pri" data-try="' + esc($("#sgSearch").value) + '">Translate it</button></div></div>';
    } else GROUPS.forEach(function (g) {
      if (group !== "all" && group !== g[0]) return;
      html += '<div class="card far"><p class="lbl">' + g[1] + "</p>" + grid(SIGNS.filter(function (s) { return s.g === g[0]; })) + "</div>";
    });
    $("#sgList").innerHTML = html;
  }
  A.onShow("signs", renderSigns);
  $("#sgBar").addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; var x = this.scrollLeft; group = b.dataset.g; renderSigns(); this.scrollLeft = x; });
  $("#sgSearch").addEventListener("input", renderSigns);

  // the words inside a sign, one by one
  function parts(ms) {
    var w = ms.split(/\s+/); if (w.length < 2) return [];
    return w.map(function (x) { var t = A.engine().msToEn(x).tokens[0]; return t && t.known ? [x, t.gloss] : null; }).filter(Boolean);
  }
  function openSign(id) {
    var s = sign(id); if (!s) return;
    var p = parts(s.ms), q = norm(s.ms).split(" ")[0];
    var like = SIGNS.filter(function (x) { return x !== s && norm(x.ms).split(" ").indexOf(q) >= 0; }).slice(0, 4);
    $("#v-sign").innerHTML = '<div class="card">' + s.svg.replace('class="sg"', 'class="sg sgbig"') + '<div class="big" lang="ms" style="font-size:28px">' + esc(s.ms) + '</div><div class="rough">' + esc(s.en) + "</div>" + A.sayShow(s.ms, s.en) +
      '</div><div class="card"><p class="lbl">What to do</p>' + esc(s.act) + '</div><div class="card"><p class="lbl">Where you see it</p>' + esc(s.where) + "</div>" +
      (p.length > 1 ? '<div class="card"><p class="lbl">Word by word</p><div class="chips">' + p.map(function (x) { return '<button class="chip" data-try="' + esc(x[0]) + '"><small>' + esc(x[0]) + "</small><b>" + esc(x[1]) + "</b></button>"; }).join("") + "</div></div>" : "") +
      (like.length ? '<div class="card"><p class="lbl">Signs like this</p>' + grid(like) + "</div>" : "");
    if ($("#v-sign").classList.contains("on")) { window.scrollTo(0, 0); return; }     // from "Signs like this": same page, one Back
    A.openPage("sign");
  }

  /* ---------- daily practice ---------- */
  var st = Object.assign({ cards: {}, days: [], extra: {}, now: null }, A.store.get("prac", {})), q = null, chosen = -1;
  function save() { A.store.set("prac", st); }
  var made = {};                              // the list is long: made once, and again when your words change
  function items() {
    var key = JSON.stringify(A.store.get("lookups", [])); if (made.engine === A.engine() && made.key === key) return made.list;
    made = { engine: A.engine(), key: key, list: makeItems() }; return made.list;
  }
  function makeItems() {
    var list = P.pool(A.builtIn.concat(A.mine().map(function (m) { return Object.assign({ source: "mine", phrase: String(m.cat || "").indexOf("p:") === 0 }, m); }), A.team()));
    var have = {}; list.forEach(function (x) { have[x.ms] = 1; });
    Object.keys(st.extra).map(function (k) { return st.extra[k]; }).concat(A.store.get("lookups", [])).forEach(function (x) { if (!have[x.ms]) { have[x.ms] = 1; list.push(x); } });
    return list;
  }
  function begin(day) {
    var all = items(), look = A.store.get("lookups", []), ids = P.pick(all, st.cards, look.map(function (x) { return x.ms; }), day);
    look.forEach(function (x) { if (ids.indexOf(x.ms) >= 0) st.extra[x.ms] = x; });
    st.now = { d: day, ids: ids, queue: ids.slice(), missed: [] }; q = null; save();
  }
  function pic(ms) { return SIGNS.find(function (s) { return norm(s.ms) === norm(ms); }); }
  function find(all, ms) { return all.find(function (x) { return x.ms === ms; }); }
  function renderPractice() {
    var day = P.today();
    if (!st.now || (st.now.d !== day)) begin(day);
    var all = items(); st.now.queue = st.now.queue.filter(function (m) { return find(all, m); });
    st.now.ids = st.now.ids.filter(function (m) { return find(all, m); });
    if (!st.now.queue.length && chosen < 0) { finished(all); return; }
    var n = st.now, box = $("#v-practice");
    if (!q) { q = P.question(find(all, n.queue[0]), all, st.cards[n.queue[0]]); q.item = find(all, n.queue[0]); }
    var it = q.item, s = pic(it.ms), done = n.ids.length - n.queue.length, right = chosen === q.answer;
    var h = '<div class="row" style="justify-content:space-between;margin-bottom:6px"><b>' + (n.missed.indexOf(it.ms) >= 0 && chosen < 0 ? "Once more" : "Five words a day") + "</b><span>" + Math.min(done + (chosen >= 0 && right ? 0 : 1), n.ids.length) + " of " + n.ids.length + "</span></div>" +
      '<div class="meter"><i style="width:' + (done / n.ids.length * 100) + '%"></i></div><p class="lbl">' + (q.back ? "How do you say this in Malay?" : s ? "What does this sign mean?" : "What does this word mean?") + "</p>";
    if (q.back) h += '<div class="big" style="font-size:30px;margin:14px 0 18px">' + esc(it.en) + "</div>";
    else h += (s && !/<text/.test(s.svg) ? '<div style="width:104px;margin:0 auto 8px">' + s.svg + "</div>" : "") + A.plate(it.ms, it.cat);
    h += q.options.map(function (o, i) {
      return '<button class="opt' + (chosen >= 0 ? (i === q.answer ? " ok" : i === chosen ? " bad" : "") : "") + '" data-o="' + i + '"' + (chosen >= 0 ? " disabled" : "") + ">" + esc(o) + "</button>";
    }).join("");
    if (chosen >= 0) {
      var p = parts(it.ms);
      h += '<div class="info" role="status"><b>' + (right ? "Correct." : "Not quite.") + "</b> " + esc(it.ms) + " = " + esc(it.en) + (p.length > 1 ? "<br>" + p.map(function (x) { return esc(x[0]) + " = " + esc(x[1]); }).join(", ") : "") +
        (it.note ? '<div class="where">' + esc(it.note) + "</div>" : "") + (it.ex ? '<div class="where"><b>' + esc(it.ex.split(" = ")[0]) + "</b> " + esc(it.ex.split(" = ")[1] || "") + "</div>" : "") + "</div>" +
        '<div class="row" style="margin-top:14px;flex-wrap:nowrap"><button class="btn" data-say="' + esc(it.ms) + '">' + A.ICON.speak + 'Listen</button><button class="btn pri" id="pcNext" style="flex:1;justify-content:center">Next</button></div>';
    }
    box.innerHTML = '<div class="card">' + h + "</div>";
  }
  function finished(all) {
    var n = st.now, keys = Object.keys(st.cards), known = keys.filter(function (k) { return st.cards[k].step >= 4; }).length, run = P.streak(st.days, n.d);
    $("#v-practice").innerHTML = '<div class="card"><div class="big" style="font-size:30px">Done for today</div><p style="margin-top:0">' + (n.ids.length - n.missed.length) + " of " + n.ids.length + " right the first time. " +
      (run > 1 ? run + " days in a row. " : "") + (n.missed.length ? "The ones you missed come back tomorrow." : "They come back in a few days to check that you still know them.") + "</p>" +
      '<div class="list" style="margin:18px 0">' + n.ids.map(function (m) { var x = find(all, m); return '<div class="it"><div class="tx"><div class="ms">' + esc(x.ms) + '</div><div class="en">' + esc(x.en) + '</div></div><button class="icon" data-say="' + esc(x.ms) + '" aria-label="Listen">' + A.ICON.speak + "</button></div>"; }).join("") + "</div>" +
      '<button class="btn pri wide" id="pcMore">Practise five more</button><p class="mute" style="margin-top:16px">' + (keys.length - known) + " words in progress, " + known + " known well. Words you look up in the translator are asked first.</p></div>";
  }
  A.onShow("practice", function () { if (chosen < 0) q = null; renderPractice(); });
  $("#v-practice").addEventListener("click", function (ev) {
    var o = ev.target.closest("[data-o]"), n = st.now;
    if (o && chosen < 0) {
      chosen = +o.dataset.o;
      var ms = q.item.ms, right = chosen === q.answer;
      if (n.missed.indexOf(ms) < 0) { st.cards[ms] = P.grade(st.cards[ms], right, n.d); if (!right) n.missed.push(ms); }
      n.queue.shift(); if (!right) n.queue.push(ms);
      if (!n.queue.length && st.days.indexOf(n.d) < 0) { st.days.push(n.d); st.days = st.days.slice(-400); }
      save(); renderPractice(); $("#pcNext").focus({ preventScroll: true }); $("#pcNext").scrollIntoView({ block: "nearest" });
    } else if (ev.target.closest("#pcNext")) { chosen = -1; q = null; renderPractice(); window.scrollTo(0, 0); }
    else if (ev.target.closest("#pcMore")) { begin(n.d); renderPractice(); window.scrollTo(0, 0); }
  });

  /* ---------- Jawi ---------- */
  function renderJawi() {
    var hit = J.search($("#jwSearch").value), all = !$("#jwSearch").value.trim();
    $("#jwWords").innerHTML = hit.length ? J.groups.map(function (g) {
      var l = hit.filter(function (w) { return w.g === g; }); if (!l.length) return "";
      return '<div class="card"><p class="lbl">' + g + '</p><div class="list">' + l.map(function (w) {
        return '<div class="it" style="align-items:center"><div class="tx"><div class="ms">' + esc(w.ms) + '</div><div class="en">' + esc(w.en) + "</div>" + (all || w.jawi.indexOf(" ") > 0 ? "" : '<div class="nt">' + J.spell(w.jawi).map(function (x) { return x.name; }).join(", ") + "</div>") +
          '</div><div class="jw" lang="ms-Arab">' + w.jawi + "</div></div>";
      }).join("") + "</div></div>";
    }).join("") : '<div class="empty"><b>Not in the list yet</b>Use the letters below to sound it out, then type it in the translator.</div>';
  }
  $("#jwLetters").innerHTML = J.letters.map(function (l) {
    var z = "\u200D", f = l[3] ? [l[0] + z, z + l[0] + z, z + l[0]] : [l[0], z + l[0]];
    if (l[1] === "hamzah") f = [l[0]];
    return '<div class="' + (l[4] ? "m" : "") + '"><span class="jw">' + l[0] + '</span><span class="jw f">' + f.join("\u2003") + "</span><b>" + l[1] + "</b><small>" + esc(l[2]) + "</small></div>";
  }).join("");
  $("#jwSearch").addEventListener("input", renderJawi);
  A.onShow("jawi", renderJawi);

  A.start();
})();
