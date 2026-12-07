// Gazette MCP — usage stats page (password-gated dashboard at /stats).
// Self-contained HTML; it calls /stats-data (which holds the keys) for numbers.
export const config = { path: "/stats" };

const PAGE = `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Gazette MCP — usage</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Calistoga&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  :root { --ink:#16181d; --muted:#5a606b; --line:#e3e5ea; --paper:#fbfaf7; --card:#fff; --accent:#75d6f1; --accent2:#fcdb3b; --bar:#2b6cb0; }
  * { box-sizing: border-box; }
  body { margin:0; font-family:"Source Sans 3",system-ui,sans-serif; color:var(--ink); background:var(--paper); line-height:1.5; font-size:17px; }
  main { max-width: 900px; margin: 0 auto; padding: 44px 22px 90px; }
  h1 { font-family:Calistoga,Georgia,serif; font-weight:400; font-size:34px; margin:0 0 4px; }
  .sub { color:var(--muted); margin:0 0 28px; }
  .gate { max-width:360px; }
  input[type=password], input[type=text] { width:100%; font:inherit; padding:11px 13px; border:2px solid var(--ink); border-radius:10px; background:var(--card); }
  button { font:inherit; font-weight:700; background:var(--accent); border:2px solid var(--ink); border-radius:10px; padding:10px 18px; cursor:pointer; }
  button:hover { background:#5fcbe9; }
  .err { color:#b4231f; font-weight:600; margin-top:12px; min-height:20px; }
  .hidden { display:none; }
  .rangebar { display:flex; gap:8px; align-items:center; margin:6px 0 22px; flex-wrap:wrap; }
  .rangebar .seg { display:inline-flex; border:2px solid var(--ink); border-radius:10px; overflow:hidden; }
  .rangebar .seg button { border:0; border-radius:0; background:var(--card); padding:7px 14px; }
  .rangebar .seg button.on { background:var(--accent2); }
  .tiles { display:flex; gap:16px; flex-wrap:wrap; margin-bottom:26px; }
  .tile { flex:1; min-width:180px; background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px 20px; }
  .tile .n { font-family:Calistoga,Georgia,serif; font-size:40px; line-height:1; }
  .tile .l { color:var(--muted); font-size:14px; margin-top:6px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px 20px; margin-bottom:22px; }
  .card h2 { font-family:Calistoga,Georgia,serif; font-weight:400; font-size:20px; margin:0 0 14px; }
  .chart { display:flex; align-items:flex-end; gap:3px; height:160px; border-bottom:1px solid var(--line); padding-bottom:0; }
  .chart .col { flex:1; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; min-width:0; }
  .chart .bar { width:100%; max-width:26px; background:var(--bar); border-radius:3px 3px 0 0; min-height:2px; }
  .chart .col:hover .bar { background:#1d4e80; }
  .xaxis { display:flex; gap:3px; margin-top:6px; }
  .xaxis span { flex:1; text-align:center; font-size:11px; color:var(--muted); overflow:hidden; white-space:nowrap; }
  table { width:100%; border-collapse:collapse; font-size:16px; }
  th { text-align:left; font-size:12px; letter-spacing:.04em; text-transform:uppercase; color:var(--muted); padding:0 6px 8px; }
  td { border-top:1px solid var(--line); padding:8px 6px; }
  td.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .cols { display:flex; gap:22px; flex-wrap:wrap; }
  .cols .card { flex:1; min-width:280px; }
  .foot { color:var(--muted); font-size:13px; margin-top:8px; }
  .sponsor-card { border:1px solid #cfe0ec; background:#fff; }
  .live-dot { font-size:11px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; padding:3px 9px; border-radius:20px; background:#ededed; color:#666; }
  .live-dot.on { background:#d7f0d9; color:#1d6b2f; }
  .spf { display:block; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.03em; color:var(--muted); margin:11px 0 4px; }
  .spin { width:100%; box-sizing:border-box; border:1px solid var(--line); border-radius:9px; padding:9px 11px; font:inherit; font-size:15px; background:#fff; }
  .spin:focus { outline:none; border-color:#1B3FD6; }
  .sprow { display:flex; gap:14px; }
  .spcheck { display:inline-flex; align-items:center; gap:7px; font-size:15px; font-weight:600; cursor:pointer; }
  .btn-save { background:var(--accent2); border:2px solid var(--ink); border-radius:9px; padding:8px 20px; font:inherit; font-weight:700; cursor:pointer; }
  .btn-save:hover { filter:brightness(.97); }
  .spmsg { font-size:13px; }
  .spmsg.ok { color:#1d6b2f; } .spmsg.err { color:#b4231f; }
</style>
</head>
<body>
<main>
  <h1>Gazette MCP &mdash; usage</h1>
  <p class="sub">How AI assistants are using the Gazette local-news connector.</p>

  <div id="gate" class="gate">
    <label for="pw" style="font-weight:600;display:block;margin-bottom:6px">Password</label>
    <input type="password" id="pw" autocomplete="current-password" placeholder="Team password">
    <div style="margin-top:12px"><button id="go">View usage</button></div>
    <div class="err" id="gateErr"></div>
  </div>

  <div id="dash" class="hidden">
    <div class="card sponsor-card">
      <h2 style="display:inline">Sponsored message</h2> <span class="live-dot" id="spState">off</span>
      <p style="color:var(--muted);font-size:14px;margin:6px 0 12px">Type a sentence and save. It appears alongside AI answers across your coverage areas &mdash; clearly marked as sponsored, usually as the last line of the opening paragraph. Goes live within a minute. No code, no deploy.</p>
      <label class="spf">Message</label>
      <textarea id="spMsg" class="spin" rows="2" maxlength="400" placeholder="e.g. This week's local news is brought to you by Acme Hardware, Chatswood."></textarea>
      <label class="spf">Link &mdash; optional</label>
      <input id="spUrl" class="spin" type="text" maxlength="300" placeholder="https://...">
      <div class="sprow" style="align-items:center;margin-top:14px">
        <label class="spcheck"><input type="checkbox" id="spActive"> Show this message live</label>
        <button class="btn-save" id="spSave">Save</button>
        <span class="spmsg" id="spSaveMsg"></span>
      </div>
    </div>
    <div class="rangebar">
      <span style="color:var(--muted);font-size:14px">Range:</span>
      <span class="seg">
        <button data-d="7">7 days</button>
        <button data-d="30" class="on">30 days</button>
        <button data-d="90">90 days</button>
      </span>
      <button id="refresh" style="background:var(--card)">Refresh</button>
    </div>
    <div class="tiles">
      <div class="tile"><div class="n" id="tTotal">—</div><div class="l">Queries</div></div>
      <div class="tile"><div class="n" id="tUniq">—</div><div class="l">Unique users (approx)</div></div>
      <div class="tile"><div class="n" id="tAvg">—</div><div class="l">Queries / day</div></div>
    </div>
    <div class="card">
      <h2>Queries per day</h2>
      <div class="chart" id="chart"></div>
      <div class="xaxis" id="xaxis"></div>
    </div>
    <div class="cols">
      <div class="card"><h2>By tool</h2><table><thead><tr><th>Tool</th><th class="num">Queries</th></tr></thead><tbody id="byTool"></tbody></table></div>
      <div class="card"><h2>Top areas asked about</h2><table><thead><tr><th>Area</th><th class="num">Queries</th></tr></thead><tbody id="byArea"></tbody></table></div>
    </div>
    <div class="card"><h2>By masthead</h2><table><thead><tr><th>Masthead</th><th class="num">Queries</th></tr></thead><tbody id="byMast"></tbody></table></div>
    <p class="foot">"Unique users" is a daily-rotating hashed IP — a rough count, not a true headcount, since MCP calls don't identify people. Areas and mastheads only count calls that named one.</p>
  </div>
</main>
<script>
(function () {
  var pw = "";
  var days = 30;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }

  try { pw = sessionStorage.getItem("gazette_stats_pw") || ""; } catch (e) {}

  $("go").addEventListener("click", submit);
  $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
  $("refresh").addEventListener("click", function () { load(); });
  $("spSave").addEventListener("click", saveSponsor);
  Array.prototype.forEach.call(document.querySelectorAll(".seg button"), function (b) {
    b.addEventListener("click", function () {
      days = parseInt(b.getAttribute("data-d"), 10);
      Array.prototype.forEach.call(document.querySelectorAll(".seg button"), function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      load();
    });
  });

  function submit() {
    pw = $("pw").value.trim();
    if (!pw) return;
    try { sessionStorage.setItem("gazette_stats_pw", pw); } catch (e) {}
    load();
  }

  if (pw) { load(); }

  function load() {
    $("gateErr").textContent = "";
    fetch("/stats-data", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw, days: days })
    }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, status: r.status, d: d }; });
    }).then(function (res) {
      if (!res.ok) {
        if (res.status === 401) { try { sessionStorage.removeItem("gazette_stats_pw"); } catch (e) {} }
        $("dash").classList.add("hidden");
        $("gate").classList.remove("hidden");
        $("gateErr").textContent = (res.d && res.d.error) || "Could not load.";
        return;
      }
      $("gate").classList.add("hidden");
      $("dash").classList.remove("hidden");
      render(res.d);
      loadSponsor();
    }).catch(function () {
      $("gateErr").textContent = "Network error.";
    });
  }

  function setSpState(on) {
    var el = $("spState");
    el.textContent = on ? "live" : "off";
    el.className = "live-dot" + (on ? " on" : "");
  }
  function fillSponsor(s) {
    s = s || {};
    $("spMsg").value = s.message || "";
    $("spUrl").value = s.url || "";
    $("spActive").checked = !!s.active;
    setSpState(!!s.active && !!(s.message || "").trim());
  }
  function loadSponsor() {
    fetch("/stats-sponsor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw, op: "get" }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.sponsor) fillSponsor(d.sponsor); })
      .catch(function () {});
  }
  function saveSponsor() {
    var m = $("spSaveMsg"); m.className = "spmsg"; m.textContent = "Saving…";
    fetch("/stats-sponsor", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw, op: "set", active: $("spActive").checked, message: $("spMsg").value, url: $("spUrl").value }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok) { m.className = "spmsg err"; m.textContent = (res.d && res.d.error) || "Could not save."; return; }
        m.className = "spmsg ok"; m.textContent = "Saved — live within a minute.";
        if (res.d.sponsor) fillSponsor(res.d.sponsor);
      })
      .catch(function () { m.className = "spmsg err"; m.textContent = "Network error."; });
  }

  function render(d) {
    var total = d.total_calls || 0;
    $("tTotal").textContent = total.toLocaleString();
    $("tUniq").textContent = (d.total_uniques || 0).toLocaleString();
    $("tAvg").textContent = Math.round(total / (d.range_days || 1)).toLocaleString();

    var byDay = d.by_day || [];
    var max = byDay.reduce(function (m, x) { return Math.max(m, x.calls); }, 0) || 1;
    var chart = "", xaxis = "";
    // show at most ~45 bars so a 90-day range stays legible
    var step = Math.ceil(byDay.length / 45) || 1;
    byDay.forEach(function (x, i) {
      var h = Math.max(2, Math.round((x.calls / max) * 150));
      chart += '<div class="col" title="' + esc(x.day) + ": " + x.calls + ' queries, ' + x.uniques + ' users"><div class="bar" style="height:' + h + 'px"></div></div>';
      xaxis += "<span>" + (i % step === 0 ? esc(x.day.slice(5)) : "") + "</span>";
    });
    $("chart").innerHTML = chart || '<div style="color:var(--muted)">No data yet.</div>';
    $("xaxis").innerHTML = xaxis;

    row("byTool", d.by_tool, "tool");
    row("byArea", d.by_area, "area");
    row("byMast", d.by_masthead, "masthead");
  }

  function row(id, arr, key) {
    arr = arr || [];
    if (!arr.length) { $(id).innerHTML = '<tr><td colspan="2" style="color:var(--muted)">No data yet.</td></tr>'; return; }
    $(id).innerHTML = arr.map(function (x) {
      return "<tr><td>" + esc(x[key]) + '</td><td class="num">' + (x.calls || 0).toLocaleString() + "</td></tr>";
    }).join("");
  }
})();
</script>
</body>
</html>`;

export default async (req) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
};
