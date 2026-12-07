// Gazette MCP — stats data API. Password-gated; reads aggregates from Supabase
// with the service key (server-side only). Never exposes the key to the browser.
export const config = { path: "/stats-data" };

const SUPA_URL = process.env.SUPABASE_URL || "";
const SERVICE = process.env.SUPABASE_SERVICE_KEY || "";
const PASSWORD = process.env.STATS_PASSWORD || "";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

// Length-safe constant-time-ish compare so the password isn't guessable by timing.
function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  if (!PASSWORD) return json({ error: "Stats page is not configured (missing STATS_PASSWORD)." }, 500);
  if (!sameSecret(String(body?.password || ""), PASSWORD)) return json({ error: "Wrong password." }, 401);
  if (!SUPA_URL || !SERVICE) return json({ error: "Stats are not configured (missing Supabase keys)." }, 500);

  const days = Math.min(365, Math.max(1, parseInt(body?.days, 10) || 30));

  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/mcp_usage_stats`, {
      method: "POST",
      headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}`, "content-type": "application/json" },
      body: JSON.stringify({ days }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return json({ error: "Could not load stats (" + r.status + ")." }, 502);
    const data = await r.json();
    return json(data);
  } catch {
    return json({ error: "Could not reach the stats database." }, 502);
  }
};
