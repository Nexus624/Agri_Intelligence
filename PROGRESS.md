# Progress

Last updated: 2026-12-12

## Completed

### Crops
- 39 crops in the server catalogue (`backend/app/core/catalog.py`): 23 vegetables, 16 fruits, with
  stable ids, category, aliases and default shelf life.
- API: `CropEnum`/`MarketEnum` validation, `GET /catalog` returns category + shelf life.
- Frontend: `CROPS` catalogue, searchable `CropPicker` with Vegetables/Fruits filter, grouped
  `MyCropsPage`, grouped sell-form options, category-based icons.
- Missing data is shown as an empty state, never filled with invented numbers.

### Automatic market data
- New `backend/app/services/live_data.py`: Data.gov.in (AGMARKNET) prices, optional CEDA arrival
  quantities, normalisation, dedupe, upsert, status, manual sync, scheduled sync
  (`backend/app/services/scheduler.py`).
- New endpoints: `GET /market-data/status`, `GET /market-data/providers`,
  `POST /market-data/refresh`, `DELETE /market-data/government-data`.
- New table `sync_runs`; new `observations` columns `source`, `state`, `district`; idempotent
  start-up migration in `backend/app/db/session.py`.
- CSV upload unchanged; government data lives in its own dataset and cannot be silently overwritten.
- UI: Live Data panel in Data Management with source state, last successful sync, freshness warning,
  provider list and refresh button.

### Languages
- English, Kannada, Hindi, Telugu, Marathi, Tamil, Malayalam (`frontend/src/locales/`).
- Header selector (native select, names in their own script), persisted in localStorage, instant
  switch, English fallback.
- English and Kannada keys are identical (tested). The other five cover navigation, all crop names,
  prices, forms, assistant, chat, help topics, Live Data, What's New and error messages.

### Interface
- Help page (`/help`) with the eight glossary topics and data-source notes.
- What's New panel driven by `frontend/src/config/whatsNew.ts`.
- Rule-based assistant chat on the Home page (`POST /assistant/ask`).
- Downloadable 1080×1350 share card on Market Prices.
- Settings: crop selector for demand, collapsible shelf-life list (39 crops were too long otherwise).

### Tests
- Backend: `pytest` → **49 passed**.
- Frontend: `vitest`, `oxlint`, `tsc -b && vite build`.
- One backend test was updated: "Potato" was the example of an unsupported crop; it is now
  supported, so the test uses "Rice" (not in the catalogue).

## Known limitations (reported honestly)

1. **No API key is configured in this repository.** `DATA_GOV_API_KEY` is empty, so automatic sync
   reports `skipped` (“not configured”) and the UI says so. No live request was made or faked.
   Add the free key from https://data.gov.in to `backend/.env` (or Render) and press *Refresh data*.
2. **Data.gov.in supplies prices, not arrival quantities.** Arrivals are only synced when the
   optional CEDA token is configured; otherwise they stay blank, and the app says so.
3. **CEDA response schema is not verified.** Its documentation lists the endpoints, but access is
   per account. The client is written defensively and disabled without a token. Verify the field
   names with your token before relying on it.
4. **Only 3 Karnataka markets are supported** (Hubballi, Bengaluru, Belagavi). Other markets in the
   government feed are counted as `unsupported_market` in the sync message, not guessed into the
   catalogue. Extending this needs coordinates, storage defaults and translations per market.
5. **Translation depth.** Hindi, Telugu, Marathi, Tamil and Malayalam translate all navigation,
   crops, prices, forms, chat, help topics and errors, but the long explanatory paragraphs (some
   forecast limitations, report text, advanced analytics help, data-management issue table) still
   fall back to English. English/Kannada are complete.
6. **Demo data covers 8 crops**, not 39, because every crop needs its own forecast/backtest. Real
   crops appear through CSV or the government feed.
7. The share card is a downloaded image. It does **not** publish to Instagram (that needs the
   official Instagram API and authorisation).
8. The chatbot is rule-based. It answers from the loaded data and says “I don't know” otherwise; it
   is not a language model.

## How to resume
- Check `DEVELOPMENT_PLAN.md` for the phase list and the finding behind each change.
- Next useful work: verify CEDA with a real token, add more Karnataka markets, complete the long
  paragraphs in the five newer locales, add a backend test for a mocked Data.gov.in response.
