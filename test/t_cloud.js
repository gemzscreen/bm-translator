/* cloud.js: sign-in, renewing the sign-in, team words and AI requests against a pretend server. No network. */
const assert = require("node:assert/strict"), { make, CONFIG } = require("../cloud.js");
let n = 0; const ok = (m) => { n++; console.log("ok ", m); };
function rig(routes, session) {
  const mem = { session: session || null }, seen = []; let t = 1e12;
  const c = make({ url: "https://db.test", key: "pub", now: () => t, store: { get: (k, d) => (mem[k] == null ? d : mem[k]), set: (k, v) => { mem[k] = v; } },
    fetch: async (u, o) => { const p = u.replace("https://db.test", ""); seen.push({ p, h: o.headers, b: JSON.parse(o.body) }); const r = routes(p, o, seen); if (r instanceof Error) throw r; return new Response(typeof r[1] === "string" ? r[1] : JSON.stringify(r[1]), { status: r[0] }); } });
  return { c, mem, seen, tick: (ms) => { t += ms; } };
}
const tok = (a, r) => ({ access_token: a, refresh_token: r, expires_in: 3600, user: { email: "a@b.test" } }), live = { access: "A1", refresh: "R1", exp: 1e12 + 3e6, email: "a@b.test" };
const bad = async (p, re, code) => { await assert.rejects(p, (e) => re.test(e.message) && (code === undefined || e.code === code)); };
(async () => {
  assert.ok(/^sb_publishable_/.test(CONFIG.key)); assert.ok(require("fs").readFileSync(__dirname + "/../index.html", "utf8").includes(CONFIG.url + ";")); ok("only the public key, and the security policy allows the address");
  { const { c, mem, seen } = rig(() => [200, tok("A1", "R1")]); await c.signIn("a@b.test", "pw"); assert.equal(c.session().access, "A1"); assert.ok(!JSON.stringify(mem).includes("pw")); assert.equal(seen[0].p, "/auth/v1/token?grant_type=password"); ok("sign in; the password is not kept"); }
  { const { c } = rig(() => [400, { error_code: "invalid_credentials" }]); await bad(c.signIn("a", "b"), /not right/); assert.equal(c.session(), null); ok("wrong password"); }
  { const { c, seen } = rig(() => [200, []]); await bad(c.list(), /Sign in first/, "auth"); assert.equal(seen.length, 0); ok("not signed in: nothing is sent"); }
  { const { c, seen, tick } = rig((p) => p.includes("refresh") ? [200, tok("A2", "R2")] : [200, { words: [] }], live); tick(3e6); await Promise.all([c.list(), c.list()]);
    assert.equal(seen.filter((s) => s.p.includes("refresh")).length, 1); assert.equal(seen.at(-1).h.authorization, "Bearer A2"); assert.equal(c.session().refresh, "R2"); ok("an old sign-in is renewed once, also for two requests together"); }
  { const { c } = rig((p) => p.includes("refresh") ? [400, { error_code: "refresh_token_not_found" }] : [401, {}], live); await bad(c.list(), /Sign in again/, "auth"); assert.equal(c.session(), null); ok("an ended sign-in signs out"); }
  { const { c, tick } = rig(() => new TypeError("Failed to fetch"), live); tick(4e6); await bad(c.list(), /No connection/, "net"); assert.ok(c.session()); ok("no data: stays signed in"); }
  { const { c } = rig(() => [503, "<html>"], { ...live, exp: 0 }); await bad(c.list(), /busy/, "net"); assert.ok(c.session()); ok("server trouble: stays signed in"); }
  { const { c, seen } = rig(() => [200, { id: 7, ms: "x", en: "y" }], live); await c.save({ ms: "x", en: "y" }); await c.remove(7); assert.deepEqual(seen.map((s) => [s.p, s.b]), [["/rest/v1/rpc/crm_bmsave", { p: { ms: "x", en: "y" } }], ["/rest/v1/rpc/crm_bmdel", { p: { id: 7 } }]]); ok("save and remove a team word"); }
  { const { c } = rig(() => [400, { message: "The team list already has x = y" }], live); await bad(c.save({}), /already has/); ok("the database's reason is shown"); }
  { const { c } = rig(() => [400, { message: "AUTH: This account has no access" }], live); await bad(c.list(), /^This account/, "auth"); ok("switched-off account"); }
  { const { c } = rig(() => [404, { message: "Could not find the function" }], live); await bad(c.list(), /not switched on yet/, "off"); await bad(c.translate("a", "ms-en"), /not switched on yet/, "off"); ok("before the online part is live"); }
  { const { c, seen } = rig(() => [200, { translation: "Slow", left: 3 }], live); assert.equal((await c.translate("Perlahan", "ms-en")).translation, "Slow"); assert.deepEqual(seen[0].b, { text: "Perlahan", dir: "ms-en" }); assert.equal(seen[0].h.authorization, "Bearer A1"); ok("AI translation"); }
  { const { c } = rig(() => [429, { error: "You have used all 40 AI translations for today" }], live); await bad(c.translate("a", "ms-en"), /used all 40/); ok("AI limit message"); }
  { const { c, seen } = rig(() => new TypeError("x"), live); await c.signOut(); assert.equal(c.session(), null); assert.equal(seen[0].p, "/auth/v1/logout?scope=local"); ok("sign out works without data"); }
  console.log(n + " checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
