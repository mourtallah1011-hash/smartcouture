const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const authSource = fs.readFileSync(path.join(__dirname, "../auth.js"), "utf8");

function fakeElement() {
  const classes = new Set();
  return {
    dataset: {},
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle(name, enabled) {
        if (enabled) classes.add(name);
        else classes.delete(name);
      },
      contains: (name) => classes.has(name)
    },
    addEventListener() {},
    querySelector() { return fakeElement(); },
    querySelectorAll() { return []; },
    setAttribute() {},
    getAttribute() { return ""; },
    appendChild() {},
    remove() { this.removed = true; },
    containsClass: (name) => classes.has(name)
  };
}

async function bootAuth(session) {
  const overlay = fakeElement();
  const splash = fakeElement();
  const redirects = [];
  const location = {
    hash: "",
    search: "",
    replace: (url) => redirects.push(url),
    assign: (url) => redirects.push(url)
  };
  const windowObject = {
    SMARTCOUTURE_LOGIN_PAGE: true,
    location,
    supabaseReady: Promise.resolve({
      auth: {
        getSession: async () => ({ data: { session }, error: null }),
        onAuthStateChange() {}
      }
    }),
    SmartCoutureAuthErrors: { redirectUrl: () => "https://smartcouture.test/" }
  };
  const document = {
    body: { appendChild() {} },
    createElement: () => Object.assign(fakeElement(), { firstElementChild: fakeElement() }),
    getElementById: (id) => id === "scAuthOverlay" ? overlay : id === "scStartupScreen" ? splash : fakeElement()
  };
  const context = {
    window: windowObject,
    document,
    console: { error() {}, warn() {} },
    fetch: async (url) => url === "/api/auth-status"
      ? { json: async () => ({ configured: true }) }
      : { ok: true, status: 204 },
    setTimeout,
    clearTimeout,
    URLSearchParams
  };
  vm.runInNewContext(authSource, context, { filename: "auth.js" });
  await windowObject.SmartCoutureAuthReady;
  return { overlay, splash, redirects };
}

test("valid restored sessions go straight to the dashboard without opening login", async () => {
  const result = await bootAuth({ access_token: "valid-session", user: { id: "user-1" } });
  assert.deepEqual(result.redirects, ["/dashboard"]);
  assert.equal(result.overlay.containsClass("is-open"), false);
  assert.equal(result.splash.removed, undefined);
});

test("login is revealed only after an empty session is checked and the splash completes", async () => {
  const result = await bootAuth(null);
  assert.deepEqual(result.redirects, []);
  assert.equal(result.overlay.containsClass("is-open"), true);
  assert.equal(result.splash.removed, true);
});
