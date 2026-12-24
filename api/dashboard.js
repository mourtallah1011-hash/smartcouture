const fs = require("node:fs");
const path = require("node:path");
const { getSupabaseConfig, sendConfigurationError } = require("./_supabase-config");

const COOKIE_NAME = "sc_access_token";

function getCookie(request, name) {
  const cookies = request.headers.cookie || "";
  const entry = cookies.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(name.length + 1));
  } catch {
    return null;
  }
}

module.exports = async function dashboard(request, response) {
  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Vary", "Cookie");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    response.status(405).end();
    return;
  }

  const accessToken = getCookie(request, COOKIE_NAME);
  if (!accessToken) {
    response.writeHead(302, { Location: "/" });
    response.end();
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
    response.writeHead(302, { Location: "/" });
    response.end();
    return;
  }

  try {
    const html = fs.readFileSync(path.join(process.cwd(), "dashboard.html"), "utf8");
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.status(200).send(request.method === "HEAD" ? "" : html);
  } catch (error) {
    console.error("[SmartCouture] Protected dashboard could not be read", error);
    response.status(500).send("Dashboard unavailable.");
  }
};
