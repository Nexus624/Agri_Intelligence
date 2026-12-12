"""Automatic government market data endpoints (Phase 2)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.errors import ForbiddenError, ValidationFailedError
from app.db.session import DbSession
from app.services import live_data

router = APIRouter(prefix="/market-data", tags=["Market data"])
SettingsDep = Annotated[Settings, Depends(get_settings)]


class RefreshResponse(BaseModel):
    status: str
    message: str
    source: str | None = None
    records_fetched: int = 0
    records_inserted: int = 0
    records_updated: int = 0
    records_skipped: int = 0
    finished_at: str | None = None


@router.get("/status", summary="Synchronisation status, last update and data freshness")
def sync_status(db: DbSession, settings: SettingsDep):
    return live_data.status(db, settings)


@router.get("/providers", summary="Which market-data sources are available")
def providers(settings: SettingsDep):
    return {
        "providers": [
            {
                "id": "data.gov.in",
                "name": "AGMARKNET via Data.gov.in",
                "kind": "official",
                "fields": ["modal_price", "min_price", "max_price", "district", "date"],
                "arrivals": False,
                "configured": settings.market_sync_configured,
                "documentation": "https://data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi",
                "note": "Free API key required. Prices only; arrival quantity is not published here.",
            },
            {
                "id": "ceda",
                "name": "CEDA Agmarknet API",
                "kind": "official",
                "fields": ["modal_price", "arrival_quantity", "market", "date"],
                "arrivals": True,
                "configured": bool(settings.secret(settings.ceda_api_token)),
                "documentation": "https://api.ceda.ashoka.edu.in/documentation/",
                "note": "Optional. Access must be granted to your account; arrival quantities only when available.",
            },
        ]
    }


@router.post("/refresh", response_model=RefreshResponse, summary="Fetch government market data now")
def refresh(
    db: DbSession,
    settings: SettingsDep,
    x_sync_token: Annotated[str | None, Header(alias="X-Sync-Token")] = None,
    days: Annotated[int, Query(ge=1, le=30)] = 7,
):
    """Manual refresh for administrators.

    If SYNC_ADMIN_TOKEN is set in the backend environment, the same value must be sent in the
    X-Sync-Token header. Otherwise the endpoint is open (local development).
    """
    expected = settings.secret(settings.sync_admin_token)
    if expected and x_sync_token != expected:
        raise ForbiddenError("A valid X-Sync-Token header is required.", code="sync_forbidden")
    if days < 1:  # pragma: no cover - guarded by Query
        raise ValidationFailedError("days must be at least 1.", code="validation_failed")
    return live_data.sync_market_data(db, settings, trigger="manual")


@router.delete("/government-data", summary="Delete the stored government dataset")
def delete_data(db: DbSession):
    removed = live_data.delete_government_data(db)
    return {"deleted_records": removed}
