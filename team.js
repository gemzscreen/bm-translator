/* BM Translator - screens for the optional account: sign in, team words, AI translation (uses BMApp from app.js and cloud.js) */
(function () {
  "use strict";
  var AI_ON = false;                       // AI translation is paused (cost). To bring it back: see "AI translation" in README.md
  var A = window.BMApp; if (!A) return;      // blocked inside a frame
  var $ = function (s) { return document.querySelector(s); }, esc = A.esc, norm = BMEngine.norm;
  var cloud = window.BMCloud.make({ fetch: window.fetch.bind(window), store: A.store });
  var state = Object.assign({ words: [], me: null, ai: null, at: 0 }, A.store.get("team", {}));
  var editing = null, arm = null, done = {}, running = "", note = "";

  function keep() { A.store.set("team", state); A.setTeam(state.words); }
  function wipe() { state = { words: [], me: null, ai: null, at: 0 }; done = {}; keep(); }
  function trouble(e) {                    // signed out by the server: the team list leaves the phone too
    if (e.code === "auth" && !cloud.session()) { wipe(); }
    return e.message || "Something went wrong. Try again.";
  }
  function sync() {
    return cloud.list().then(function (r) {
      if (!cloud.session()) return;
      state = { words: r.words || [], me: r.me, ai: r.ai, at: Date.now() }; note = ""; keep();
    }, function (e) {
      if (e.code === "auth" && cloud.session()) { cloud.signOut(); wipe(); }     // the account was switched off
      note = trouble(e);
    }).then(function () { render(); aiCard(); });
  }

  /* ---------- team words page ---------- */
  function render() {
    var on = !!cloud.session();
    $("#tmIn").classList.toggle("hide", on); $("#tmOn").classList.toggle("hide", !on);
    $("#tmNote").textContent = note; $("#tmNote").classList.toggle("hide", !note);
    if (!on) return;
    $("#tmWho").textContent = (state.me && state.me.name) || cloud.session().email;
    $("#tmLimit").textContent = AI_ON && state.ai ? state.ai.used + " of " + state.ai.per_day + " AI translations used today." : "";
    $("#tmCount").textContent = state.words.length;
    var q = norm($("#tmSearch").value), list = state.words.filter(function (w) { return !q || norm(w.ms + " " + w.en + " " + w.note).indexOf(q) >= 0; });
    $("#tmList").innerHTML = list.length ? list.map(function (w) {
      return '<div class="it"><div class="tx"><div class="ms">' + esc(w.ms) + '</div><div class="en">' + esc(w.en) + "</div>" + (w.note ? '<div class="where">' + esc(w.note) + "</div>" : "") +
        '<div><span class="tag">Added by ' + esc(w.by || "someone who left") + '</span></div></div><div class="acts"><button class="icon" data-say="' + esc(w.ms) + '" aria-label="Listen">' + A.ICON.speak + "</button>" +
        (w.edit ? '<button class="icon" data-tedit="' + w.id + '" aria-label="Edit">' + A.ICON.edit + '</button><button class="icon" data-tdel="' + w.id + '" aria-label="Delete">' + A.ICON.del + "</button>" : "") + "</div></div>";
    }).join("") : '<div class="empty"><b>' + (q ? "Nothing found" : "No team words yet") + "</b>" + (q ? "Try another word." : "Add the first one above. Everyone who signs in gets it, also without data.") + "</div>";
    var have = {}; state.words.forEach(function (w) { have[norm(w.ms) + "|" + norm(w.en)] = 1; });
    var own = A.mine().filter(function (m) { return !have[norm(m.ms) + "|" + norm(m.en)]; });
    $("#tmMine").classList.toggle("hide", !own.length);
    $("#tmMineList").innerHTML = own.slice(0, 50).map(function (m) {
      return '<div class="it"><div class="tx"><div class="ms">' + esc(m.ms) + '</div><div class="en">' + esc(m.en) + '</div></div><button class="btn sm" data-share="' + esc(m.id) + '">' + A.ICON.plus + "Add</button></div>";
    }).join("");
  }
  function form(w) {
    editing = w ? w.id : null;
    $("#tmFormTitle").textContent = w ? "Change a team word" : "Add a word for the team";
    $("#tMs").value = w ? w.ms : ""; $("#tEn").value = w ? w.en : ""; $("#tNote").value = w ? w.note : "";
    $("#tCancel").classList.toggle("hide", !w); $("#tSave").textContent = w ? "Save changes" : "Add to team words";
  }
  function send(btn, w, ok) {
    btn.disabled = true;
    return cloud.save(w).then(function (r) {
      state.words = state.words.filter(function (x) { return x.id !== r.id; }).concat(r).sort(function (a, b) { return a.ms.toLowerCase() < b.ms.toLowerCase() ? -1 : 1; });
      keep(); if (ok) ok(); render(); A.toast("Saved for the team");
    }).catch(function (e) { A.toast(trouble(e), 3500); if (!cloud.session()) render(); }).then(function () { btn.disabled = false; });
  }
  $("#tmForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var b = $("#tmGo"), email = $("#tmEmail").value.trim(), pw = $("#tmPw").value;
    if (!email || !pw) { A.toast("Type your email and password"); return; }
    b.disabled = true; b.textContent = "Signing in...";
    cloud.signIn(email, pw).then(function () { note = ""; $("#tmPw").value = ""; return sync(); }, function (e) { note = e.message; render(); })
      .then(function () { b.disabled = false; b.textContent = "Sign in"; });
  });
  $("#tmOut").addEventListener("click", function () { cloud.signOut(); wipe(); note = ""; form(null); render(); aiCard(); A.toast("Signed out. The team words are off this phone."); });
  $("#tmWord").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var w = { ms: $("#tMs").value.trim(), en: $("#tEn").value.trim(), note: $("#tNote").value.trim() };
    if (!w.ms || !w.en) { A.toast("Fill in both Malay and English"); return; }
    if (editing) { var old = state.words.find(function (x) { return x.id === editing; }); w.id = editing; w.example = old ? old.example : ""; }
    send($("#tSave"), w, function () { form(null); });
  });
  $("#tCancel").addEventListener("click", function () { form(null); });
  $("#tmSearch").addEventListener("input", render);
  $("#v-team").addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-say],[data-tedit],[data-tdel],[data-share]"); if (!t) return;
    var byId = function (id) { return state.words.find(function (x) { return String(x.id) === id; }); };
    if (t.dataset.say != null) A.speak(t.dataset.say.split(/\s*\/\s*/)[0], "ms");
    else if (t.dataset.tedit) { form(byId(t.dataset.tedit)); $("#tmFormTitle").scrollIntoView({ block: "center" }); }
    else if (t.dataset.share) { var m = A.mine().find(function (x) { return x.id === t.dataset.share; }); if (m) send(t, { ms: m.ms, en: m.en, note: m.note || "" }); }
    else {
      if (arm !== t.dataset.tdel) { arm = t.dataset.tdel; A.toast("Tap delete again to remove it for everyone"); setTimeout(function () { arm = null; }, 3000); return; }
      arm = null; t.disabled = true; var id = +t.dataset.tdel;
      cloud.remove(id).then(function () { state.words = state.words.filter(function (x) { return x.id !== id; }); if (editing === id) form(null); keep(); render(); A.toast("Removed from team words"); })
        .catch(function (e) { t.disabled = false; A.toast(trouble(e), 3500); if (!cloud.session()) render(); });
    }
  });
  A.onShow("team", function () { render(); if (cloud.session() && navigator.onLine) sync(); });

  /* ---------- AI translation, inside the translate screen ---------- */
  function k(t) { return t.dir + "|" + t.text; }
  function result(r, t) {
    var h = '<div class="row" style="align-items:flex-start;flex-wrap:nowrap"><div class="rough" style="flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere' + (r.translation.length > 120 ? ";font-size:17px;font-weight:600;line-height:1.5" : "") + '">' + esc(r.translation) + "</div>" +
      '<button class="icon" data-copy="' + esc(r.translation) + '" aria-label="Copy">' + A.ICON.copy + "</button></div>";
    if (r.unsure) h += '<div class="warn" style="margin-top:10px">Not sure: ' + esc(r.unsure) + "</div>";
    if (t.dir === "en-ms" && r.translation.length <= 240) h += A.sayShow(r.translation, t.text);
    if (r.summary) h += '<p class="lbl" style="margin-top:18px">In short</p><div>' + esc(r.summary) + "</div>";
    if ((r.actions || []).length) h += '<p class="lbl" style="margin-top:18px">What you need to do</p><ul style="margin:0;padding-left:20px">' + r.actions.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if ((r.terms || []).length) h += '<p class="lbl" style="margin-top:18px">Formal words</p><div class="list">' + r.terms.map(function (x) {
      return '<div class="it"><div class="tx"><div class="ms">' + esc(x.ms) + '</div><div class="en">' + esc(x.meaning) + '</div></div><button class="icon" data-say="' + esc(x.ms) + '" aria-label="Listen">' + A.ICON.speak + "</button></div>";
    }).join("") + "</div>";
    return h + '<p class="mute" style="margin:10px 0 0">AI translation. Check contract wording with a Malay speaker.' + (r.left != null ? " " + r.left + " left today." : "") + "</p>";
  }
  function aiCard(err) {
    var box = $("#aiCard"), t = A.current(); if (!box) return;
    if (!AI_ON || !t.text || t.solo) { box.innerHTML = ""; return; }
    if (!cloud.session()) {
      box.innerHTML = t.text.length < 60 ? "" : '<div class="card"><p class="lbl">Letter or long message?</p><p style="margin:0 0 10px">Sign in with your QS CRM account for a full AI translation that also says what you need to do.</p><button class="btn" data-team="1">Sign in</button></div>';
      return;
    }
    var r = done[k(t)], max = state.ai ? state.ai.max_chars : 8000, wait = running === k(t);
    box.innerHTML = '<div class="card" aria-live="polite"><p class="lbl">Full translation</p>' + (r ? result(r, t) :
      '<button class="btn pri" data-ai="1"' + (running || !navigator.onLine || t.text.length > max ? " disabled" : "") + ">" + (wait ? "Translating..." : "Translate with AI") + "</button>" +
      '<p class="mute" style="margin:8px 0 0">' + (t.text.length > max ? "That text is too long: up to " + max.toLocaleString("en") + " characters at a time." : !navigator.onLine ? "Needs data." : wait ? "A letter can take up to a minute." : "The text is sent to Anthropic's Claude. Do not send confidential prices or personal details.") + "</p>" +
      (typeof err === "string" && err ? '<div class="warn" style="margin-top:8px" role="alert">' + esc(err) + "</div>" : "")) + "</div>";
  }
  $("#result").addEventListener("click", function (ev) {
    if (ev.target.closest("[data-team]")) { A.openPage("team"); return; }
    if (!ev.target.closest("[data-ai]") || running) return;
    var t = A.current(), id = k(t); running = id; aiCard();
    cloud.translate(t.text, t.dir).then(function (r) {
      if (!cloud.session()) return "";
      done[id] = r; var all = Object.keys(done); if (all.length > 20) delete done[all[0]];
      if (state.ai && r.left != null) state.ai.used = state.ai.per_day - r.left;
      A.remember(t.text, r.translation);
      return "";
    }, trouble).then(function (e) { running = ""; aiCard(k(A.current()) === id ? e : ""); });
  });
  A.onResult(aiCard);
  window.addEventListener("online", function () { aiCard(); }); window.addEventListener("offline", function () { aiCard(); });

  A.setTeam(cloud.session() ? state.words : []);
  if (cloud.session() && navigator.onLine && Date.now() - state.at > 600000) sync(); else aiCard();
  window.BMTeam = { sync: sync };
})();
