# AGRI INTELLIGENCE

**SMART AGRICULTURE. SMARTER DECISIONS.**
Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine · HackIgnite 1.0 · PS02

A decision-support platform that helps farmers, traders and FPOs decide **where and when to sell**:
it ingests historical market records, forecasts prices with measured accuracy, detects surplus and
shortage, ranks markets by **net revenue after transport**, and runs what-if scenarios. Observed,
forecast, simulated and synthetic values are always labelled.

Scope: **39 crops** (23 vegetables, 16 fruits) × **Hubballi, Bengaluru, Belagavi** markets (plus 7
nearby towns as selling origins). Units: **₹ / quintal**, **quintals**. Interface in **English,
ಕನ್ನಡ, हिन्दी, తెలుగు, मराठी, தமிழ் and മലയാളം**, with a simple **Farmer view** and an **Advanced view**.

Market prices can come from an automatic, free government feed (AGMARKNET via Data.gov.in, needs an
API key) or from CSV uploads — at the same time, never mixed silently.

---

## Features (all backed by real backend logic)

| # | Feature | What it does | Where |
|---|---------|--------------|-------|
| 1 | Historical data ingestion & normalisation | CSV upload → **preview before import** → row-level error report (line, column, problem) → import. Detects units from headers (kg / tonne → quintal), removes exact duplicates, rejects or keeps-first conflicting duplicates (your choice), optional interpolation of short gaps (flagged as *filled*), outlier warnings that never change data. Dataset history, activate/delete, **cleaned-CSV download**. Invalid data is never silently modified. | Data Management |
| 2 | Price forecasting | Five methods (last price baseline, same-day-last-week, 7-day average, ARIMA, Random Forest) are **backtested on held-out dates** (rolling origin); the lowest-MAE method is used. Shows history + forecast + 80 % range, MAE / RMSE / MAPE vs the naive baseline, a plain-language explanation and limitations. 7 or 14 days; compares all 3 markets. | Price Prediction, Advanced Analytics |
| 3 | Supply-demand mismatch | Arrivals vs demand (your configured demand, else normal arrivals for the same season last year). Alerts: **excess supply, price-crash risk, wastage risk (shelf life × storage), shortage**, each with severity, explanation and the rule that fired. Thresholds are editable. | Supply & Demand, Alerts |
| 4 | Net-revenue recommendation | `Net = expected price × quantity − transport cost per quintal × quantity`. Ranks markets by net, never by price alone; explains why, flags close calls (overlapping ranges) and quantities large vs daily arrivals. | Best Market, Home |
| 5 | What-if simulation | Change arrivals %, demand %, storage %, transport cost %; one-click **+30 % arrivals** and **+20 % demand**. Shows original vs simulated prices, imbalance, alerts and whether the best market changes. Price response uses elasticity estimated from the data (or a labelled assumption). Everything marked **SIMULATED**. | What-if |

Also: Market Prices (history, arrivals, latest records), Reports (print / PDF, CSV), Advanced Analytics
(volatility, seasonality, price-vs-arrival scatter, model comparison, regional market map), Settings
(all assumptions are stored server-side and used by every calculation), My Crops (saved on the device).

| 6 | Automatic government prices | Free Data.gov.in (AGMARKNET) API → validated, normalised, deduplicated into one *government* dataset, refreshed every 12 h while the server runs (configurable). Prices only; arrival quantities need the optional CEDA token. Shown as *Latest Available Market Data* with the real record date. Unconfigured → the app says so, never fakes a price. | Data Management |
| 7 | Seven languages | English, Kannada, Hindi, Telugu, Marathi, Tamil, Malayalam; header selector, instant switch, saved on the device, English fallback. | Everywhere |
| 8 | Farmer help | Plain explanations of modal/min/max price, arrivals, volatility, surplus, shortage, net profit and why markets differ. | Help & Meanings |
| 9 | Assistant chat | Rule-based answers from the loaded data (price, arrivals, forecast, best market, supply status). No paid AI, never invents a number. | Home |
| 10 | Share card | Downloads a clean 1080×1350 PNG of the latest prices. Nothing is posted to social networks. | Market Prices |

