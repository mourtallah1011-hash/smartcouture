const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const authSource = fs.readFileSync(path.join(__dirname, "../auth.js"), "utf8");

function element() {
  const classes = new Set();
  return {
    dataset: {},
    classList: { add: (n) => classes.add(n), remove: (n) => classes.delete(n), toggle() {}, contains: (n) => classes.has(n) },
    addEventListener() {}, querySelector() { return element(); }, querySelectorAll() { return []; },
    setAttribute() {}, appendChild() {}, remove() { this.removed = true; }
  };
}

test("a rejected server session keeps a usable login form and does not redirect", async () => {
  const overlay = element();
  const redirects = [];
  const windowObject = {
    SMARTCOUTURE_LOGIN_PAGE: true,
    location: { hash: "", search: "", replace: (u) => redirects.push(u), assign: (u) => redirects.push(u) },
    supabaseReady: Promise.resolve({ auth: {
      getSession: async () => ({ data: { session: { access_token: "stale", user: { id: "u" } } }, error: null }),
      onAuthStateChange() {}
    } }),
    SmartCoutureAuthErrors: { redirectUrl: () => "https://smartcouture.test/" }
  };
  vm.runInNewContext(authSource, {
    window: windowObject,
    document: {
      body: { appendChild() {} },
      createElement: () => Object.assign(element(), { firstElementChild: element() }),
      getElementById: (id) => id === "scAuthOverlay" ? overlay : element()
    },
    console: { error() {}, warn() {} },
    fetch: async (url) => url === "/api/auth-status"
      ? { json: async () => ({ configured: true }) }
      : { ok: false, status: 401, json: async () => ({}) },
    setTimeout, clearTimeout, URLSearchParams
  });
  await windowObject.SmartCoutureAuthReady;
  assert.deepEqual(redirects, []);
  assert.equal(overlay.classList.contains("is-open"), true);
  assert.equal(typeof windowObject.SmartCoutureAuthUI.adapter?.login, "function");
});
