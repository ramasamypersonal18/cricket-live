// ================================================
//  config.js  –  CricLive Configuration
// ================================================
//
//  Option A (Recommended for local dev):
//    Set your API key directly here:
//    const CONFIG = { API_KEY: "your_key_here", ... }
//
//  Option B (Recommended for Vercel / public GitHub):
//    Leave API_KEY as "" — the app will ask the user
//    to enter their key and store it in localStorage.
//    This way your key is NEVER committed to GitHub.
//
// ================================================

const CONFIG = {
  // Leave empty to use the in-app key entry prompt
  API_KEY: "",

  // CricAPI base URL (v1)
  BASE_URL: "https://api.cricapi.com/v1",

  // Auto-refresh interval in seconds (min recommended: 30)
  REFRESH_INTERVAL: 30,

  // How many matches to load per tab
  PAGE_SIZE: 15,
};
