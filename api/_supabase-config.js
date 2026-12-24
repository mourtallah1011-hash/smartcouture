const EXPECTED_SUPABASE_HOST = "kanojofqjquyzlfqfxuz.supabase.co";

function getSupabaseConfig() {
  const missing = [];
  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl) missing.push("SUPABASE_URL");
  if (!publishableKey) missing.push("SUPABASE_PUBLISHABLE_KEY");
  if (missing.length) return { ok: false, missing };

  let url;
  try {
    url = new URL(supabaseUrl);
  } catch {
    return { ok: false, problem: "SUPABASE_URL n'est pas une URL valide." };
  }
  if (url.protocol !== "https:" || url.hostname !== EXPECTED_SUPABASE_HOST || url.pathname !== "/") {
    return { ok: false, problem: "SUPABASE_URL ne correspond pas au projet Supabase SmartCouture." };
  }
  return { ok: true, url: url.origin, publishableKey };
}

function sendConfigurationError(response, config) {
  response.status(503).json({
    error: "supabase_gateway_not_configured",
    missing: config.missing || [],
    problem: config.problem || null,
    message: config.missing?.length
      ? `Configuration Vercel incomplète : ${config.missing.join(", ")}. Ajoute les variables pour Production et redéploie.`
      : config.problem
  });
}

module.exports = { getSupabaseConfig, sendConfigurationError };
