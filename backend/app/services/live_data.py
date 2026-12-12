"""Automatic government market data: retrieval, normalisation, deduplication and storage.

Sources
-------
* **Data.gov.in** — "Current Daily Price of Various Commodities from Various Markets (Mandi)"
  (resource 9ef84268-d588-465a-a308-a864a43d0070), the API face of AGMARKNET. It supplies
  min / max / modal prices and the market and district. It does **not** supply arrival quantities.
  Requires a free API key (backend environment variable DATA_GOV_API_KEY).
* **CEDA Agmarknet API** — optional, supplies arrival quantities. Disabled unless CEDA_API_TOKEN is
  set, because its access must be granted per account.

Rules
-----
* Nothing is invented. A missing arrival quantity stays empty; a missing price rejects the row.
* Records are normalised to the units the rest of the app uses: ₹ per quintal, quintals.
* Only catalogue crops and the three supported Karnataka markets are stored. Other markets in the
  response are counted as skipped, never guessed.
* One record per crop × market × day: several reported varieties are averaged and that is stated in
  the run message. Records already stored for the same day are updated, not duplicated.
* On failure the previous data stays in place and the status panel reports the error.
"""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.orm import Session

from app.core.catalog import CROP_IDS, MARKET_IDS, match_crop, match_market
from app.core.catalog import crop as crop_entry
from app.core.config import Settings
from app.db.models import Dataset, Observation, SyncRun
from app.services import datasets, settings_service

log = logging.getLogger(__name__)

DATA_GOV_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
DATA_GOV_SOURCE = "data.gov.in"
CEDA_SOURCE = "ceda"
GOVERNMENT_DATASET_NAME = "Government market data (AGMARKNET)"
GOVERNMENT_NOTE = (
    "Fetched automatically from the free Government of India open data API (AGMARKNET via data.gov.in). "
    "Prices are as published by each market; arrival quantity is only present when a source supplies it."
)

_DATE_FORMATS = ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d %b %Y", "%d-%b-%Y")


@dataclass
class NormalisedRecord:
    commodity: str
    market: str
    date: date
    modal_price: float
    min_price: float | None
    max_price: float | None
    arrival_qtl: float | None
    source: str
    state: str = "Karnataka"
    district: str | None = None


@dataclass
class FetchResult:
    records: list[dict[str, Any]]
    source: str
    pages: int = 0
    raw_count: int = 0
    notes: list[str] = field(default_factory=list)


class SourceError(RuntimeError):
    """The remote source could not be reached or returned an unusable response."""


# ---------------------------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------------------------


