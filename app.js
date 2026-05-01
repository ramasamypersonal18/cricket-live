// ================================================
//  app.js  –  Homepage logic (index.html)
// ================================================

// ---- State ----
let allMatches    = [];
let activeTab     = "live";
let countdown     = CONFIG.REFRESH_INTERVAL;
let refreshTimer  = null;
let countdownTimer = null;

// ---- DOM refs ----
const apiModal        = document.getElementById("apiModal");
const apiKeyInput     = document.getElementById("apiKeyInput");
const saveKeyBtn      = document.getElementById("saveKeyBtn");
const apiKeyError     = document.getElementById("apiKeyError");
const changeKeyBtn    = document.getElementById("changeKeyBtn");
const refreshBtn      = document.getElementById("refreshBtn");
const refreshCountEl  = document.getElementById("refreshCountdown");
const apiUsageBar     = document.getElementById("apiUsageBar");
const apiUsageText    = document.getElementById("apiUsageText");
const usageFill       = document.getElementById("usageFill");

const panels = {
  live:     document.getElementById("panel-live"),
  upcoming: document.getElementById("panel-upcoming"),
  recent:   document.getElementById("panel-recent"),
};

// ---- Init ----
document.addEventListener("DOMContentLoaded", () => {
  if (!Api.hasKey()) {
    showModal();
  } else {
    init();
  }

  // Tab clicks
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Change API key
  changeKeyBtn.addEventListener("click", showModal);

  // Manual refresh
  refreshBtn.addEventListener("click", () => {
    resetCountdown();
    loadData();
  });

  // Save API key
  saveKeyBtn.addEventListener("click", saveApiKey);
  apiKeyInput.addEventListener("keydown", e => { if (e.key === "Enter") saveApiKey(); });
});

function init() {
  loadData();
  startCountdown();
}

// ---- API Key Modal ----
function showModal() {
  stopTimers();
  apiModal.classList.remove("hidden");
  apiKeyInput.value = Api.getKey();
  setTimeout(() => apiKeyInput.focus(), 100);
}

function hideModal() {
  apiModal.classList.add("hidden");
}

function saveApiKey() {
  const key = apiKeyInput.value.trim();
  if (!key || key.length < 10) {
    apiKeyError.classList.remove("hidden");
    return;
  }
  apiKeyError.classList.add("hidden");
  Api.saveKey(key);
  hideModal();
  init();
}

// ---- Load Data ----
async function loadData() {
  renderLoadingState();

  try {
    // Fetch live matches for live tab, all matches for others
    const [liveResult, allResult] = await Promise.all([
      Api.fetchLiveMatches(),
      Api.fetchAllMatches(),
    ]);

    const liveIds   = new Set(liveResult.matches.map(m => m.id));
    const liveData  = liveResult.matches;
    const allData   = allResult.matches;

    // Upcoming: matchStarted = false
    const upcoming  = allData.filter(m => !m.matchStarted && !m.matchEnded);
    // Recent: ended matches
    const recent    = allData.filter(m => m.matchEnded);

    allMatches = { live: liveData, upcoming, recent };

    renderAllPanels();
    updateUsageBar(liveResult.usage || allResult.usage);

  } catch (err) {
    if (err.message === "INVALID_KEY") {
      Api.clearKey();
      showModal();
      apiKeyError.classList.remove("hidden");
      apiKeyError.textContent = "⚠️ Invalid API key — please check and try again.";
      return;
    }
    renderError(err.message);
  }
}

