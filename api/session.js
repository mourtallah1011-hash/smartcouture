function getAccessToken(request) {
  const body = typeof request.body === "string" ? JSON.parse(request.body || "{}") : request.body || {};
  return typeof body.access_token === "string" ? body.access_token : null;
}

module.exports = async function syncSession(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).end();
    return;
  }

  let accessToken;
  try {
    accessToken = getAccessToken(request);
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

  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    response.status(503).send("Supabase authentication gateway is not configured.");
    return;
  }

  let authResponse;
  try {
    authResponse = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      headers: {
        apikey: publishableKey,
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

  const maxAge = 300;
  response.setHeader("Set-Cookie", `sc_access_token=${encodeURIComponent(accessToken)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`);
  response.status(204).end();
};
