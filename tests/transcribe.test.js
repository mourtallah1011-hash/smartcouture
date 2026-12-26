const assert = require("node:assert/strict");
const { beforeEach, afterEach, test } = require("node:test");
const transcribe = require("../api/transcribe");

const originalFetch = global.fetch;
const originalEnv = { ...process.env };

function createResponse() {
  return {
    headers: {}, statusCode: 200, body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = JSON.stringify(body); return this; },
    end(body = "") { this.body = body; return this; }
  };
}
const request = (overrides = {}) => ({
  method: "POST",
  headers: { authorization: "Bearer session", "x-audio-type": "audio/mp4;codecs=mp4a" },
  body: Buffer.from("audio"),
  ...overrides
});

beforeEach(() => {
  process.env.SUPABASE_URL = "https://kanojofqjquyzlfqfxuz.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "publishable-test-key";
  process.env.OPENAI_API_KEY = "test-key";
  delete process.env.OPENAI_TRANSCRIBE_MODEL;
});
afterEach(() => {
  global.fetch = originalFetch;
  process.env = { ...originalEnv };
});

test("transcription requires a session", async () => {
  global.fetch = async () => { throw new Error("must not be called"); };
  const response = createResponse();
  await transcribe(request({ headers: {} }), response);
  assert.equal(response.statusCode, 401);
});

test("transcription sends French audio to OpenAI and returns only the text", async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ text: " Ourlet à 3 centimètres " }) };
  };
  const response = createResponse();
  await transcribe(request(), response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { text: "Ourlet à 3 centimètres" });
  assert.equal(calls[1].url, "https://api.openai.com/v1/audio/transcriptions");
  assert.equal(calls[1].options.body.get("model"), "gpt-transcribe");
  assert.equal(calls[1].options.body.get("languages[]"), "fr");
  assert.equal(calls[1].options.body.get("file").name, "dictee.mp4");
  assert.equal(response.body.includes("test-key"), false);
});

test("transcription rejects unknown formats and oversized audio before OpenAI", async () => {
  global.fetch = async (url) => {
    assert.ok(url.endsWith("/auth/v1/user"));
    return { ok: true };
  };
  const format = createResponse();
  await transcribe(request({ headers: { authorization: "Bearer s", "x-audio-type": "text/plain" } }), format);
  assert.equal(format.statusCode, 415);
  const large = createResponse();
  await transcribe(request({ body: Buffer.alloc(4 * 1024 * 1024 + 1) }), large);
  assert.equal(large.statusCode, 413);
});
