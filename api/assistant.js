const { getSupabaseConfig } = require("./_supabase-config");

const MAX_MESSAGE_LENGTH = 1200;
// gpt-4.1-mini est retiré de l'API OpenAI le 14 janvier 2027 ; gpt-6-luna est le remplaçant annoncé.
const DEFAULT_MODEL = "gpt-6-luna";

function sendJson(response, status, payload) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.status(status).json(payload);
}

function getMessage(request) {
  const body = typeof request.body === "string" ? JSON.parse(request.body || "{}") : request.body || {};
  return typeof body.message === "string" ? body.message.trim() : "";
}

function getBearerToken(request) {
  const authorization = request.headers.authorization || request.headers.Authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || null;
}

function extractAnswer(payload) {
  if (!Array.isArray(payload?.output)) return "";
  return payload.output
    .filter((item) => item?.type === "message")
    .flatMap((item) => Array.isArray(item.content) ? item.content : [])
    .filter((item) => item.type === "output_text" && typeof item.text === "string")
    .map((item) => item.text)
    .join("\n")
    .trim();
}

module.exports = async function assistant(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).end();
    return;
  }

  let message;
  try {
    message = getMessage(request);
  } catch {
    sendJson(response, 400, { message: "La demande envoyée est invalide." });
    return;
  }
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    sendJson(response, 400, { message: `Saisissez une demande de 1 à ${MAX_MESSAGE_LENGTH} caractères.` });
    return;
  }

  const accessToken = getBearerToken(request);
  if (!accessToken) {
    sendJson(response, 401, { message: "Session absente. Reconnectez-vous pour utiliser l’assistant." });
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
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`
      },
      signal: AbortSignal.timeout(5000)
    });
  } catch (error) {
    console.error("[SmartCouture] Assistant session validation failed", error?.name || "Error");
    sendJson(response, 503, { message: "La vérification de session est indisponible. Réessayez." });
    return;
  }
  if (!authResponse.ok) {
    sendJson(response, 401, { message: "Session expirée. Reconnectez-vous puis réessayez." });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, { message: "L’assistant IA n’est pas encore configuré. Ajoutez OPENAI_API_KEY dans les variables Vercel puis redéployez." });
    return;
  }

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_ASSISTANT_MODEL || DEFAULT_MODEL,
        // Sans raisonnement, les 500 jetons de sortie restent disponibles pour la réponse.
        ...(process.env.OPENAI_ASSISTANT_MODEL ? {} : { reasoning: { effort: "none" } }),
        instructions: "Tu es l’assistant de SmartCouture, une application d’atelier de couture. Réponds en français, clairement et de façon concise, avec des conseils utiles en couture, organisation d’atelier et utilisation générale de l’application. Tu ne peux pas consulter les comptes, commandes, clients ou données SmartCouture et tu ne peux pas exécuter d’action dans l’application. Ne prétends jamais l’inverse. Pour toute demande d’action ou de donnée privée, explique cette limite.",
        input: message,
        max_output_tokens: 500,
        store: false
      }),
      signal: AbortSignal.timeout(30000)
    });
  } catch (error) {
    console.error("[SmartCouture] OpenAI assistant request failed", error?.name || "Error");
    sendJson(response, 503, { message: "L’assistant IA n’est pas joignable. Vérifiez le réseau puis réessayez." });
    return;
  }

  let payload = {};
  try {
    payload = await upstream.json();
  } catch {
    console.error("[SmartCouture] OpenAI returned an unreadable response", upstream.status);
  }
  if (!upstream.ok) {
    const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 503 : 502;
    console.error("[SmartCouture] OpenAI assistant rejected request", upstream.status, payload?.error?.code || "unknown");
    sendJson(response, status, {
      message: upstream.status === 429
        ? "Le service IA est temporairement limité. Réessayez dans quelques minutes."
        : "La demande à l’assistant IA a échoué. Vérifiez la configuration OpenAI et réessayez."
    });
    return;
  }

  const answer = extractAnswer(payload);
  if (!answer) {
    console.error("[SmartCouture] OpenAI assistant response had no text output");
    sendJson(response, 502, { message: "L’assistant IA n’a renvoyé aucune réponse exploitable." });
    return;
  }
  sendJson(response, 200, { answer });
};
