const assert = require("node:assert/strict");
const { test } = require("node:test");
const { describe } = require("../auth-errors");

test("auth errors distinguish unconfirmed email from bad credentials", () => {
  assert.equal(describe({ code: "email_not_confirmed" }).kind, "unconfirmed");
  assert.match(describe({ code: "email_not_confirmed" }).message, /Renvoyez l'e-mail/);
  assert.equal(describe({ code: "invalid_credentials" }).kind, "invalid_credentials");
  assert.match(describe({ code: "user_not_found" }).message, /incorrect/);
});

test("auth errors explain network failure without exposing input", () => {
  const result = describe(new TypeError("Failed to fetch"));
  assert.equal(result.kind, "network");
  assert.match(result.message, /Connexion Internet/);
  assert.doesNotMatch(result.message, /Failed to fetch/);
});

test("auth errors identify duplicate signup and service outages", () => {
  assert.equal(describe({ code: "user_already_exists" }).kind, "already_exists");
  assert.equal(describe({ status: 503 }).kind, "service");
});

test("auth redirects use the production domain outside local development", () => {
  assert.equal(
    require("../auth-errors").redirectUrl("/?auth=confirm", { hostname: "smartcouture.vercel.app", origin: "https://smartcouture.vercel.app" }),
    "https://smartcouture.vercel.app/?auth=confirm"
  );
  assert.equal(
    require("../auth-errors").redirectUrl("/dashboard", { hostname: "my-preview.vercel.app", origin: "https://my-preview.vercel.app" }),
    "https://smartcouture.vercel.app/dashboard"
  );
  assert.equal(
    require("../auth-errors").redirectUrl("/?auth=reset", { hostname: "localhost", origin: "http://localhost:3000" }),
    "http://localhost:3000/?auth=reset"
  );
});
