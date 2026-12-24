const assert = require("node:assert/strict");
const { beforeEach, afterEach, test } = require("node:test");
const dashboard = require("../api/dashboard");
const syncSession = require("../api/session");
const tracking = require("../api/tracking");
const authStatus = require("../api/auth-status");
const authConfig = require("../api/_supabase-config");

const originalFetch = global.fetch;
const originalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL: process.env.VERCEL
};

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    send(body) { this.body = body; return this; },
    json(body) { this.body = JSON.stringify(body); return this; },
    end(body = "") { this.body = body; return this; },
    writeHead(code, headers = {}) {
      this.statusCode = code;
      Object.entries(headers).forEach(([name, value]) => this.setHeader(name, value));
    }
  };
}

beforeEach(() => {
  process.env.SUPABASE_URL = "https://kanojofqjquyzlfqfxuz.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "publishable-test-key";
  process.env.VERCEL_ENV = "production";
  process.env.VERCEL = "1";
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test("dashboard redirects when the server session cookie is absent", async () => {
  const response = createResponse();
  global.fetch = async () => { throw new Error("must not validate absent token"); };
  await dashboard({ method: "GET", headers: {} }, response);
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location, "/");
});

test("dashboard serves HTML only after Supabase accepts the access token", async () => {
  let request;
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true };
  };
  const response = createResponse();
  await dashboard({
    method: "GET",
    headers: { cookie: "other=1; sc_access_token=valid-token" }
  }, response);
  assert.equal(request.url, "https://kanojofqjquyzlfqfxuz.supabase.co/auth/v1/user");
  assert.equal(request.options.headers.Authorization, "Bearer valid-token");
  assert.equal(response.statusCode, 200);
  assert.match(response.headers["content-type"], /text\/html/);
  assert.match(response.body, /SmartCouture/);
  assert.match(response.headers["cache-control"], /no-store/);
});

test("dashboard rejects a token Supabase does not recognize", async () => {
  global.fetch = async () => ({ ok: false, status: 401 });
  const response = createResponse();
  await dashboard({
    method: "GET",
    headers: { cookie: "sc_access_token=expired-token" }
  }, response);
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location, "/");
});

test("session endpoint validates the token and sets an HttpOnly cookie", async () => {
  let request;
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true };
  };
  const response = createResponse();
  await syncSession({ method: "POST", body: { access_token: "valid-token" } }, response);
  assert.equal(request.options.headers.Authorization, "Bearer valid-token");
  assert.match(response.headers["set-cookie"], /HttpOnly/);
  assert.match(response.headers["set-cookie"], /Secure/);
  assert.match(response.headers["set-cookie"], /sc_access_token=valid-token/);
  assert.match(response.headers["set-cookie"], /Max-Age=3600/);
  assert.equal(response.statusCode, 204);
});

test("session endpoint rejects invalid tokens and clears on logout", async () => {
  global.fetch = async () => ({ ok: false, status: 401 });
  const invalid = createResponse();
  await syncSession({ method: "POST", body: { access_token: "invalid-token" } }, invalid);
  assert.equal(invalid.statusCode, 401);

  const cleared = createResponse();
  await syncSession({ method: "POST", body: { access_token: null } }, cleared);
  assert.equal(cleared.statusCode, 204);
  assert.match(cleared.headers["set-cookie"], /Max-Age=0/);
  assert.match(cleared.headers["set-cookie"], /HttpOnly/);
});

test("Supabase gateway fails closed when deployment credentials are missing", async () => {
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  const response = createResponse();
  await syncSession({ method: "POST", body: { access_token: "valid-token" } }, response);
  assert.equal(response.statusCode, 503);
  assert.deepEqual(JSON.parse(response.body).missing, ["SUPABASE_PUBLISHABLE_KEY"]);
});

test("auth status validates Vercel variables and the Supabase Auth endpoint", async () => {
  let request;
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true };
  };
  const response = createResponse();
  await authStatus({ method: "GET" }, response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), {
    configured: true,
    project: "kanojofqjquyzlfqfxuz.supabase.co"
  });
  assert.equal(request.url, "https://kanojofqjquyzlfqfxuz.supabase.co/auth/v1/settings");
  assert.equal(request.options.headers.apikey, "publishable-test-key");
});

test("auth status identifies a missing Vercel key without exposing its value", async () => {
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  const response = createResponse();
  await authStatus({ method: "GET" }, response);
  assert.equal(response.statusCode, 503);
  assert.deepEqual(JSON.parse(response.body), {
    configured: false,
    missing: ["SUPABASE_PUBLISHABLE_KEY"]
  });
});

test("server refuses a URL pointing to a different Supabase project", async () => {
  process.env.SUPABASE_URL = "https://wrong-project.supabase.co";
  const config = authConfig.getSupabaseConfig();
  assert.equal(config.ok, false);
  assert.match(config.problem, /ne correspond pas/);
});

test("public tracking rejects malformed capability tokens before querying Supabase", async () => {
  const response = createResponse();
  global.fetch = async () => { throw new Error("must not query malformed token"); };
  await tracking({ method: "GET", url: "/api/tracking?token=trk_123", headers: { host: "localhost" } }, response);
  assert.equal(response.statusCode, 404);
});

test("public tracking returns only the safe tracking result from its RPC", async () => {
  let request;
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => [{ order_id: "CMD-1", status: "En confection", total: 100, remaining: 40 }] };
  };
  const token = "trk_123e4567-e89b-42d3-a456-426614174000";
  const response = createResponse();
  await tracking({ method: "GET", url: `/api/tracking?token=${token}`, headers: { host: "localhost" } }, response);
  assert.equal(request.url, "https://kanojofqjquyzlfqfxuz.supabase.co/rest/v1/rpc/get_public_order_tracking");
  assert.deepEqual(JSON.parse(request.options.body), { p_token: token });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { order_id: "CMD-1", status: "En confection", total: 100, remaining: 40 });
});
