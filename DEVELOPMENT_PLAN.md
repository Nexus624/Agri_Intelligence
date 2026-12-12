# Development plan — feature expansion

Status legend: **done**, **partial**, **not started**. See `PROGRESS.md` for evidence and limits.

## 1. Inspect the existing project — done

Read the README, backend (FastAPI, SQLAlchemy, pandas/statsmodels/scikit-learn), the frontend
(React 19 + Vite + react-i18next) and the tests. Findings:

| Area | Before | Finding |
|------|--------|---------|
| Crops | Tomato, Onion | Hard-coded in `backend/app/core/catalog.py` and `frontend/src/config/catalog.ts`, plus an `Annotated[Literal[...]]` in every route. |
| Markets | Hubballi, Bengaluru, Belagavi | Stable ids; 7 more towns are selling origins. |
| Prices/arrivals | CSV upload only | Strong validation, unit normalisation, dedupe, provenance labels. |
| Forecasting | 5 methods, rolling-origin backtest | Working; depends on `MIN_HISTORY_DAYS`. |
| Supply-demand | Rule engine | Working, thresholds editable in Settings. |
| Recommendations | Net revenue after transport | Working. |
| Simulation | What-if with estimated price flexibility | Working and clearly labelled. |
| i18n | English + Kannada | Complete key parity, tested; no locale loading, no language metadata for more languages. |
| Database | `datasets`, `observations`, `app_settings` | One active dataset at a time; no government feed, no sync log. |
| Crop selection | Segmented buttons | Unusable above ~5 crops. |

## 2. Crop catalogue — done

* 39 crops (23 vegetables, 16 fruits), each with stable id, category, English name, aliases and a
  default shelf life, in `backend/app/core/catalog.py` (server-side source of truth).
* `GET /catalog` returns category and shelf life; `CropEnum` / `MarketEnum` replace the two-crop
  literals, so unknown crops are rejected at the API edge.
* Frontend catalogue in `frontend/src/config/catalog.ts`; searchable, category-filtered picker
  (`CropPicker`), grouped crop page (`MyCropsPage`), grouped `<optgroup>` in the sell form.
* Empty states: `MarketPricesPage` shows a clear message when a crop has no records; `latest_prices`
  only returns markets that actually have data.
* No prices or arrivals are generated to fill a card.

## 3. Automatic government market data — done (needs an API key to run)

* Provider layer in `backend/app/services/live_data.py`:
  * **Data.gov.in / AGMARKNET** resource `9ef84268-d588-465a-a308-a864a43d0070` (prices only, no
    arrivals). Requires `DATA_GOV_API_KEY`; filters `state.keyword=Karnataka`, pages with
    `limit`/`offset`, validates every row.
  * **CEDA Agmarknet API** (optional, arrival quantities). Disabled unless `CEDA_API_TOKEN` is set.
* Normalisation to ₹/quintal and quintals, crop/market alias matching, one record per crop × market
  × day (multiple varieties averaged and reported), rejected rows counted by reason.
* Storage: one `government` dataset in the existing `datasets`/`observations` tables, upserted by
  `(dataset, commodity, market, date)`. New columns `source`, `state`, `district`; new table
  `sync_runs`. Small idempotent migration runs on start-up (no Alembic needed).
* Status endpoint, provider list, manual refresh (`X-Sync-Token` when configured).
* Scheduled refresh: asyncio task in the FastAPI lifespan, every `MARKET_SYNC_INTERVAL_HOURS`
  (default 12 h) plus one catch-up run after start if data is older than the interval.
* Failure behaviour: primary error → optional CEDA fallback → keep stored records → status `failed`
  with the reason. No fabricated data. Prices are labelled "Latest Available Market Data" with their
  real date, never as a live ticker.
* CSV upload is unchanged and remains available; uploaded rows keep `source='csv'` and are never
  silently replaced by government rows (and vice versa).

## 4. Languages — done (partial depth in 5 languages)

* Seven languages: English, Kannada, Hindi, Telugu, Marathi, Tamil, Malayalam.
* `frontend/src/locales/*.json`; `fallbackLng: 'en'`.
* Header selector (native select, names in their own script), instant switch, saved in
  `localStorage`, restored on start.
* English and Kannada have identical keys (tested). Hindi, Telugu, Marathi, Tamil and Malayalam
  translate the navigation, all 39 crop names, prices, market pages, forms, assistant, chat, help
  glossary, Live Data, What's New and errors. **Long explanatory paragraphs that are not yet
  translated fall back to English**; this is listed in `PROGRESS.md`.

## 5. Farmer-friendly interface — done

Grouped/searchable crop selection, larger touch targets, help page with glossary, plain-language
empty/loading/error states, mobile-first layout preserved, no redesign of the visual identity.

## 6. Arrival quantity and trading information — done

Latest modal/min/max price, arrival quantity with its real date, 7-day average, arrival charts, and a
clear note that arrivals are supply, not consumer demand. Missing arrivals stay empty.

## 7. What's New — done

`frontend/src/config/whatsNew.ts` drives the header panel; entries are translated; seen state is
stored on the device. Only shipped changes are listed.

## 8. Chatbot foundation — done (rule-based)

`POST /assistant/ask` in `backend/app/services/assistant.py` detects intent (English, Kannada, Hindi,
Telugu keywords) and answers from the active dataset using the same engine as the pages: price,
arrivals, 7-day forecast (labelled forecast), best market, supply status. Unknown → says so. No paid
AI service; UI is a chat card on the Home page.

## 9. Scenario simulation — preserved

Existing arrival/demand/storage/transport controls, imbalance, alerts and recommendation change are
untouched. Price response still uses estimated flexibility or a labelled assumption.

## 10. Sharing — done (download only)

`ShareButton` draws a 1080×1350 PNG on the device (canvas) with the latest prices, date and source
note. No upload, no Instagram publishing claim.

## 11. Tests and verification — done

Backend `pytest` (49 tests) passes; frontend `vitest`, `oxlint` and `tsc -b && vite build` are run
after the changes. Live API connectivity could not be tested without a data.gov.in key; the
unconfigured path is tested instead.
