const assert = require("node:assert/strict");
const { test } = require("node:test");
const { create } = require("../voice-recognition");

const tick = () => new Promise((resolve) => setImmediate(resolve));
const button = () => ({ classList: { toggle() {} }, setAttribute() {} });

function fakeWindow(extra = {}) {
  const tracks = [{ stopped: false, stop() { this.stopped = true; } }];
  class Recorder {
    static isTypeSupported(type) { return type === "audio/mp4"; }
    constructor(stream, options) { this.mimeType = options.mimeType; this.state = "inactive"; }
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["son"]) });
      this.onstop?.();
    }
  }
  return {
    tracks,
    win: {
      MediaRecorder: Recorder,
      isSecureContext: true,
      location: { hostname: "example.com" },
      navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => tracks }) } },
      ...extra
    }
  };
}

test("browsers without speech recognition record, transcribe and release the microphone", async () => {
  const { win, tracks } = fakeWindow();
  const phases = [];
  const texts = [];
  let sent;
  const controller = create(win, {
    onState: (_, __, details) => phases.push(details.phase),
    transcribe: async (audio) => { sent = audio; return " Bonjour atelier "; }
  });
  const mic = button();
  controller.start(mic, (text) => texts.push(text));
  await tick();
  controller.start(mic, () => {});
  await tick();
  assert.deepEqual(texts, ["Bonjour atelier"]);
  assert.equal(sent.type, "audio/mp4");
  assert.equal(tracks[0].stopped, true);
  assert.deepEqual(phases, ["permission", "listening", "transcribing", "finished"]);
});

test("refused consent never opens the microphone", async () => {
  let opened = false;
  const { win } = fakeWindow();
  win.navigator.mediaDevices.getUserMedia = async () => { opened = true; };
  const errors = [];
  const controller = create(win, {
    transcribe: async () => "x",
    requestConsent: async () => false,
    onError: (message) => errors.push(message)
  });
  controller.start(button(), () => {});
  await tick();
  assert.equal(opened, false);
  assert.match(errors[0], /annulé/);
});

test("cancel discards the recording without sending it", async () => {
  const { win, tracks } = fakeWindow();
  let calls = 0;
  const controller = create(win, { transcribe: async () => { calls += 1; return "x"; } });
  controller.start(button(), () => {});
  await tick();
  controller.cancel();
  await tick();
  assert.equal(calls, 0);
  assert.equal(tracks[0].stopped, true);
});

test("a blocked browser speech service switches to recording on the next press", async () => {
  let recognition;
  class Recognition { constructor() { recognition = this; } start() {} stop() {} }
  const { win } = fakeWindow({ webkitSpeechRecognition: Recognition });
  win.navigator.userAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";
  const texts = [];
  const controller = create(win, { transcribe: async () => "secours" });
  const mic = button();
  controller.start(mic, (text) => texts.push(text));
  recognition.onerror({ error: "service-not-allowed" });
  controller.start(mic, (text) => texts.push(text));
  await tick();
  controller.stop();
  await tick();
  assert.deepEqual(texts, ["secours"]);
});