// ---- Render ----
function renderLoadingState() {
  Object.values(panels).forEach(p => {
    p.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading matches…</div>`;
  });
}

function renderError(msg) {
  const html = `<div class="error-state"><div class="empty-icon">⚠️</div><div class="empty-title">Something went wrong</div><p>${msg}</p></div>`;
  Object.values(panels).forEach(p => { p.innerHTML = html; });
}

function renderAllPanels() {
  renderPanel("live",     allMatches.live,     "No live matches right now 🏟️",     "Matches will appear here when in progress.");
  renderPanel("upcoming", allMatches.upcoming, "No upcoming matches found 📅",       "Check back later for scheduled matches.");
  renderPanel("recent",   allMatches.recent,   "No recent matches found 🕐",         "Finished matches will appear here.");
}

function renderPanel(tabName, matches, emptyTitle, emptyDesc) {
  const panel = panels[tabName];
  if (!matches || matches.length === 0) {
    panel.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${tabName === "live" ? "🏟️" : tabName === "upcoming" ? "📅" : "🕐"}</div>
        <div class="empty-title">${emptyTitle}</div>
        <p>${emptyDesc}</p>
      </div>`;
    return;
  }

  const heading = `<div class="section-heading"><span>${matches.length}</span> ${tabName === "live" ? "Live" : tabName === "upcoming" ? "Upcoming" : "Recent"} Matches</div>`;
  const cards   = matches.map(m => buildMatchCard(m, tabName)).join("");
  panel.innerHTML = heading + cards;
}

// ---- Build a single match card ----
function buildMatchCard(match, tabType) {
  const title  = match.name || "Unknown Match";
  const typeBadge = buildTypeBadge(match.matchType);
  const statusBadge = buildStatusBadge(tabType);

  let scoresHtml = "";
  if (match.score && match.score.length > 0) {
    scoresHtml = `<div class="scores-block">` +
      match.score.map(s => {
        const teamShort = s.inning.replace(" Inning 1", "").replace(" Inning 2", " (2nd)");
        const runs = `${s.r ?? 0}/${s.w ?? 0}`;
        const overs = s.o ? `(${s.o} ov)` : "";
        return `<div class="score-row">
          <span class="team-name">${escHtml(teamShort)}</span>
          <span>
            <span class="team-score">${runs}</span>
            <span class="team-overs">${overs}</span>
          </span>
        </div>`;
      }).join("") +
      `</div>`;
  } else if (tabType === "upcoming" && match.teams) {
    scoresHtml = `<div class="upcoming-info">
      <div style="display:flex;gap:10px;margin-bottom:6px;">
        ${match.teams.map(t => `<span style="background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:4px 10px;font-weight:600;">${escHtml(t)}</span>`).join('<span style="align-self:center;color:var(--text3);">vs</span>')}
      </div>
      <div class="upcoming-datetime">${formatDateTime(match.dateTimeGMT)}</div>
      ${match.venue ? `<div class="upcoming-venue">📍 ${escHtml(match.venue)}</div>` : ""}
    </div>`;
  }

  const status = match.status || "";
  const isWinner = status.toLowerCase().includes("won");
  const statusClass = isWinner ? "match-status highlight" : "match-status";

  const dateStr = match.date ? formatDate(match.date) : "";

  return `
    <div class="match-card ${tabType}-card" onclick="goToMatch('${match.id}')">
      <div class="card-top">
        <div class="match-title">${escHtml(title)}</div>
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
          ${typeBadge}
          ${statusBadge}
        </div>
      </div>
      ${scoresHtml}
      <div class="card-footer">
        <div class="${statusClass}">${escHtml(status)}</div>
        <div class="match-meta">${dateStr}</div>
        <div class="view-link">View →</div>
      </div>
    </div>`;
}

function buildTypeBadge(matchType) {
  if (!matchType) return "";
  const t = matchType.toLowerCase();
  const cls = t === "test" ? "badge-test" : t === "odi" ? "badge-odi" : t.includes("t20") ? "badge-t20" : "badge-recent";
  return `<span class="match-badge ${cls}">${matchType.toUpperCase()}</span>`;
}

function buildStatusBadge(tabType) {
  if (tabType === "live")     return `<span class="match-badge badge-live"><span class="live-dot"></span> LIVE</span>`;
  if (tabType === "upcoming") return `<span class="match-badge badge-upcoming">UPCOMING</span>`;
  return `<span class="match-badge badge-recent">FINISHED</span>`;
}

// ---- Tab switching ----
function switchTab(name) {
  activeTab = name;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  Object.entries(panels).forEach(([k, p]) => p.classList.toggle("hidden", k !== name));
}

// ---- Countdown & auto-refresh ----
function startCountdown() {
  countdown = CONFIG.REFRESH_INTERVAL;
  countdownTimer = setInterval(() => {
    countdown--;
    if (refreshCountEl) refreshCountEl.textContent = countdown;
    if (countdown <= 0) {
      resetCountdown();
      loadData();
    }
  }, 1000);
}

function resetCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  countdown = CONFIG.REFRESH_INTERVAL;
  if (refreshCountEl) refreshCountEl.textContent = countdown;
  startCountdown();
  refreshBtn.classList.add("spinning");
  setTimeout(() => refreshBtn.classList.remove("spinning"), 600);
}

function stopTimers() {
  if (countdownTimer) clearInterval(countdownTimer);
  if (refreshTimer)   clearInterval(refreshTimer);
}

// ---- Usage bar ----
function updateUsageBar(info) {
  if (!info) return;
  const used  = info.hitsUsed  ?? info.hitsToday ?? 0;
  const limit = info.hitsLimit ?? 100;
  apiUsageBar.classList.remove("hidden");
  apiUsageText.textContent = `${used} / ${limit} API calls used today`;
  const pct = Math.min((used / limit) * 100, 100);
  usageFill.style.width = pct + "%";
  usageFill.style.background = pct > 80 ? "var(--red)" : pct > 50 ? "var(--yellow)" : "var(--green)";
}

// ---- Navigation ----
function goToMatch(id) {
  window.location.href = `match.html?id=${id}`;
}

// ---- Helpers ----
function escHtml(str) {
  if (!str) return "";
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch { return dateStr; }
}

function formatDateTime(dtStr) {
  if (!dtStr) return "";
  try {
    return new Date(dtStr).toLocaleString("en-GB", {
      weekday: "short", day: "numeric", month: "short",
      hour: "2-digit", minute: "2-digit", timeZoneName: "short"
    });
  } catch { return dtStr; }
}
