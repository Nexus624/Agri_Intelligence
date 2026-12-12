"""Database tables. The same schema runs on SQLite (local) and Supabase Postgres (production)."""

from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class Dataset(Base):
    """One imported CSV (or generated synthetic dataset, or the government market feed).

    Immutable after import; delete to replace. The single 'government' dataset is upserted by the
    automatic synchronisation so analytics always see one growing, deduplicated store.
    """

    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200))
    # 'observed'  = real market records supplied by the user (e.g. an Agmarknet export)
    # 'synthetic' = generated demonstration data
    # 'government'= records fetched by the live AGMARKNET / Data.gov.in synchroniser
    # Never mixed, always shown in the UI.
    source_type: Mapped[str] = mapped_column(String(20))
    source_note: Mapped[str] = mapped_column(Text, default="")
    original_filename: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    date_min: Mapped[date | None] = mapped_column(Date, nullable=True)
    date_max: Mapped[date | None] = mapped_column(Date, nullable=True)
    row_count: Mapped[int] = mapped_column(Integer, default=0)
    rejected_count: Mapped[int] = mapped_column(Integer, default=0)
    commodities: Mapped[list[str]] = mapped_column(JSON, default=list)
    markets: Mapped[list[str]] = mapped_column(JSON, default=list)
    report: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)

    observations: Mapped[list["Observation"]] = relationship(
        back_populates="dataset", cascade="all, delete-orphan", passive_deletes=True
    )


class Observation(Base):
    """One cleaned daily record: modal price in ₹/quintal, arrivals in quintals."""

    __tablename__ = "observations"
    __table_args__ = (
        UniqueConstraint("dataset_id", "commodity", "market", "date", name="uq_obs_key"),
        Index("ix_obs_series", "dataset_id", "commodity", "market", "date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    dataset_id: Mapped[int] = mapped_column(ForeignKey("datasets.id", ondelete="CASCADE"))
    commodity: Mapped[str] = mapped_column(String(40))
    market: Mapped[str] = mapped_column(String(40))
    date: Mapped[date] = mapped_column(Date)
    modal_price: Mapped[float] = mapped_column(Float)
    min_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    arrival_qtl: Mapped[float | None] = mapped_column(Float, nullable=True)
    # Where this row came from: 'csv', 'data.gov.in', 'ceda', 'synthetic'.
    source: Mapped[str] = mapped_column(String(40), default="csv", server_default="csv")
    state: Mapped[str] = mapped_column(String(60), default="Karnataka", server_default="Karnataka")
    district: Mapped[str | None] = mapped_column(String(80), nullable=True)
    # True only when the user chose interpolation for a missing value; shown as "filled" in the UI.
    price_imputed: Mapped[bool] = mapped_column(Boolean, default=False)
    arrival_imputed: Mapped[bool] = mapped_column(Boolean, default=False)

    dataset: Mapped[Dataset] = relationship(back_populates="observations")


class SyncRun(Base):
    """One automatic or manual market-data synchronisation attempt, kept for the status panel."""

    __tablename__ = "sync_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), default="running"
    )  # running|success|partial|failed|skipped
    trigger: Mapped[str] = mapped_column(String(20), default="auto")  # auto|manual
    source: Mapped[str] = mapped_column(String(60), default="")
    records_fetched: Mapped[int] = mapped_column(Integer, default=0)
    records_inserted: Mapped[int] = mapped_column(Integer, default=0)
    records_updated: Mapped[int] = mapped_column(Integer, default=0)
    records_skipped: Mapped[int] = mapped_column(Integer, default=0)
    message: Mapped[str] = mapped_column(Text, default="")


class AppSetting(Base):
    """Configurable assumptions and detection rules, stored as JSON per section."""

    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    value: Mapped[dict[str, Any]] = mapped_column(JSON)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
