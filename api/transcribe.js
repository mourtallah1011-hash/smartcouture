const { getSupabaseConfig } = require("./_supabase-config");

// Vercel limite le corps d'une requête à 4,5 Mo.
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const AUDIO_EXTENSIONS = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/wav": "wav"
};
const DEFAULT_MODEL = "gpt-transcribe";

function sendJson(response, status, payload) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.status(status).json(payload);
}

async function readAudio(request) {
  if (Buffer.isBuffer(request.body)) return request.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    chunks.push(Buffer.from(chunk));
    if (size > MAX_AUDIO_BYTES) break;
  }
  return Buffer.concat(chunks);
}

module.exports = async function transcribe(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).end();
    return;
  }

  const authorization = request.headers.authorization || "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    sendJson(response, 401, { message: "Session absente. Reconnectez-vous pour utiliser le micro." });
    return;
  }

  const config = getSupabaseConfig();
  if (!config.ok) {
    sendJson(response, 503, { message: "La configuration Supabase côté serveur est incomplète." });
    return;
  }

  let authResponse;
  try {
    authResponse = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.publishableKey, Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000)
    });
  } catch (error) {
    console.error("[SmartCouture] Transcription session validation failed", error?.name || "Error");
    sendJson(response, 503, { message: "La vérification de session est indisponible. Réessayez." });
    return;
  }
  if (!authResponse.ok) {
    sendJson(response, 401, { message: "Session expirée. Reconnectez-vous puis réessayez." });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, { message: "La transcription n’est pas configurée. Ajoutez OPENAI_API_KEY dans les variables Vercel puis redéployez." });
    return;
  }

  const audioType = String(request.headers["x-audio-type"] || "").split(";")[0].trim().toLowerCase();
  const extension = AUDIO_EXTENSIONS[audioType];
  if (!extension) {
    sendJson(response, 415, { message: "Format audio non pris en charge." });
    return;
  }

  let audio;
  try {
    audio = await readAudio(request);
  } catch {
    sendJson(response, 400, { message: "L’enregistrement reçu est illisible." });
    return;
  }
  if (!audio.length) {
    sendJson(response, 400, { message: "L’enregistrement est vide." });
    return;
  }
  if (audio.length > MAX_AUDIO_BYTES) {
    sendJson(response, 413, { message: "Enregistrement trop long. Dictez une demande plus courte." });
    return;
  }

  const model = process.env.OPENAI_TRANSCRIBE_MODEL || DEFAULT_MODEL;
  const form = new FormData();
  form.append("file", new Blob([audio], { type: audioType }), `dictee.${extension}`);
  form.append("model", model);
  // gpt-transcribe attend « languages[] » ; les autres modèles attendent « language ».
  form.append(model.startsWith("gpt-transcribe") ? "languages[]" : "language", "fr");

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(30000)
    });
  } catch (error) {
    console.error("[SmartCouture] OpenAI transcription request failed", error?.name || "Error");
    sendJson(response, 503, { message: "La transcription n’est pas joignable. Réessayez." });
    return;
  }

  const payload = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    console.error("[SmartCouture] OpenAI transcription rejected", upstream.status, payload?.error?.code || "unknown");
    sendJson(response, upstream.status === 429 ? 429 : upstream.status >= 500 ? 503 : 502, {
      message: upstream.status === 429
        ? "La transcription est temporairement limitée. Réessayez dans quelques minutes."
        : "La transcription a échoué. Vérifiez la configuration OpenAI."
    });
    return;
  }

  const text = typeof payload.text === "string" ? payload.text.trim() : "";
  if (!text) {
    sendJson(response, 422, { message: "Aucune parole détectée. Réessayez près du microphone." });
    return;
  }
  sendJson(response, 200, { text });
};
