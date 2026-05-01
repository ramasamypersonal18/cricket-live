// ================================================
//  match.js  –  Match scorecard page (match.html)
// ================================================

let matchId     = null;
let matchData   = null;
let activeInning = 0;

document.addEventListener("DOMContentLoaded", () => {
  // Get match id from URL ?id=xxx
  const params = new URLSearchParams(window.location.search);
  matchId = params.get("id");

  if (!matchId) {
    renderError("No match ID provided. <a href='index.html'>Go back</a>");
    return;
  }

  if (!Api.hasKey()) {
    window.location.href = "index.html";
    return;
  }

  document.getElementById("refreshBtn").addEventListener("click", loadMatch);

  loadMatch();
});

// ---- Load match data ----
async function loadMatch() {
  document.getElementById("matchHeader").innerHTML     = loadingSkeleton();
  document.getElementById("scorecardContent").innerHTML = loadingSkeleton();
  document.getElementById("scorecardTabs").classList.add("hidden");

  try {
    // Try scorecard first (richer data), fall back to match_info
    let data = null;
    try {
      data = await Api.fetchScorecard(matchId);
    } catch (e) {
      data = await Api.fetchMatchInfo(matchId);
    }

    if (!data) {
      renderError("Match data not found.");
      return;
    }

    matchData = data;
    renderMatchHeader(data);
    renderScorecard(data);

  } catch (err) {
    if (err.message === "INVALID_KEY" || err.message === "NO_API_KEY") {
      window.location.href = "index.html";
      return;
    }
    renderError(err.message);
  }
}

// ---- Render match header ----
function renderMatchHeader(d) {
  const title    = d.name         || "Unknown Match";
  const venue    = d.venue        || "";
  const status   = d.status       || "";
  const toss     = d.tossWinner   ? `🪙 Toss: ${d.tossWinner} chose to ${d.tossChoice}` : "";
  const typeBadge = d.matchType   ? `<span class="match-badge badge-${d.matchType.toLowerCase()}">${d.matchType.toUpperCase()}</span>` : "";
  const dateStr  = d.dateTimeGMT  ? formatDateTime(d.dateTimeGMT) : (d.date || "");

  let scoresHtml = "";
  if (d.score && d.score.length > 0) {
    scoresHtml = `<div class="mh-scores">` +
      d.score.map(s => {
        const inningLabel = s.inning || "";
        const teamName    = inningLabel.replace(" Inning 1", "").replace(" Inning 2", "");
        const inningNum   = inningLabel.includes("Inning 2") ? "2nd Innings" : "1st Innings";
        return `<div class="mh-score-box">
          <div class="mh-team">${escHtml(teamName)}</div>
          <div class="mh-runs">${s.r ?? 0}/${s.w ?? 0}</div>
          <div class="mh-inning">${inningNum} ${s.o ? `· ${s.o} overs` : ""}</div>
        </div>`;
      }).join("") +
      `</div>`;
  }

  document.getElementById("matchHeader").innerHTML = `
    <div class="mh-series">${typeBadge} ${dateStr ? `· ${escHtml(dateStr)}` : ""}</div>
    <div class="mh-title">${escHtml(title)}</div>
    ${venue ? `<div class="mh-venue">📍 ${escHtml(venue)}</div>` : ""}
    ${status ? `<div class="mh-status">📢 ${escHtml(status)}</div>` : ""}
    ${scoresHtml}
    ${toss ? `<div class="mh-toss">${escHtml(toss)}</div>` : ""}
  `;
}