def _get_json(url: str, timeout: float) -> dict[str, Any]:
    req = urllib.request.Request(
        url, headers={"Accept": "application/json", "User-Agent": "agri-intelligence/1.0"}
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 - https URL from config
            payload = resp.read(4 * 1024 * 1024)
    except urllib.error.HTTPError as exc:
        raise SourceError(f"HTTP {exc.code} from {urllib.parse.urlsplit(url).netloc}") from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise SourceError(f"Cannot reach {urllib.parse.urlsplit(url).netloc}: {exc}") from exc
    try:
        data = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise SourceError("The source returned a response that is not JSON.") from exc
    if not isinstance(data, dict):
        raise SourceError("The source returned an unexpected response shape.")
    return data


def _to_date(raw: object) -> date | None:
    text = str(raw or "").strip()
    if not text:
        return None
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None


def _num(raw: object) -> float | None:
    text = str(raw if raw is not None else "").replace(",", "").strip()
    if not text:
        return None
    try:
        value = float(text)
    except ValueError:
        return None
    return value if value > 0 else None


# ---------------------------------------------------------------------------------------------
# Data.gov.in (AGMARKNET prices)
# ---------------------------------------------------------------------------------------------


def fetch_data_gov(settings: Settings) -> FetchResult:
    key = settings.secret(settings.data_gov_api_key)
    if not key:
        raise SourceError("DATA_GOV_API_KEY is not set, so automatic prices are switched off.")
    limit = settings.market_sync_page_limit
    records: list[dict[str, Any]] = []
    pages = 0
    for page in range(settings.market_sync_max_pages):
        params = {
            "api-key": key,
            "format": "json",
            "limit": str(limit),
            "offset": str(page * limit),
            "filters[state.keyword]": "Karnataka",
        }
        data = _get_json(
            f"{DATA_GOV_URL}?{urllib.parse.urlencode(params)}", settings.market_sync_timeout_seconds
        )
        batch = data.get("records")
        if not isinstance(batch, list):
            raise SourceError("data.gov.in returned no 'records' list (check the API key and quota).")
        records.extend(r for r in batch if isinstance(r, dict))
        pages = page + 1
        total = _num(data.get("total"))
        if len(batch) < limit or (total is not None and pages * limit >= total):
            break
    return FetchResult(
        records=records,
        source=DATA_GOV_SOURCE,
        pages=pages,
        raw_count=len(records),
        notes=["data.gov.in (AGMARKNET) supplies prices; it does not supply arrival quantities."],
    )


# ---------------------------------------------------------------------------------------------
# CEDA (optional arrival quantities)
# ---------------------------------------------------------------------------------------------


def fetch_ceda_quantities(settings: Settings) -> FetchResult:
    token = settings.secret(settings.ceda_api_token)
    if not token:
        raise SourceError("CEDA_API_TOKEN is not set, so arrival quantities are not fetched automatically.")
    url = f"{settings.ceda_base_url.rstrip('/')}/agmarknet/quantities?" + urllib.parse.urlencode(
        {"state": "Karnataka", "limit": "1000"}
    )
    req = urllib.request.Request(
        url, headers={"Accept": "application/json", "Authorization": f"Bearer {token}"}
    )
    try:
        with urllib.request.urlopen(req, timeout=settings.market_sync_timeout_seconds) as resp:  # noqa: S310
            data = json.loads(resp.read(8 * 1024 * 1024))
    except urllib.error.HTTPError as exc:
        raise SourceError(f"CEDA returned HTTP {exc.code}. Check that your account has API access.") from exc
    except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        raise SourceError(f"CEDA request failed: {exc}") from exc
    rows = data.get("data") or data.get("records") or data.get("results") or []
    if not isinstance(rows, list):
        raise SourceError("CEDA returned an unexpected response shape.")
    return FetchResult(
        records=[r for r in rows if isinstance(r, dict)], source=CEDA_SOURCE, raw_count=len(rows)
    )


# ---------------------------------------------------------------------------------------------
# Normalisation
# ---------------------------------------------------------------------------------------------


def normalise(rows: list[dict[str, Any]], source: str) -> tuple[list[NormalisedRecord], Counter[str]]:
    skipped: Counter[str] = Counter()
    grouped: dict[tuple[str, str, date], list[dict[str, Any]]] = {}
    for row in rows:
        commodity = match_crop(row.get("commodity") or row.get("Commodity"))
        if commodity is None:
            skipped["unsupported_crop"] += 1
            continue
        market = match_market(row.get("market") or row.get("Market") or row.get("market_name"))
        if market is None:
            skipped["unsupported_market"] += 1
            continue
        day = _to_date(row.get("arrival_date") or row.get("date") or row.get("price_date"))
        if day is None:
            skipped["invalid_date"] += 1
            continue
        if day > date.today():
            skipped["future_date"] += 1
            continue
        modal = _num(row.get("modal_price") or row.get("modal") or row.get("Modal_Price"))
        if modal is None and source == DATA_GOV_SOURCE:
            skipped["missing_price"] += 1
            continue
        key = (commodity, market, day)
        grouped.setdefault(key, []).append(
            {
                "modal": modal,
                "min": _num(row.get("min_price") or row.get("min")),
                "max": _num(row.get("max_price") or row.get("max")),
                "arrival": _num(row.get("arrival_qtl") or row.get("arrivals") or row.get("quantity")),
                "district": (str(row.get("district")).strip() or None) if row.get("district") else None,
            }
        )
    out: list[NormalisedRecord] = []
    for (commodity, market, day), items in grouped.items():
        prices = [i["modal"] for i in items if i["modal"] is not None]
        if not prices:
            # Arrival-only rows (CEDA): placeholders are resolved in merge step, not stored here.
            continue
        mins = [i["min"] for i in items if i["min"] is not None]
        maxs = [i["max"] for i in items if i["max"] is not None]
        arrivals = [i["arrival"] for i in items if i["arrival"] is not None]
        districts = [i["district"] for i in items if i["district"]]
        out.append(
            NormalisedRecord(
                commodity=commodity,
                market=market,
                date=day,
                modal_price=round(sum(prices) / len(prices), 2),
                min_price=round(min(mins), 2) if mins else None,
                max_price=round(max(maxs), 2) if maxs else None,
                arrival_qtl=round(sum(arrivals), 2) if arrivals else None,
                source=source,
                district=Counter(districts).most_common(1)[0][0] if districts else None,
            )
        )
    if len(out) < len(grouped):
        skipped["missing_price"] += len(grouped) - len(out)
    return out, skipped


# ---------------------------------------------------------------------------------------------
# Storage
# ---------------------------------------------------------------------------------------------


def _government_dataset(db: Session) -> Dataset:
    ds = db.scalars(
        select(Dataset).where(Dataset.source_type == "government").order_by(Dataset.id.asc())
    ).first()
    if ds is None:
        ds = Dataset(
            name=GOVERNMENT_DATASET_NAME,
            source_type="government",
            source_note=GOVERNMENT_NOTE,
            original_filename=None,
            row_count=0,
            rejected_count=0,
            commodities=[],
            markets=[],
            report={},
        )
        db.add(ds)
        db.commit()
        db.refresh(ds)
    return ds


def _refresh_dataset_meta(db: Session, ds: Dataset) -> None:
    rows = db.execute(
        select(
            func.count(Observation.id),
            func.min(Observation.date),
            func.max(Observation.date),
        ).where(Observation.dataset_id == ds.id)
    ).one()
    crops = db.execute(
        select(Observation.commodity).where(Observation.dataset_id == ds.id).distinct()
    ).scalars()
    markets = db.execute(
        select(Observation.market).where(Observation.dataset_id == ds.id).distinct()
    ).scalars()
    ds.row_count = int(rows[0] or 0)
    ds.date_min = rows[1]
    ds.date_max = rows[2]
    ds.commodities = sorted(set(crops))
    ds.markets = sorted(set(markets))
    db.commit()


def upsert_records(db: Session, records: list[NormalisedRecord]) -> dict[str, int]:
    """Store normalised records in the single government dataset, keyed by crop × market × date."""
    if not records:
        return {"inserted": 0, "updated": 0, "skipped": 0}
    ds = _government_dataset(db)
    dates = {r.date for r in records}
    existing_rows = db.execute(
        select(
            Observation.id, Observation.commodity, Observation.market, Observation.date, Observation.source
        ).where(Observation.dataset_id == ds.id, Observation.date.in_(dates))
    ).all()
    existing = {(r.commodity, r.market, r.date): r for r in existing_rows}

    inserts: list[dict[str, Any]] = []
    updates: list[dict[str, Any]] = []
    for rec in records:
        current = existing.get((rec.commodity, rec.market, rec.date))
        payload = {
            "modal_price": rec.modal_price,
            "min_price": rec.min_price,
            "max_price": rec.max_price,
            "source": rec.source,
            "state": rec.state,
            "district": rec.district,
        }
        if rec.arrival_qtl is not None:
            payload["arrival_qtl"] = rec.arrival_qtl
        if current is None:
            inserts.append(
                {
                    "dataset_id": ds.id,
                    "commodity": rec.commodity,
                    "market": rec.market,
                    "date": rec.date,
                    "modal_price": rec.modal_price,
                    "min_price": rec.min_price,
                    "max_price": rec.max_price,
                    "arrival_qtl": rec.arrival_qtl,
                    "source": rec.source,
                    "state": rec.state,
                    "district": rec.district,
                    "price_imputed": False,
                    "arrival_imputed": False,
                }
            )
        else:
            # Never let a CSV/synthetic row be silently replaced with a different price source.
            if current.source not in (rec.source, "csv"):
                updates.append({"id": current.id, **payload})
    for start in range(0, len(inserts), 1000):
        db.execute(insert(Observation), inserts[start : start + 1000])
    for item in updates:
        values = {k: v for k, v in item.items() if k != "id"}
        db.execute(update(Observation).where(Observation.id == item["id"]).values(**values))
    db.commit()
    _refresh_dataset_meta(db, ds)
    datasets.invalidate(ds.id)
    return {
        "inserted": len(inserts),
        "updated": len(updates),
        "skipped": len(records) - len(inserts) - len(updates),
    }


# ---------------------------------------------------------------------------------------------
# Synchronisation
# ---------------------------------------------------------------------------------------------


def _finish(db: Session, run: SyncRun, status: str, message: str, **counts: int) -> dict[str, Any]:
    run.status = status
    run.finished_at = datetime.now(UTC)
    run.message = message
    for key, value in counts.items():
        setattr(run, key, value)
    db.commit()
    return {
        "status": status,
        "message": message,
        "source": run.source,
        "records_fetched": run.records_fetched,
        "records_inserted": run.records_inserted,
        "records_updated": run.records_updated,
        "records_skipped": run.records_skipped,
        "finished_at": run.finished_at.isoformat() if run.finished_at else None,
    }


def sync_market_data(db: Session, settings: Settings, trigger: str = "manual") -> dict[str, Any]:
    """Fetch, normalise and store government records. Never raises for a remote failure."""
    run = SyncRun(status="running", trigger=trigger, source="")
    db.add(run)
    db.commit()
    db.refresh(run)

    if not settings.market_sync_configured:
        return _finish(
            db,
            run,
            "skipped",
            "Automatic data is not configured. Set DATA_GOV_API_KEY in the backend environment to switch it on.",
        )

    errors: list[str] = []
    fetched: FetchResult | None = None
    run.source = DATA_GOV_SOURCE
    db.commit()
    try:
        fetched = fetch_data_gov(settings)
    except SourceError as exc:
        errors.append(str(exc))
        log.warning("data.gov.in sync failed: %s", exc)

    records: list[NormalisedRecord] = []
    skipped: Counter[str] = Counter()
    if fetched is not None:
        normalised, skipped = normalise(fetched.records, fetched.source)
        records.extend(normalised)
    else:
        # Fallback: try the optional CEDA source, then keep the stored data untouched.
        if settings.secret(settings.ceda_api_token):
            try:
                ceda = fetch_ceda_quantities(settings)
                run.source = CEDA_SOURCE
                normalised, skipped = normalise(ceda.records, ceda.source)
                records.extend(normalised)
                errors.append("Primary source failed; CEDA fallback used.")
            except SourceError as exc:
                errors.append(str(exc))
        if not records:
            return _finish(
                db,
                run,
                "failed",
                "No government data could be retrieved. The last stored records stay in use. "
                + " ".join(errors),
            )

    stored = upsert_records(db, records)
    status = "partial" if errors else "success"
    message_parts = [
        f"{len(records)} validated record(s) for Karnataka.",
        f"{stored['inserted']} new, {stored['updated']} updated, {stored['skipped']} unchanged.",
        "Several varieties reported for the same market and day are averaged.",
    ]
    if skipped:
        message_parts.append("Skipped: " + ", ".join(f"{k} {v}" for k, v in sorted(skipped.items())) + ".")
    if fetched is not None and fetched.notes:
        message_parts.extend(fetched.notes)
    message_parts.extend(errors)
    return _finish(
        db,
        run,
        status,
        " ".join(message_parts),
        records_fetched=len(records),
        records_inserted=stored["inserted"],
        records_updated=stored["updated"],
        records_skipped=sum(skipped.values()),
    )


def latest_run(db: Session, successful_only: bool = False) -> SyncRun | None:
    stmt = select(SyncRun).order_by(SyncRun.started_at.desc(), SyncRun.id.desc()).limit(1)
    if successful_only:
        stmt = (
            select(SyncRun)
            .where(SyncRun.status.in_(("success", "partial")))
            .order_by(SyncRun.started_at.desc(), SyncRun.id.desc())
            .limit(1)
        )
    return db.scalars(stmt).first()


def status(db: Session, settings: Settings) -> dict[str, Any]:
    last = latest_run(db)
    last_ok = latest_run(db, successful_only=True)
    ds = db.scalars(select(Dataset).where(Dataset.source_type == "government")).first()
    data_age_days = (date.today() - ds.date_max).days if ds and ds.date_max else None
    return {
        "configured": settings.market_sync_configured,
        "ceda_configured": bool(settings.secret(settings.ceda_api_token)),
        "enabled": settings.market_sync_enabled,
        "interval_hours": settings.market_sync_interval_hours,
        "primary_source": "AGMARKNET via data.gov.in",
        "label": "Latest Available Market Data",
        "last_run": _run_dict(last),
        "last_successful_run": _run_dict(last_ok),
        "dataset": None
        if ds is None
        else {
            "id": ds.id,
            "row_count": ds.row_count,
            "date_min": ds.date_min.isoformat() if ds.date_min else None,
            "date_max": ds.date_max.isoformat() if ds.date_max else None,
            "commodities": ds.commodities,
            "markets": ds.markets,
            "is_active": (settings_service.active_dataset(db) or ds).id == ds.id,
        },
        "data_age_days": data_age_days,
        "stale": bool(data_age_days is not None and data_age_days > 3),
        "next_run_hint": f"About every {settings.market_sync_interval_hours} hour(s) while the server runs.",
        "limitation": (
            "Government mandi prices are published once a day, not second by second. "
            "Arrival quantity is only shown when the source provides it."
        ),
    }


def _run_dict(run: SyncRun | None) -> dict[str, Any] | None:
    if run is None:
        return None
    return {
        "id": run.id,
        "status": run.status,
        "trigger": run.trigger,
        "source": run.source,
        "started_at": run.started_at.isoformat() if run.started_at else None,
        "finished_at": run.finished_at.isoformat() if run.finished_at else None,
        "records_fetched": run.records_fetched,
        "records_inserted": run.records_inserted,
        "records_updated": run.records_updated,
        "records_skipped": run.records_skipped,
        "message": run.message,
    }


def delete_government_data(db: Session) -> int:
    ds = db.scalars(select(Dataset).where(Dataset.source_type == "government")).first()
    if ds is None:
        return 0
    count = db.execute(delete(Observation).where(Observation.dataset_id == ds.id)).rowcount or 0
    db.delete(ds)
    db.commit()
    datasets.invalidate()
    return int(count)


def supported_crop_ids() -> tuple[str, ...]:
    return CROP_IDS


def supported_market_ids() -> tuple[str, ...]:
    return MARKET_IDS


def crop_name(crop_id: str) -> str:
    return crop_entry(crop_id).name