**Not implemented (optional items):** weather / rainfall indicators, a redistribution planner, direct
social-network publishing. Nothing in the UI pretends otherwise.

### Automatic data sources (verified behaviour)

| Source | What it gives | Needs | Tested here |
|--------|---------------|-------|-------------|
| Data.gov.in resource `9ef84268-d588-465a-a308-a864a43d0070` (AGMARKNET) | State, district, market, commodity, variety, date, min / max / modal price | Free `DATA_GOV_API_KEY` | No — no key available; the unconfigured path is tested |
| CEDA Agmarknet API (`/agmarknet/prices`, `/agmarknet/quantities`) | Arrival quantities (optional) | `CEDA_API_TOKEN` granted to your account | No — schema must be verified with a real token |

The source publishes once a day. The app never calls it a live ticker and never fills a missing
arrival with a guess. If the fixed API returns nothing, stored records stay in place with a freshness
warning.

---

## Architecture

```
React 19 + TS (Vite)  ──Axios──▶  FastAPI  ──▶  services (pandas, statsmodels, scikit-learn)
                                     │
                                     ▼
                     SQLAlchemy  ──▶  Supabase Postgres (DATABASE_URL)  or local SQLite (default)
```

* One database, chosen by `DATABASE_URL`. Tables (`datasets`, `observations`, `app_settings`) are
  created on start-up; the equivalent SQL for Supabase is in [docs/supabase_schema.sql](docs/supabase_schema.sql).
* The browser never talks to the database and never sees a secret.
* Errors use one envelope: `{"error": {"code", "message", "details?"}}`; the UI translates the code.

### API (prefix `/api/v1`)

`GET /health` · `GET /catalog` · `GET /datasets` · `GET /datasets/template.csv` · `POST /datasets/preview` ·
`POST /datasets` · `POST /datasets/synthetic` · `GET|DELETE /datasets/{id}` · `POST /datasets/{id}/activate` ·
`GET /datasets/{id}/cleaned.csv` · `GET /markets/prices` · `GET /markets/history` · `GET /forecasts` ·
`GET /forecasts/compare` · `GET /intelligence` · `POST /recommendations` · `POST /simulations` ·
`GET /analytics` · `GET /reports/summary(.csv)` · `GET /market-data/status` · `GET /market-data/providers` ·
`POST /market-data/refresh` · `DELETE /market-data/government-data` · `POST /assistant/ask` ·
`GET|PUT|DELETE /settings`. Interactive docs at `/docs`.

### Repository layout

```
backend/app/
  core/        config (env), catalog (crops, markets, coordinates), errors, logging
  db/          SQLAlchemy models + session
  services/    ingestion, datasets (+ synthetic generator), forecasting, supply_demand,
               engine (recommendation, simulation, analytics), settings_service, health
  api/routes/  health, datasets, analytics, reports
backend/tests/ pytest (ingestion, forecasting, rules, API, health)
frontend/src/
  pages/       one page per navigation entry (12)
  components/  ui primitives, layout, common (DataGate, AlertCard, pickers…), charts
  context/     ModeContext (farmer/advanced), DatasetContext (active dataset)
  lib/api.ts   the single API client;  locales/en.json, kn.json (identical keys, tested)
design/generate_assets.py   generates the logo, favicon and illustrations
```

---

## Running locally

Prerequisites: **Node 20.19+ / 22.12+** and **Python 3.12+**. On Windows you can double-click
`start-windows.bat`; on macOS/Linux run `./start-mac-linux.sh`. Manually:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:5173. With an empty database the app offers **Upload CSV** or **Load demo data**
(clearly labelled *SYNTHETIC DEMO DATA*, never presented as real prices).

### Using Supabase

Set `DATABASE_URL` in `backend/.env` to the Postgres connection string from Supabase
(Project → Connect → *Session pooler*), e.g.
`postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`.
It contains the database password: keep it in the backend environment only.

### Tests

```bash
cd backend && pytest && ruff check . && ruff format --check .
cd frontend && npm test && npm run lint && npm run build
```

Backend tests run on a temporary SQLite file; set `TEST_DATABASE_URL` to a Postgres URL to run them
against Postgres too. Frontend page tests use JSON responses captured from the real backend on synthetic
data (`frontend/src/test/fixtures/`).

