const { getSupabaseConfig, sendConfigurationError } = require("./_supabase-config");

function getAccessToken(request) {
  const body = typeof request.body === "string" ? JSON.parse(request.body || "{}") : request.body || {};
  return {
    accessToken: typeof body.access_token === "string" ? body.access_token : null,
    expiresAt: Number.isFinite(Number(body.expires_at)) ? Number(body.expires_at) : null
  };
}

module.exports = async function syncSession(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).end();
    return;
  }

  let accessToken;
  let expiresAt;
  try {
    const parsed = getAccessToken(request);
    accessToken = parsed.accessToken;
    expiresAt = parsed.expiresAt;
  } catch {
    response.status(400).send("Invalid request body.");
    return;
  }

  const secure = process.env.VERCEL === "1" ? "; Secure" : "";
  if (!accessToken) {
    response.setHeader("Set-Cookie", `sc_access_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`);
    response.status(204).end();
    return;
  }
  if (accessToken.length > 8192) {
    response.status(400).send("Invalid access token.");
    return;
  }

  const config = getSupabaseConfig();
  if (!config.ok) {
    sendConfigurationError(response, config);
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
    console.error("[SmartCouture] Supabase session validation failed", error);
    response.status(503).send("Unable to validate your Supabase session.");
    return;
  }
  if (!authResponse.ok) {
    response.status(401).send("Invalid Supabase session.");
    return;
  }

  let maxAge = 3600;
  if (expiresAt) {
    maxAge = Math.max(60, Math.min(3600, expiresAt - Math.floor(Date.now() / 1000)));
  }
  response.setHeader("Set-Cookie", `sc_access_token=${encodeURIComponent(accessToken)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`);
  response.status(204).end();
};
