const assert = require("node:assert/strict");
const { beforeEach, afterEach, test } = require("node:test");
const assistant = require("../api/assistant");

const originalFetch = global.fetch;
const originalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY
};

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = JSON.stringify(body); return this; },
    end(body = "") { this.body = body; return this; }
  };
}

beforeEach(() => {
  process.env.SUPABASE_URL = "https://kanojofqjquyzlfqfxuz.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "publishable-test-key";
  process.env.OPENAI_API_KEY = "test-key";
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test("assistant rejects requests without an authenticated Supabase session", async () => {
  const response = createResponse();
  await assistant({ method: "POST", headers: {}, body: { message: "Conseil de couture" } }, response);
  assert.equal(response.statusCode, 401);
  assert.match(JSON.parse(response.body).message, /Reconnectez-vous/);
});

test("assistant validates the Supabase session before requesting an AI response", async () => {
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.endsWith("/auth/v1/user")) return { ok: true };
    return {
      ok: true,
      json: async () => ({
        output: [{
          type: "message",
          content: [{ type: "output_text", text: "Utilisez un point d’arrêt avant la couture." }]
        }]
      })
    };
  };
  const response = createResponse();
  await assistant({
    method: "POST",
    headers: { authorization: "Bearer user-session-token" },
    body: { message: "Comment préparer une couture ?" }
  }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { answer: "Utilisez un point d’arrêt avant la couture." });
  assert.equal(requests[0].url, "https://kanojofqjquyzlfqfxuz.supabase.co/auth/v1/user");
  assert.equal(requests[0].options.headers.Authorization, "Bearer user-session-token");
  assert.equal(requests[1].url, "https://api.openai.com/v1/responses");
  assert.equal(requests[1].options.headers.Authorization, "Bearer test-key");
  const providerRequest = JSON.parse(requests[1].options.body);
  assert.equal(providerRequest.model, "gpt-6-luna");
  assert.deepEqual(providerRequest.reasoning, { effort: "none" });
  assert.match(providerRequest.instructions, /ne peux pas consulter les comptes/);
  assert.equal(providerRequest.input, "Comment préparer une couture ?");
  assert.equal(providerRequest.max_output_tokens, 500);
  assert.equal(providerRequest.store, false);
  assert.match(response.headers["cache-control"], /no-store/);
});

test("assistant rejects expired Supabase sessions without contacting OpenAI", async () => {
  const requestedUrls = [];
  global.fetch = async (url) => {
    requestedUrls.push(url);
    return { ok: false, status: 401 };
  };
  const response = createResponse();
  await assistant({
    method: "POST",
    headers: { authorization: "Bearer expired-token" },
    body: { message: "Conseil" }
  }, response);
  assert.equal(response.statusCode, 401);
  assert.deepEqual(requestedUrls, ["https://kanojofqjquyzlfqfxuz.supabase.co/auth/v1/user"]);
});

test("assistant reports an unset OpenAI key without calling the provider", async () => {
  delete process.env.OPENAI_API_KEY;
  global.fetch = async () => ({ ok: true });
  const response = createResponse();
  await assistant({
    method: "POST",
    headers: { authorization: "Bearer user-session-token" },
    body: { message: "Aide" }
  }, response);
  assert.equal(response.statusCode, 503);
  assert.match(JSON.parse(response.body).message, /OPENAI_API_KEY/);
});

test("assistant rejects empty or oversized prompts", async () => {
  global.fetch = async () => { throw new Error("must not reach external services"); };
  const empty = createResponse();
  await assistant({ method: "POST", headers: {}, body: { message: " " } }, empty);
  assert.equal(empty.statusCode, 400);

  const tooLong = createResponse();
  await assistant({ method: "POST", headers: {}, body: { message: "x".repeat(1201) } }, tooLong);
  assert.equal(tooLong.statusCode, 400);
});
