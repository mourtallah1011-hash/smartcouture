const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const serviceWorkerSource = fs.readFileSync(path.join(__dirname, "../service-worker.js"), "utf8");

function createServiceWorker() {
  const listeners = {};
  const cachedPaths = new Set();
  let fetchCount = 0;
  const cache = {
    async addAll(paths) {
      paths.forEach((asset) => cachedPaths.add(asset));
    },
    async match(request) {
      return cachedPaths.has(new URL(request.url).pathname) ? { source: "cache" } : undefined;
    },
    async put(request) {
      cachedPaths.add(new URL(request.url).pathname);
    }
  };
  const context = {
    URL,
    Promise,
    caches: {
      open: async () => cache,
      keys: async () => [],
      delete: async () => true
    },
    fetch: async () => {
      fetchCount += 1;
      return { ok: true, type: "basic", clone() { return this; } };
    },
    self: {
      location: { origin: "https://smartcouture.test" },
      addEventListener: (type, listener) => { listeners[type] = listener; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} }
    }
  };
  vm.runInNewContext(serviceWorkerSource, context);
  return { listeners, cachedPaths, getFetchCount: () => fetchCount };
}

test("PWA manifest references real raster icons at installable sizes", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "../manifest.webmanifest"), "utf8"));
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((entry) => entry.sizes === `${size}x${size}` && entry.purpose === "any");
    assert.ok(icon, `missing ${size}x${size} app icon`);
    const image = fs.readFileSync(path.join(__dirname, "..", icon.src));
    assert.equal(image.toString("ascii", 1, 4), "PNG");
    assert.equal(image.readUInt32BE(16), size);
    assert.equal(image.readUInt32BE(20), size);
  }
});

test("login and dashboard publish install metadata and register the root worker", () => {
  for (const file of ["index.html", "dashboard.html"]) {
    const html = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
    assert.match(html, /rel="apple-touch-icon" href="\/icons\/icon-180\.png"/);
    assert.match(html, /src="\/pwa\.js"/);
  }
});

test("service worker caches only its static allowlist and bypasses private requests", async () => {
  const { listeners, cachedPaths, getFetchCount } = createServiceWorker();
  let installTask;
  listeners.install({ waitUntil: (task) => { installTask = task; } });
  await installTask;
  assert.ok(cachedPaths.has("/index.html"));
  assert.ok(cachedPaths.has("/icons/icon-192.png"));
  assert.ok([...cachedPaths].every((asset) => !asset.startsWith("/api/")));

  for (const url of [
    "https://smartcouture.test/api/dashboard",
    "https://smartcouture.test/dashboard",
    "https://smartcouture.test/api/session",
    "https://smartcouture.test/tracking?token=private",
    "https://smartcouture.test/?access_token=private"
  ]) {
    let intercepted = false;
    listeners.fetch({
      request: { url, method: "GET" },
      respondWith() { intercepted = true; }
    });
    assert.equal(intercepted, false, `${url} must stay network-only`);
  }

  let staticResponse;
  listeners.fetch({
    request: { url: "https://smartcouture.test/auth.js", method: "GET" },
    respondWith: (response) => { staticResponse = response; }
  });
  assert.equal((await staticResponse).ok, true);
  assert.equal(getFetchCount(), 1);
  assert.ok(cachedPaths.has("/auth.js"));
});
