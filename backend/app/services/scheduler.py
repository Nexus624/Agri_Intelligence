"""Background scheduler for automatic government market-data synchronisation.

A plain asyncio task is enough: one process, one job, no extra dependency. The job runs in a worker
thread because the database session is synchronous. It only starts when a data source is configured,
so an unconfigured install makes no network calls.
"""

from __future__ import annotations

import asyncio
import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import sessionmaker

from app.core.config import Settings
from app.db.session import get_engine
from app.services import live_data

log = logging.getLogger(__name__)


def _run_once(settings: Settings) -> None:
    try:
        factory = sessionmaker(bind=get_engine(settings), expire_on_commit=False)
        with factory() as db:
            result = live_data.sync_market_data(db, settings, trigger="auto")
        log.info("Market data sync (%s): %s", result["status"], result["message"])
    except Exception:  # keep the scheduler alive whatever happens
        log.exception("Market data sync crashed")


def _due(settings: Settings) -> bool:
    factory = sessionmaker(bind=get_engine(settings), expire_on_commit=False)
    with factory() as db:
        last = live_data.latest_run(db, successful_only=True)
    if last is None or last.finished_at is None:
        return True
    last_at = last.finished_at
    if last_at.tzinfo is None:
        last_at = last_at.replace(tzinfo=UTC)
    return datetime.now(UTC) - last_at >= timedelta(hours=settings.market_sync_interval_hours)


async def _loop(settings: Settings) -> None:
    # Small delay so start-up and the first request are not slowed down.
    await asyncio.sleep(5)
    if _due(settings):
        await asyncio.to_thread(_run_once, settings)
    interval = max(60, settings.market_sync_interval_hours * 3600)
    while True:
        await asyncio.sleep(interval)
        await asyncio.to_thread(_run_once, settings)


def start(settings: Settings) -> asyncio.Task | None:
    if not (settings.market_sync_enabled and settings.market_sync_configured):
        log.info("Automatic market data sync is off (no DATA_GOV_API_KEY configured).")
        return None
    return asyncio.create_task(_loop(settings), name="market-data-sync")