// ---- Render scorecard ----
function renderScorecard(d) {
  // scorecard key contains innings arrays
  const scorecard = d.scorecard;

  if (!scorecard || scorecard.length === 0) {
    // Fallback: show just scores if no scorecard detail
    document.getElementById("scorecardContent").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-title">Detailed scorecard not available yet</div>
        <p>Scorecard appears once the match has started.</p>
      </div>`;
    return;
  }

  // Build inning tabs
  const tabsEl = document.getElementById("scorecardTabs");
  tabsEl.classList.remove("hidden");
  tabsEl.innerHTML = scorecard.map((inning, i) => {
    const shortName = (inning.batting || `Inning ${i + 1}`).replace(" Inning 1","").replace(" Inning 2"," (2nd)");
    return `<button class="tab-btn ${i === activeInning ? "active" : ""}" onclick="switchInning(${i})">${escHtml(shortName)}</button>`;
  }).join("");

  renderInning(scorecard[activeInning]);
}

function switchInning(i) {
  activeInning = i;
  document.querySelectorAll("#scorecardTabs .tab-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
  renderInning(matchData.scorecard[i]);
}

function renderInning(inning) {
  if (!inning) return;

  const battingHtml  = buildBattingTable(inning);
  const bowlingHtml  = buildBowlingTable(inning);

  document.getElementById("scorecardContent").innerHTML = battingHtml + bowlingHtml;
}

// ---- Batting table ----
function buildBattingTable(inning) {
  const batters = inning.batsman || inning.batting_v2 || [];
  if (batters.length === 0) return `<p style="color:var(--text2);padding:12px">Batting data not available.</p>`;

  const rows = batters.map(b => {
    const runs  = b.r  ?? b.runs ?? "-";
    const balls = b.b  ?? b.balls ?? "-";
    const fours = b["4s"] ?? b.fours ?? "-";
    const sixes = b["6s"] ?? b.sixes ?? "-";
    const sr    = b.sr ?? (balls && balls !== "-" && runs !== "-" ? ((runs/balls)*100).toFixed(1) : "-");
    const isHighScore = runs !== "-" && Number(runs) >= 50;

    return `<tr>
      <td>
        <div class="sc-player">${escHtml(b.name || b.batsman || "")}</div>
        <div class="sc-how-out">${escHtml(b.dismissal || b["how_out"] || "batting")}</div>
      </td>
      <td class="${isHighScore ? "sc-highlight" : ""}">${runs}</td>
      <td>${balls}</td>
      <td>${fours}</td>
      <td>${sixes}</td>
      <td>${sr}</td>
    </tr>`;
  }).join("");

  // Extras & total
  const extras = inning.extras ?? "";
  const total  = inning.total  || "";

  return `
    <div class="scorecard-section">
      <div class="scorecard-inning-title">🏏 Batting — ${escHtml(inning.batting || "")}</div>
      <div class="sc-table-wrap">
        <table class="sc-table">
          <thead><tr>
            <th style="width:45%">Batter</th>
            <th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th>
          </tr></thead>
          <tbody>
            ${rows}
            ${extras ? `<tr><td class="sc-extras" colspan="2">Extras: ${escHtml(String(extras))}</td><td colspan="4"></td></tr>` : ""}
            ${total  ? `<tr class="sc-total"><td colspan="2"><strong>Total: ${escHtml(String(total))}</strong></td><td colspan="4"></td></tr>` : ""}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ---- Bowling table ----
function buildBowlingTable(inning) {
  const bowlers = inning.bowler || inning.bowling_v2 || [];
  if (bowlers.length === 0) return "";

  const rows = bowlers.map(b => {
    const wickets = b.w ?? b.wickets ?? "-";
    const isHighWicket = wickets !== "-" && Number(wickets) >= 3;
    return `<tr>
      <td><div class="sc-player">${escHtml(b.name || b.bowler || "")}</div></td>
      <td>${b.o ?? b.overs ?? "-"}</td>
      <td>${b.m ?? b.maidens ?? "-"}</td>
      <td>${b.r ?? b.runs ?? "-"}</td>
      <td class="${isHighWicket ? "sc-highlight" : ""}">${wickets}</td>
      <td>${b.eco ?? b.economy ?? "-"}</td>
    </tr>`;
  }).join("");

  return `
    <div class="scorecard-section">
      <div class="scorecard-inning-title">⚾ Bowling</div>
      <div class="sc-table-wrap">
        <table class="sc-table">
          <thead><tr>
            <th style="width:45%">Bowler</th>
            <th>O</th><th>M</th><th>R</th><th>W</th><th>ECO</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
}

// ---- Loading skeleton ----
function loadingSkeleton() {
  return `<div class="loading-state"><div class="spinner"></div>Loading match data…</div>`;
}

// ---- Error ----
function renderError(msg) {
  document.getElementById("matchHeader").innerHTML = `
    <div class="error-state"><div class="empty-icon">⚠️</div><div class="empty-title">Error</div><p>${msg}</p></div>`;
  document.getElementById("scorecardContent").innerHTML = "";
}

// ---- Helpers ----
function escHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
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
