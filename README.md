# 🏏 CricLive — Live Cricket Scores Website

A clean, fast cricket scores website built with vanilla HTML/CSS/JS.
Powered by [CricAPI](https://www.cricapi.com/) — deploys to Vercel in one click.

## Features
- ✅ Live match scores (auto-refresh every 30 seconds)
- ✅ Match scorecard — batting & bowling details
- ✅ Upcoming matches with date/venue
- ✅ Recently finished matches
- ✅ Dark theme, mobile responsive
- ✅ API usage tracker (100 calls/day free)

---

## 🚀 Quick Start (5 steps)

### Step 1 — Get a Free API Key
1. Go to [https://www.cricapi.com/](https://www.cricapi.com/)
2. Click **Sign Up** → verify email
3. Copy your API key from the dashboard

### Step 2 — Clone this repo
```bash
git clone https://github.com/YOUR_USERNAME/cricket-live.git
cd cricket-live
```

### Step 3 — Add your API key (two options)

**Option A — Enter in browser (Recommended)**
Leave `js/config.js` as-is. When you open the site, it will ask for your key.
Your key is saved in browser `localStorage` only — never exposed in code.

**Option B — Hardcode for personal use**
Open `js/config.js` and set:
```js
const CONFIG = {
  API_KEY: "your_api_key_here",
  ...
}
```
> ⚠️ If you use Option B, add `js/config.js` to `.gitignore` before pushing to GitHub!

### Step 4 — Test locally
Just open `index.html` in your browser. No server needed!

### Step 5 — Deploy to Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy (run from project folder)
vercel

# Follow prompts — select "Other" for framework
# Your site will be live at: https://your-project.vercel.app
```

**Or deploy via Vercel Dashboard (no CLI needed):**
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Click **Deploy** — done! 🎉

---

## 📁 Project Structure

```
cricket-live/
├── index.html        ← Homepage (Live / Upcoming / Recent tabs)
├── match.html        ← Match scorecard detail page
├── css/
│   └── style.css     ← All styles (dark theme)
├── js/
│   ├── config.js     ← API key & settings
│   ├── api.js        ← All CricAPI fetch calls
│   ├── app.js        ← Homepage logic
│   └── match.js      ← Scorecard page logic
├── vercel.json       ← Vercel deploy config
└── README.md
```

---

## ⚙️ Configuration (js/config.js)

| Option | Default | Description |
|--------|---------|-------------|
| `API_KEY` | `""` | Your CricAPI key |
| `REFRESH_INTERVAL` | `30` | Auto-refresh in seconds |
| `PAGE_SIZE` | `15` | Matches to load per tab |

---

## 🔌 CricAPI Endpoints Used

| Endpoint | What it does |
|----------|-------------|
| `/currentMatches` | Live matches in progress |
| `/matches` | All matches (live + upcoming + recent) |
| `/match_scorecard` | Full batting & bowling scorecard |
| `/match_info` | Basic match info (fallback) |

---

## 📈 Upgrading Beyond 100 calls/day

CricAPI paid plans start at **$5/month** for 1000 calls/day.
For a production site with many users, consider:
- Caching API responses in a backend (Node.js/Python)
- Using Vercel Edge Functions to proxy calls server-side
- Upgrading to a higher CricAPI tier

---

## 🛠️ Built With

- Pure HTML + CSS + JavaScript (no frameworks)
- [CricAPI v1](https://www.cricapi.com/)
- Deployed on [Vercel](https://vercel.com)

---

## 📄 License

MIT — free to use and modify.
