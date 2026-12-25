const assert = require("node:assert/strict");
const { test } = require("node:test");
const { create } = require("../voice-recognition");

function fakeButton() {
  const classes = new Set();
  const attributes = {};
  return {
    classList: {
      toggle(name, enabled) {
        if (enabled) classes.add(name);
        else classes.delete(name);
      },
      contains: (name) => classes.has(name)
    },
    setAttribute: (name, value) => { attributes[name] = value; },
    getAttribute: (name) => attributes[name]
  };
}

test("voice controller starts French speech recognition and returns final transcript text", () => {
  const instances = [];
  class Recognition {
    constructor() { instances.push(this); }
    start() {}
    stop() { this.onend?.(); }
  }
  const transcripts = [];
  const win = { SpeechRecognition: Recognition, location: { hostname: "example.com" }, isSecureContext: true };
  const controller = create(win, { onTranscript: (text) => transcripts.push(text) });
  const button = fakeButton();

  assert.equal(controller.start(button, (text) => transcripts.push(text)), true);
  const recognition = instances[0];
  assert.equal(recognition.lang, "fr-FR");
  assert.equal(recognition.interimResults, false);
  recognition.onstart();
  assert.equal(button.getAttribute("aria-pressed"), "true");
  recognition.onresult({
    resultIndex: 1,
    results: [
      Object.assign([{ transcript: "ancien résultat" }], { isFinal: true }),
      Object.assign([{ transcript: "Bonjour SmartCouture" }], { isFinal: true })
    ]
  });
  assert.deepEqual(transcripts, ["Bonjour SmartCouture"]);
});

test("voice controller supports Safari's webkit-prefixed recognition API", () => {
  let recognition;
  class WebkitRecognition {
    constructor() { recognition = this; }
    start() {}
    stop() {}
  }
  const transcripts = [];
  const controller = create({
    webkitSpeechRecognition: WebkitRecognition,
    location: { hostname: "example.com" },
    isSecureContext: true
  });
  assert.equal(controller.start(fakeButton(), (text) => transcripts.push(text)), true);
  recognition.onresult({
    resultIndex: 0,
    results: [Object.assign([{ transcript: "Bonjour depuis Safari" }], { isFinal: true })]
  });
  assert.deepEqual(transcripts, ["Bonjour depuis Safari"]);
});

test("voice controller reports unsupported browsers and recognition network errors", () => {
  const messages = [];
  const unsupported = create({ location: { hostname: "example.com" } }, { onError: (message) => messages.push(message) });
  assert.equal(unsupported.start(fakeButton(), () => {}), false);
  assert.match(messages[0], /pas prise en charge/);

  let recognition;
  class Recognition {
    constructor() { recognition = this; }
    start() {}
    stop() {}
  }
  const controller = create(
    { SpeechRecognition: Recognition, location: { hostname: "example.com" }, isSecureContext: true },
    { onError: (message) => messages.push(message) }
  );
  controller.start(fakeButton(), () => {});
  recognition.onerror({ error: "network" });
  assert.match(messages[1], /réseau/);
});

test("pressing the active microphone stops listening and resets its visual state", () => {
  const states = [];
  let recognition;
  class Recognition {
    constructor() { recognition = this; }
    start() {}
    stop() { this.onend?.(); }
  }
  const button = fakeButton();
  const controller = create(
    { SpeechRecognition: Recognition, location: { hostname: "localhost" }, isSecureContext: true },
    { onState: (listening, target, details) => states.push({ listening, target, details }) }
  );
  controller.start(button, () => {});
  recognition.onstart();
  controller.start(button, () => {});
  assert.equal(button.getAttribute("aria-pressed"), "false");
  assert.equal(button.classList.contains("on"), false);
  assert.equal(states.at(-1).details.stoppedByUser, true);
});

test("voice controller rejects insecure origins and announces permission errors", async () => {
  const messages = [];
  const button = fakeButton();
  class Recognition {
    start() {}
    stop() {}
  }
  const insecure = create(
    { SpeechRecognition: Recognition, location: { hostname: "example.com" }, isSecureContext: false },
    { onError: (message) => messages.push(message) }
  );
  assert.equal(insecure.start(button, () => {}), false);
  assert.match(messages.pop(), /HTTPS/);

  class PermissionRecognition {
    start() { queueMicrotask(() => this.onerror?.({ error: "not-allowed" })); }
    stop() {}
  }
  const permission = create(
    { SpeechRecognition: PermissionRecognition, location: { hostname: "localhost" }, isSecureContext: false },
    { onError: (message) => messages.push(message) }
  );
  assert.equal(permission.start(button, () => {}), true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(messages.pop(), /Autorisation du microphone refusée/);
});
