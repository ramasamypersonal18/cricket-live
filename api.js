// ================================================
//  api.js  –  All CricAPI calls in one place
// ================================================

const Api = (() => {

  // ---- API Key management ----
  function getKey() {
    return CONFIG.API_KEY || localStorage.getItem("cricapi_key") || "";
  }
  function saveKey(key) {
    localStorage.setItem("cricapi_key", key);
  }
  function clearKey() {
    localStorage.removeItem("cricapi_key");
  }
  function hasKey() {
    return !!getKey();
  }

  // ---- Core fetch helper ----
  async function get(endpoint, params = {}) {
    const key = getKey();
    if (!key) throw new Error("NO_API_KEY");

    const url = new URL(`${CONFIG.BASE_URL}/${endpoint}`);
    url.searchParams.set("apikey", key);
    url.searchParams.set("offset", params.offset ?? 0);
    if (params.id) url.searchParams.set("id", params.id);

    const resp = await fetch(url.toString());
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

    const data = await resp.json();

    if (data.status === "failure") {
      if (data.reason?.toLowerCase().includes("api")) {
        throw new Error("INVALID_KEY");
      }
      throw new Error(data.reason || "API error");
    }
    return data;
  }

  // ---- Public API methods ----

  /**
   * Fetch all matches (live + recent + upcoming combined)
   * We call /matches which returns everything, then split by status
   */
  async function fetchAllMatches() {
    const data = await get("matches", { offset: 0 });
    return {
      matches: data.data || [],
      usage:   data.info  || null,
    };
  }

  /**
   * Fetch current/live matches only
   */
  async function fetchLiveMatches() {
    const data = await get("currentMatches", { offset: 0 });
    return {
      matches: data.data || [],
      usage:   data.info  || null,
    };
  }

  /**
   * Fetch full scorecard for a single match
   */
  async function fetchScorecard(matchId) {
    const data = await get("match_scorecard", { id: matchId });
    return data.data || null;
  }

  /**
   * Fetch basic match info (faster, no scorecard detail)
   */
  async function fetchMatchInfo(matchId) {
    const data = await get("match_info", { id: matchId });
    return data.data || null;
  }

  return { getKey, saveKey, clearKey, hasKey, fetchAllMatches, fetchLiveMatches, fetchScorecard, fetchMatchInfo };
})();
