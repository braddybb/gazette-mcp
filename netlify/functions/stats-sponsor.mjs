// Gazette MCP — sponsored message admin API (behind the stats-page password).
// Reads/writes the single mcp_sponsor row with the service key, server-side only.
export const config = { path: "/stats-sponsor" };

const SUPA_URL = process.env.SUPABASE_URL || "";
const SERVICE = process.env.SUPABASE_SERVICE_KEY || "";
const PASSWORD = process.env.STATS_PASSWORD || "";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const headers = () => ({ apikey: SERVICE, authorization: `Bearer ${SERVICE}`, "content-type": "application/json" });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  if (!PASSWORD) return json({ error: "Not configured (missing STATS_PASSWORD)." }, 500);
  if (!sameSecret(String(body?.password || ""), PASSWORD)) return json({ error: "Wrong password." }, 401);
  if (!SUPA_URL || !SERVICE) return json({ error: "Not configured (missing Supabase keys)." }, 500);

  try {
    if (body.op === "get") {
      const r = await fetch(`${SUPA_URL}/rest/v1/mcp_sponsor?id=eq.1&select=active,message,url,label,updated_at`, {
        headers: headers(), signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return json({ error: "Could not read (" + r.status + ")." }, 502);
      const rows = await r.json();
      return json({ sponsor: (Array.isArray(rows) && rows[0]) || { active: false, message: "", url: "", label: "Sponsored by our partners" } });
    }

    if (body.op === "set") {
      const message = String(body.message || "").slice(0, 400);
      const url = String(body.url || "").slice(0, 300).trim();
      if (url && !/^https:\/\/\S+$/.test(url)) return json({ error: "Link must start with https:// (or leave it blank)." }, 400);
      const row = {
        id: 1,
        active: !!body.active,
        message,
        url,
        label: (String(body.label || "").slice(0, 80)) || "Sponsored by our partners",
        updated_at: new Date().toISOString(),
      };
      if (row.active && !message) return json({ error: "Add a message before switching it on." }, 400);
      const r = await fetch(`${SUPA_URL}/rest/v1/mcp_sponsor?on_conflict=id`, {
        method: "POST",
        headers: { ...headers(), prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return json({ error: "Could not save (" + r.status + ")." }, 502);
      const rows = await r.json();
      return json({ ok: true, sponsor: (Array.isArray(rows) && rows[0]) || row });
    }

    return json({ error: "Unknown op." }, 400);
  } catch {
    return json({ error: "Could not reach the database." }, 502);
  }
};
