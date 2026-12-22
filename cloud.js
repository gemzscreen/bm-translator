/* BM Translator - the optional online account (no screen code): sign-in, shared team words and AI translation.
   Same accounts as QS CRM (Supabase). The key below is the public one; what a person may do is decided by the database.
   Nothing is sent unless the person signs in. */
(function (root) {
  "use strict";
  var CONFIG = { url: "https://pasqkzohnecptbhzznxm.supabase.co", key: "sb_publishable_i7DPeYESDvYNJMqzXoXqVg_PSUka53m" };

  function fail(message, code) { var e = new Error(message); e.code = code || ""; return e; }
  /* o: {fetch, store: {get, set}, url, key, now} */
  function make(o) {
    var url = o.url || CONFIG.url, key = o.key || CONFIG.key, now = o.now || Date.now, busy = null;
    function session() { var s = o.store.get("session", null); return s && s.refresh ? s : null; }
    function keep(j) { var s = { access: j.access_token, refresh: j.refresh_token, exp: now() + (j.expires_in || 3600) * 1000, email: (j.user && j.user.email) || (session() || {}).email || "" }; o.store.set("session", s); return s; }
    function call(path, body, token, wait) {
      var stop = typeof AbortController === "function" ? new AbortController() : null, t = stop && setTimeout(function () { stop.abort(); }, wait || 20000);
      var h = { apikey: key, "content-type": "application/json" }; if (token) h.authorization = "Bearer " + token;
      return o.fetch(url + path, { method: "POST", headers: h, body: JSON.stringify(body), signal: stop ? stop.signal : undefined }).then(function (r) {
        return r.text().then(function (x) { var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) { /* not JSON */ } return { ok: r.ok, status: r.status, j: j || {} }; });
      }, function () { throw fail(stop && stop.signal.aborted ? "That took too long. Try again." : "No connection to the team service. Check your data and try again.", "net"); })
        .then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e.code ? e : fail("No connection to the team service. Check your data and try again.", "net"); });
    }
    function out(message) { o.store.set("session", null); return fail(message || "Sign in again.", "auth"); }
    function token(force) {
      var s = session(); if (!s) return Promise.reject(fail("Sign in first.", "auth"));
      if (!force && s.exp - now() > 60000) return Promise.resolve(s.access);
      if (!busy) busy = call("/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh }).then(function (r) {
        if (r.ok && r.j.access_token) { if (!session()) throw fail("Sign in first.", "auth"); return keep(r.j).access; }
        if (r.status >= 400 && r.status < 500 && r.status !== 429) throw out();
        throw fail("The team service is busy. Try again.", "net");
      }).then(function (t) { busy = null; return t; }, function (e) { busy = null; throw e; });
      return busy;
    }
    function ask(path, body, wait, again) {
      return token(again).then(function (t) { return call(path, body, t, wait); }).then(function (r) { return r.status === 401 && !again ? ask(path, body, wait, true) : r; });
    }
    function rpc(fn, p) {
      return ask("/rest/v1/rpc/" + fn, { p: p || {} }).then(function (r) {
        if (r.ok) return r.j;
        var m = String(r.j.message || "");
        if (r.status === 401) throw out();
        if (m.indexOf("AUTH: ") === 0) throw fail(m.slice(6), "auth");
        if (r.status === 404) throw fail("Team words are not switched on yet.", "off");
        throw fail(r.status < 500 && m ? m : "The team service did not answer. Try again.", "");
      });
    }
    return {
      session: session,
      signIn: function (email, password) {
        return call("/auth/v1/token?grant_type=password", { email: email, password: password }).then(function (r) {
          if (r.ok && r.j.access_token) return keep(r.j);
          if (r.status === 429) throw fail("Too many tries. Wait a minute and try again.");
          if (r.status >= 400 && r.status < 500) throw fail("The email or password is not right.");
          throw fail("The team service did not answer. Try again.");
        });
      },
      signOut: function () {
        var s = session(); o.store.set("session", null);
        return s ? call("/auth/v1/logout?scope=local", {}, s.access).then(function () {}, function () {}) : Promise.resolve();
      },
      list: function () { return rpc("crm_bmlist"); },
      save: function (w) { return rpc("crm_bmsave", w); },
      remove: function (id) { return rpc("crm_bmdel", { id: id }); },
      translate: function (text, dir) {
        return ask("/functions/v1/bm-translate", { text: text, dir: dir }, 150000).then(function (r) {
          if (r.ok && typeof r.j.translation === "string") return r.j;
          if (r.status === 404) throw fail("AI translation is not switched on yet.", "off");
          throw fail(r.j.error || "The AI did not answer. Try again.", r.status === 401 ? "auth" : "");
        });
      }
    };
  }
  root.BMCloud = { make: make, CONFIG: CONFIG };
  if (typeof module !== "undefined" && module.exports) module.exports = root.BMCloud;
})(typeof window !== "undefined" ? window : globalThis);