---

## Environment variables

| Where | Variable | Purpose |
|-------|----------|---------|
| backend | `DATABASE_URL` | **Secret.** Supabase Postgres connection string; default local SQLite file |
| backend | `APP_ENV`, `LOG_LEVEL` | Environment name, log level |
| backend | `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API |
| backend | `MIN_HISTORY_DAYS`, `BACKTEST_WINDOWS` | Forecast settings |
| backend | `DATA_GOV_API_KEY` | **Secret.** Free key from data.gov.in. Empty = automatic prices off, CSV only |
| backend | `CEDA_API_TOKEN`, `CEDA_BASE_URL` | Optional arrival quantities (only if your CEDA account has access) |
| backend | `MARKET_SYNC_ENABLED`, `MARKET_SYNC_INTERVAL_HOURS` | Scheduled sync on/off and how often (default every 12 h) |
| backend | `MARKET_SYNC_PAGE_LIMIT`, `MARKET_SYNC_MAX_PAGES`, `MARKET_SYNC_TIMEOUT_SECONDS` | Pagination and timeout for the government API |
| backend | `SYNC_ADMIN_TOKEN` | Optional secret for `POST /market-data/refresh` (`X-Sync-Token` header) |
| frontend | `VITE_API_BASE_URL` | Backend URL including `/api/v1` (public) |

## Deployment

* **Backend → Render:** Blueprint from `render.yaml`; set `CORS_ORIGINS` and `DATABASE_URL` in the dashboard.
* **Frontend → Vercel:** root directory `frontend`; set `VITE_API_BASE_URL=https://<service>.onrender.com/api/v1`.

---

## Automatic synchronisation

At start-up the backend reads `DATA_GOV_API_KEY`. When it is set, a background task fetches Karnataka
rows from the Data.gov.in AGMARKNET resource, normalises them (₹/quintal, aliases, dates), keeps one
record per crop × market × day (several varieties are averaged and the run says so), and upserts them
into the single `government` dataset. Every attempt is logged in `sync_runs` and shown in Data
Management. If nothing new is published, the existing records stay and the panel shows their real
date. A CSV dataset is never overwritten; activate it in Data Management to analyse it instead.

## Adding a crop or a language

* **Crop:** add a `Crop(...)` line in `backend/app/core/catalog.py` (id, English name, category,
aliases, shelf life) and the id + category in `frontend/src/config/catalog.ts`, then add `crops.<id>`
to every file in `frontend/src/locales/`. No component changes are needed. Crop names from AGMARKNET
exports are matched through the aliases.
* **Language:** add the locale file, import it in `frontend/src/i18n/index.ts`, add the code to
`SUPPORTED_LANGUAGES` and `LANGUAGE_NAMES`, and add `language.<code>` to the other files. Missing keys
fall back to English.

## Data-integrity rules

1. Every dataset records its type (**observed** or **synthetic**), source note, file name and date range; the
   active dataset is shown above every analysis. Synthetic data is labelled on every page, card, CSV and report.
2. Invalid rows are rejected with a reason, never silently fixed. Filled values are flagged and only created
   when you choose that option.
3. Forecasts are estimates with ranges; accuracy is measured on held-out dates and compared to the naive
   baseline. Too little history returns `insufficient_history` instead of a number.
4. No live prices are invented. Simulated results are labelled **SIMULATED**.
5. Model limitations: future arrivals are assumed to stay at recent levels; transport cost is an estimate
   from straight-line distance × a road factor; demand defaults to normal arrivals when not configured.

---

## Troubleshooting (Windows)

* **"An Application Control policy has blocked this file"** — Windows *Smart App Control* blocks some
  compiled Python files. The launcher handles this: SQLAlchemy runs in its pure-Python mode, and if
  scikit-learn or statsmodels are blocked, the Random Forest / ARIMA methods are skipped (shown as
  unavailable, with a note under the prediction) while every other feature keeps working.
  `backend\check_install.py` lists exactly which library is blocked.
* **"Server offline"** — look at the window *AGRI INTELLIGENCE - API :8000*; the website reconnects by
  itself once the backend is running.
