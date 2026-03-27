const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const renderIndex = () => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Claw Control Center</title>
    <style>
      :root {
        color-scheme: dark;
        --bg-top: #201a17;
        --bg-bottom: #0e0c0c;
        --panel: rgba(28, 24, 22, 0.84);
        --panel-strong: rgba(38, 30, 27, 0.92);
        --panel-soft: rgba(255, 255, 255, 0.04);
        --line: rgba(255, 243, 228, 0.12);
        --text: #f5ede1;
        --muted: #ccbeae;
        --accent: #f19c5a;
        --accent-soft: rgba(241, 156, 90, 0.14);
        --healthy: #59d896;
        --warning: #efbc59;
        --danger: #f27474;
        --info: #79a8ff;
        --shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        min-width: 320px;
        font-family: "IBM Plex Sans", "Segoe UI", sans-serif;
        color: var(--text);
        background:
          radial-gradient(circle at top left, rgba(241, 156, 90, 0.16), transparent 24%),
          radial-gradient(circle at top right, rgba(121, 168, 255, 0.18), transparent 22%),
          linear-gradient(180deg, var(--bg-top) 0%, var(--bg-bottom) 100%);
      }

      button, select {
        font: inherit;
      }

      button {
        border: 0;
        cursor: pointer;
      }

      .shell {
        width: min(1380px, calc(100% - 1rem));
        margin: 0 auto;
        padding: 0.75rem 0 1.5rem;
      }

      .hero, .panel, .summary-card {
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(18px);
      }

      .hero {
        display: grid;
        gap: 1rem;
        grid-template-columns: 1.8fr 1fr;
        padding: 1rem;
        border-radius: 28px;
        background: linear-gradient(135deg, rgba(53, 38, 31, 0.96), rgba(20, 17, 16, 0.92));
      }

      h1, h2, h3, p {
        margin: 0;
      }

      h1, h2 {
        font-family: "IBM Plex Serif", Georgia, serif;
      }

      h1 {
        font-size: clamp(2rem, 5vw, 4rem);
        line-height: 0.92;
        max-width: 10ch;
      }

      .eyebrow {
        margin-bottom: 0.4rem;
        color: var(--accent);
        font-size: 0.76rem;
        text-transform: uppercase;
        letter-spacing: 0.14em;
      }

      .lede, .muted, .session-card p, .attention-item p, .relationship-card p, .log-entry p {
        color: var(--muted);
      }

      .lede {
        margin-top: 0.9rem;
        max-width: 58ch;
        line-height: 1.5;
      }

      .chip-row, .summary-grid, .toolbar, .filter-row, .session-meta, .session-stats, .detail-grid, .tag-row {
        display: flex;
        gap: 0.55rem;
        flex-wrap: wrap;
      }

      .chip-row {
        margin-top: 1rem;
      }

      .chip, .filter, .tag, .mini-stat, select {
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.05);
        color: inherit;
        padding: 0.45rem 0.75rem;
      }

      .phone-card {
        padding: 1rem;
        border-radius: 22px;
        background: linear-gradient(180deg, rgba(241, 156, 90, 0.16), rgba(255, 255, 255, 0.04));
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .phone-card strong {
        display: block;
        font-size: 1.1rem;
        margin-top: 0.3rem;
      }

      .dashboard {
        display: grid;
        gap: 1rem;
        margin-top: 1rem;
      }

      .summary-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .summary-card {
        min-height: 110px;
        padding: 1rem;
        border-radius: 22px;
        background: var(--panel-soft);
      }

      .summary-card span {
        color: var(--muted);
        font-size: 0.82rem;
      }

      .summary-card strong {
        display: block;
        margin-top: 0.5rem;
        font-size: clamp(1.85rem, 4vw, 2.75rem);
      }

      .summary-card[data-tone="healthy"] strong { color: var(--healthy); }
      .summary-card[data-tone="warning"] strong { color: var(--warning); }
      .summary-card[data-tone="danger"] strong { color: var(--danger); }
      .summary-card[data-tone="info"] strong { color: var(--info); }

      .panel {
        padding: 1rem;
        border-radius: 24px;
        background: var(--panel);
      }

      .panel-strong {
        background: var(--panel-strong);
      }

      .panel-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        margin-bottom: 1rem;
      }

      .panel-head h2 {
        font-size: 1.35rem;
      }

      .attention-list, .session-list, .relationship-list, .log-list {
        display: grid;
        gap: 0.75rem;
      }

      .attention-list {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .attention-item, .session-card, .relationship-card, .log-entry {
        width: 100%;
        padding: 0.9rem;
        text-align: left;
        color: inherit;
        border-radius: 20px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }

      .attention-item {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
      }

      .content-grid {
        display: grid;
        gap: 1rem;
        grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr);
      }

      .toolbar {
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }

      .toolbar-actions {
        display: flex;
        gap: 0.55rem;
        flex-wrap: wrap;
      }

      .primary {
        background: rgba(241, 156, 90, 0.18);
        color: var(--text);
        padding: 0.7rem 0.95rem;
        border-radius: 16px;
        border: 1px solid rgba(241, 156, 90, 0.28);
      }

      .session-card.is-selected {
        background: rgba(241, 156, 90, 0.1);
        border-color: rgba(241, 156, 90, 0.36);
      }

      .session-head, .row-between {
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
        align-items: flex-start;
      }

      .session-card h3, .relationship-card h3 {
        font-size: 1rem;
      }

      .session-meta, .session-stats {
        margin-top: 0.75rem;
      }

      .status, .tone {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        border-radius: 999px;
        padding: 0.32rem 0.65rem;
        font-size: 0.78rem;
        text-transform: capitalize;
      }

      .status-healthy {
        background: rgba(89, 216, 150, 0.14);
        color: var(--healthy);
      }

      .status-warning {
        background: rgba(239, 188, 89, 0.14);
        color: var(--warning);
      }

      .status-danger {
        background: rgba(242, 116, 116, 0.14);
        color: var(--danger);
      }

      .status-info {
        background: rgba(121, 168, 255, 0.14);
        color: var(--info);
      }

      .detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        margin-bottom: 0.9rem;
      }

      .detail-item {
        padding: 0.85rem;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.03);
      }

      .detail-item span, .tiny, .log-meta {
        display: block;
        color: var(--muted);
        font-size: 0.82rem;
      }

      .detail-item strong {
        display: block;
        margin-top: 0.35rem;
        overflow-wrap: anywhere;
      }

      .tag {
        display: inline-flex;
        align-items: center;
      }

      pre {
        margin: 0;
        padding: 0.95rem;
        border-radius: 18px;
        background: #130f0f;
        border: 1px solid rgba(255, 255, 255, 0.08);
        color: #e6fbf5;
        overflow: auto;
        font-family: "IBM Plex Mono", "Iosevka", monospace;
        font-size: 0.79rem;
        line-height: 1.45;
      }

      .relationship-list {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .footer {
        margin-top: 0.5rem;
        color: var(--muted);
        text-align: center;
        font-size: 0.9rem;
      }

      @media (max-width: 1040px) {
        .hero, .content-grid, .summary-grid, .attention-list, .relationship-list {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 720px) {
        .shell {
          width: min(100% - 0.75rem, 100%);
        }

        .hero, .panel, .summary-card {
          border-radius: 22px;
        }

        .session-head, .row-between, .panel-head, .toolbar {
          flex-direction: column;
        }

        .detail-grid {
          grid-template-columns: 1fr;
        }

        h1 {
          max-width: 12ch;
        }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <header class="hero">
        <section>
          <div class="eyebrow">Claw Control Center</div>
          <h1>See what is running, blocked, or drifting.</h1>
          <p class="lede">Mobile-friendly monitoring for tmux, Codex, Claude, and OpenClaw sessions. Read-only by default, self-hosted, and usable without squinting at terminal garbage from a phone.</p>
          <div class="chip-row" id="hero-meta"></div>
        </section>
        <aside class="phone-card">
          <div class="eyebrow">Phone Posture</div>
          <strong>Private network first</strong>
          <p class="muted">LAN or Tailscale is the sane path. Public exposure without a tighter auth boundary is a bad idea.</p>
        </aside>
      </header>

      <section class="dashboard">
        <section class="summary-grid" id="summary"></section>

        <section class="panel" id="attention-panel">
          <div class="panel-head">
            <div>
              <div class="eyebrow">Attention</div>
              <h2>What needs eyes now</h2>
            </div>
          </div>
          <div class="attention-list" id="attention-list"></div>
        </section>

        <section class="content-grid">
          <section class="panel">
            <div class="toolbar">
              <div>
                <div class="eyebrow">Sessions</div>
                <h2>Live inventory</h2>
              </div>
              <div class="toolbar-actions">
                <select id="status-filter" aria-label="Filter by status"></select>
                <select id="source-filter" aria-label="Filter by source"></select>
                <button class="primary" id="refresh">Refresh</button>
              </div>
            </div>
            <div class="session-list" id="session-list"></div>
          </section>

          <section class="detail-column">
            <section class="panel panel-strong">
              <div class="panel-head">
                <div>
                  <div class="eyebrow">Selected Session</div>
                  <h2 id="detail-title">Nothing selected</h2>
                </div>
                <div id="detail-status"></div>
              </div>
              <div class="detail-grid" id="detail-grid"></div>
              <div class="tag-row" id="detail-tags"></div>
            </section>

            <section class="panel">
              <div class="panel-head">
                <div>
                  <div class="eyebrow">Logs</div>
                  <h2>Recent output</h2>
                </div>
              </div>
              <pre id="detail-logs">Select a session to view logs.</pre>
            </section>
          </section>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div>
              <div class="eyebrow">Relationships</div>
              <h2>Linked sessions</h2>
            </div>
          </div>
          <div class="relationship-list" id="relationship-list"></div>
        </section>
      </section>

      <p class="footer">Read-only first. Session control can wait until visibility and network boundaries stop being sketchy.</p>
    </main>

    <script>
      const token = new URLSearchParams(window.location.search).get("token");
      const state = {
        payload: null,
        selectedId: null,
        statusFilter: "all",
        sourceFilter: "all",
        logsById: new Map()
      };

      const esc = (value) => String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

      const fetchJson = async (path) => {
        const headers = token ? { Authorization: \`Bearer \${token}\` } : {};
        const response = await fetch(path, { headers });
        if (!response.ok) {
          throw new Error(\`\${response.status} \${response.statusText}\`);
        }
        return response.json();
      };

      const toneForStatus = (status) => {
        if (["active", "running", "attached"].includes(status)) return "healthy";
        if (["dead", "zombie", "stopped"].includes(status)) return "danger";
        if (["idle"].includes(status)) return "warning";
        return "info";
      };

      const needsAttention = (session) => ["dead", "zombie", "stopped"].includes(session.status);

      const labelForStatus = (status) => status || "unknown";

      const badge = (label, tone) =>
        \`<span class="status status-\${tone}">\${esc(label)}</span>\`;

      const formatTime = (iso) => {
        if (!iso) return "unknown";
        const date = new Date(iso);
        return Number.isNaN(date.getTime()) ? "unknown" : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      };

      const describeRelationship = (session, allSessions) => {
        const related = [];

        if (session.parentPid) {
          const parent = allSessions.find((candidate) => candidate.pid === session.parentPid);
          if (parent) {
            related.push({ title: "Parent process", detail: parent.label || parent.name, meta: parent.id });
          }
        }

        const children = allSessions.filter((candidate) => candidate.parentPid && candidate.parentPid === session.pid);
        children.forEach((child) => {
          related.push({ title: "Child process", detail: child.label || child.name, meta: child.id });
        });

        const siblings = allSessions.filter(
          (candidate) =>
            candidate.id !== session.id &&
            session.sessionName &&
            candidate.sessionName === session.sessionName
        );
        siblings.forEach((sibling) => {
          related.push({ title: "Same tmux session", detail: sibling.label || sibling.name, meta: sibling.windowName || sibling.id });
        });

        const workspacePeers = allSessions.filter(
          (candidate) =>
            candidate.id !== session.id &&
            session.cwd &&
            candidate.cwd &&
            candidate.cwd === session.cwd
        );
        workspacePeers.forEach((peer) => {
          related.push({ title: "Same workspace", detail: peer.label || peer.name, meta: peer.id });
        });

        return related.slice(0, 8);
      };

      const summarize = (sessions) => {
        const totals = {
          total: sessions.length,
          healthy: 0,
          warning: 0,
          danger: 0,
          tmux: 0,
          attention: 0
        };

        sessions.forEach((session) => {
          const tone = toneForStatus(session.status);
          totals[tone] += 1;
          if (session.source === "tmux") totals.tmux += 1;
          if (needsAttention(session)) totals.attention += 1;
        });

        return totals;
      };

      const sortSessions = (sessions) => {
        const order = { danger: 0, warning: 1, healthy: 2, info: 3 };
        return [...sessions].sort((left, right) => {
          const toneDelta = order[toneForStatus(left.status)] - order[toneForStatus(right.status)];
          if (toneDelta !== 0) return toneDelta;
          return String(left.label || left.name).localeCompare(String(right.label || right.name));
        });
      };

      const renderSummary = (payload) => {
        const totals = summarize(payload.sessions);
        document.getElementById("hero-meta").innerHTML = [
          \`<span class="chip">\${esc(payload.host)}</span>\`,
          \`<span class="chip">\${payload.sessions.length} sessions</span>\`,
          \`<span class="chip">updated \${esc(formatTime(payload.generatedAt))}</span>\`,
          \`<span class="chip">\${totals.attention} need attention</span>\`
        ].join("");

        document.getElementById("summary").innerHTML = [
          { label: "Needs Attention", value: totals.attention, tone: totals.attention ? "warning" : "healthy" },
          { label: "Healthy / Running", value: totals.healthy, tone: "healthy" },
          { label: "Idle / Warning", value: totals.warning, tone: "warning" },
          { label: "tmux Sessions", value: totals.tmux, tone: "info" }
        ].map((item) => \`
          <article class="summary-card" data-tone="\${item.tone}">
            <span>\${esc(item.label)}</span>
            <strong>\${esc(item.value)}</strong>
          </article>
        \`).join("");
      };

      const populateFilters = (payload) => {
        const statusOptions = ["all", ...new Set(payload.sessions.map((session) => session.status).filter(Boolean))];
        const sourceOptions = ["all", ...new Set(payload.sessions.map((session) => session.source).filter(Boolean))];

        const statusEl = document.getElementById("status-filter");
        const sourceEl = document.getElementById("source-filter");

        statusEl.innerHTML = statusOptions.map((value) => \`<option value="\${esc(value)}">\${esc(value)}</option>\`).join("");
        sourceEl.innerHTML = sourceOptions.map((value) => \`<option value="\${esc(value)}">\${esc(value)}</option>\`).join("");

        statusEl.value = state.statusFilter;
        sourceEl.value = state.sourceFilter;
      };

      const getVisibleSessions = () => {
        if (!state.payload) return [];

        return sortSessions(state.payload.sessions.filter((session) => {
          const statusOk = state.statusFilter === "all" || session.status === state.statusFilter;
          const sourceOk = state.sourceFilter === "all" || session.source === state.sourceFilter;
          return statusOk && sourceOk;
        }));
      };

      const renderAttention = (payload) => {
        const attention = sortSessions(payload.sessions.filter(needsAttention));
        const el = document.getElementById("attention-list");

        if (!attention.length) {
          el.innerHTML = '<article class="relationship-card"><h3>No urgent failures</h3><p class="muted">Nothing is dead, zombie, or explicitly stopped right now.</p></article>';
          return;
        }

        el.innerHTML = attention.map((session) => \`
          <button class="attention-item" data-session-id="\${esc(session.id)}">
            <div>
              <strong>\${esc(session.label || session.name)}</strong>
              <p>\${esc(session.source)} · \${esc(labelForStatus(session.status))} · \${esc(session.elapsed || "recent")}</p>
            </div>
            \${badge(labelForStatus(session.status), toneForStatus(session.status))}
          </button>
        \`).join("");
      };

      const renderSessionList = () => {
        const sessions = getVisibleSessions();
        const selectedId = sessions.some((session) => session.id === state.selectedId)
          ? state.selectedId
          : sessions[0]?.id || null;
        state.selectedId = selectedId;

        const el = document.getElementById("session-list");

        if (!sessions.length) {
          el.innerHTML = '<article class="relationship-card"><h3>No matches</h3><p class="muted">The current filters hid everything.</p></article>';
          renderDetail(null);
          renderRelationships(null);
          return;
        }

        el.innerHTML = sessions.map((session) => \`
          <button class="session-card \${session.id === state.selectedId ? "is-selected" : ""}" data-session-id="\${esc(session.id)}">
            <div class="session-head">
              <div>
                <h3>\${esc(session.label || session.name)}</h3>
                <p>\${esc(session.args || session.command || "No command metadata")}</p>
              </div>
              \${badge(labelForStatus(session.status), toneForStatus(session.status))}
            </div>
            <div class="session-meta">
              <span class="tag">\${esc(session.source)}</span>
              <span class="tag">\${esc(session.kind || "unknown")}</span>
              \${session.sessionName ? \`<span class="tag">\${esc(session.sessionName)}</span>\` : ""}
              \${session.tty ? \`<span class="tag">\${esc(session.tty)}</span>\` : ""}
            </div>
            <div class="session-stats">
              \${session.cwd ? \`<span class="mini-stat">cwd: \${esc(session.cwd)}</span>\` : ""}
              \${session.elapsed ? \`<span class="mini-stat">age: \${esc(session.elapsed)}</span>\` : ""}
              \${session.pid ? \`<span class="mini-stat">pid: \${esc(session.pid)}</span>\` : ""}
            </div>
          </button>
        \`).join("");

        const selected = state.payload.sessions.find((session) => session.id === state.selectedId) || null;
        renderDetail(selected);
        renderRelationships(selected);
      };

      const renderDetail = async (session) => {
        document.getElementById("detail-title").textContent = session ? (session.label || session.name) : "Nothing selected";
        document.getElementById("detail-status").innerHTML = session
          ? badge(labelForStatus(session.status), toneForStatus(session.status))
          : "";

        const grid = document.getElementById("detail-grid");
        const tags = document.getElementById("detail-tags");
        const logs = document.getElementById("detail-logs");

        if (!session) {
          grid.innerHTML = "";
          tags.innerHTML = "";
          logs.textContent = "Select a session to view logs.";
          return;
        }

        grid.innerHTML = [
          ["Source", session.source],
          ["Kind", session.kind],
          ["Command", session.command || "unknown"],
          ["Elapsed", session.elapsed || "unknown"],
          ["tmux session", session.sessionName || "n/a"],
          ["TTY", session.tty || "n/a"],
          ["PID", session.pid || "n/a"],
          ["Workspace", session.cwd || "n/a"]
        ].map(([label, value]) => \`
          <div class="detail-item">
            <span>\${esc(label)}</span>
            <strong>\${esc(value)}</strong>
          </div>
        \`).join("");

        tags.innerHTML = [
          session.windowName ? \`<span class="tag">window: \${esc(session.windowName)}</span>\` : "",
          session.attached ? '<span class="tag">attached</span>' : "",
          session.processState ? \`<span class="tag">proc: \${esc(session.processState)}</span>\` : "",
          session.dimensions ? \`<span class="tag">\${esc(session.dimensions.width)}x\${esc(session.dimensions.height)}</span>\` : ""
        ].filter(Boolean).join("");

        const cachedLogs = state.logsById.get(session.id);
        logs.textContent = cachedLogs || (session.preview || []).join("\\n") || "No recent output";

        try {
          const payload = await fetchJson(\`/api/sessions/\${encodeURIComponent(session.id)}/logs?lines=120\`);
          const joined = (payload.logs || []).join("\\n") || "No recent output";
          state.logsById.set(session.id, joined);
          if (state.selectedId === session.id) {
            logs.textContent = joined;
          }
        } catch (error) {
          if (state.selectedId === session.id && !cachedLogs) {
            logs.textContent = \`Could not load logs: \${error.message}\`;
          }
        }
      };

      const renderRelationships = (session) => {
        const el = document.getElementById("relationship-list");

        if (!session || !state.payload) {
          el.innerHTML = '<article class="relationship-card"><h3>No session selected</h3><p class="muted">Pick a session to see process, tmux, and workspace links.</p></article>';
          return;
        }

        const related = describeRelationship(session, state.payload.sessions);
        if (!related.length) {
          el.innerHTML = '<article class="relationship-card"><h3>No obvious links</h3><p class="muted">Nothing shared by parent PID, tmux session, or workspace path.</p></article>';
          return;
        }

        el.innerHTML = related.map((item) => \`
          <article class="relationship-card">
            <div class="eyebrow">\${esc(item.title)}</div>
            <h3>\${esc(item.detail)}</h3>
            <p>\${esc(item.meta)}</p>
          </article>
        \`).join("");
      };

      const bindEvents = () => {
        document.getElementById("refresh").addEventListener("click", () => refresh());
        document.getElementById("status-filter").addEventListener("change", (event) => {
          state.statusFilter = event.target.value;
          renderSessionList();
        });
        document.getElementById("source-filter").addEventListener("change", (event) => {
          state.sourceFilter = event.target.value;
          renderSessionList();
        });

        document.body.addEventListener("click", (event) => {
          const sessionButton = event.target.closest("[data-session-id]");
          if (!sessionButton) return;
          state.selectedId = sessionButton.getAttribute("data-session-id");
          renderSessionList();
        });
      };

      const refresh = async () => {
        try {
          const payload = await fetchJson("/api/sessions");
          state.payload = payload;
          populateFilters(payload);
          renderSummary(payload);
          renderAttention(payload);
          renderSessionList();
        } catch (error) {
          document.getElementById("hero-meta").innerHTML = \`<span class="chip">API error: \${esc(error.message)}</span>\`;
          document.getElementById("summary").innerHTML = "";
          document.getElementById("attention-list").innerHTML = "";
          document.getElementById("session-list").innerHTML = "";
          document.getElementById("relationship-list").innerHTML = "";
          document.getElementById("detail-title").textContent = "Could not load sessions";
          document.getElementById("detail-status").innerHTML = "";
          document.getElementById("detail-grid").innerHTML = "";
          document.getElementById("detail-tags").innerHTML = "";
          document.getElementById("detail-logs").textContent = error.message;
        }
      };

      bindEvents();
      refresh();
      setInterval(refresh, 15000);
    </script>
  </body>
</html>`;

export { escapeHtml };
