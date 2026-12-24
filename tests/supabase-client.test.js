const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

async function createClientWithStorage(localStorage) {
  let options;
  const window = {
    localStorage,
    supabase: {
      createClient(url, key, clientOptions) {
        options = { url, key, clientOptions };
        return { auth: { getSession: async () => ({ data: { session: null }, error: null }) } };
      }
    },
    dispatchEvent() {}
  };
  const context = {
    window,
    CustomEvent: class CustomEvent {
      constructor(name, init) { this.name = name; this.detail = init?.detail; }
    },
    console
  };
  const source = fs.readFileSync(path.join(__dirname, "../supabase-client.js"), "utf8");
  vm.runInNewContext(source, context);
  await window.supabaseReady;
  return { window, options };
}

test("Supabase client keeps the expected project and explicitly enables PKCE session detection", async () => {
  const persisted = new Map();
  const { options } = await createClientWithStorage({
    getItem: (key) => persisted.get(key) ?? null,
    setItem: (key, value) => persisted.set(key, value),
    removeItem: (key) => persisted.delete(key)
  });
  assert.equal(options.url, "https://kanojofqjquyzlfqfxuz.supabase.co");
  assert.match(options.key, /^sb_publishable_/);
  assert.equal(options.clientOptions.auth.flowType, "pkce");
  assert.equal(options.clientOptions.auth.detectSessionInUrl, true);
  assert.equal(options.clientOptions.auth.persistSession, true);
});

test("Supabase auth storage falls back to memory when mobile storage access throws", async () => {
  const { options } = await createClientWithStorage({
    getItem() { throw new Error("storage blocked"); },
    setItem() { throw new Error("storage blocked"); },
    removeItem() { throw new Error("storage blocked"); }
  });
  const storage = options.clientOptions.auth.storage;
  storage.setItem("sb-session", "session-value");
  assert.equal(storage.getItem("sb-session"), "session-value");
  storage.removeItem("sb-session");
  assert.equal(storage.getItem("sb-session"), null);
});
