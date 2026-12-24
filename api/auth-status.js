const { getSupabaseConfig } = require("./_supabase-config");

module.exports = async function authStatus(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    response.status(405).end();
    return;
  }

  const config = getSupabaseConfig();
  if (!config.ok) {
    if (config.missing?.length) {
      response.status(503).json({ configured: false, missing: config.missing });
      return;
    }
    response.status(503).json({ configured: false, problem: config.problem });
    return;
  }

  try {
    const upstream = await fetch(`${config.url}/auth/v1/settings`, {
      headers: { apikey: config.publishableKey },
      signal: AbortSignal.timeout(5000)
    });
    if (!upstream.ok) {
      response.status(503).json({
        configured: false,
        problem: "Supabase a rejeté la clé publishable ou l'endpoint Auth.",
        upstreamStatus: upstream.status
      });
      return;
    }
    response.status(200).json({ configured: true, project: new URL(config.url).hostname });
  } catch (error) {
    console.error("[SmartCouture] Auth configuration health check failed", error?.name || "Error");
    response.status(503).json({ configured: false, problem: "L'endpoint Supabase Auth est inaccessible." });
  }
};
