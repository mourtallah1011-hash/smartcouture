module.exports = async function tracking(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).end();
    return;
  }

  const url = new URL(request.url, `https://${request.headers.host || "localhost"}`);
  const token = url.searchParams.get("token") || "";
  if (!/^trk_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token)) {
    response.status(404).json({ error: "Suivi introuvable." });
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    response.status(503).json({ error: "Le service de suivi est temporairement indisponible." });
    return;
  }

  let result;
  try {
    result = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/get_public_order_tracking`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${publishableKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_token: token }),
      signal: AbortSignal.timeout(5000)
    });
  } catch (error) {
    console.error("[SmartCouture] Public tracking request failed", error);
    response.status(503).json({ error: "Le service de suivi est temporairement indisponible." });
    return;
  }

  if (!result.ok) {
    console.error("[SmartCouture] Public tracking RPC failed", result.status);
    response.status(503).json({ error: "Le service de suivi est temporairement indisponible." });
    return;
  }

  const rows = await result.json();
  if (!Array.isArray(rows) || !rows[0]) {
    response.status(404).json({ error: "Aucune commande ne correspond à ce lien." });
    return;
  }
  response.status(200).json(rows[0]);
};
