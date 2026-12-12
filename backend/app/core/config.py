"""Application settings loaded from environment variables (and backend/.env locally).

All configuration lives here so services never read os.environ directly.
"""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

APP_NAME = "AGRI INTELLIGENCE API"
SERVICE_ID = "agri-intelligence-api"
APP_VERSION = "0.1.0"
API_PREFIX = "/api/v1"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: Literal["development", "staging", "production", "test"] = "development"
    log_level: str = "INFO"
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    # One SQLAlchemy URL selects the store. Local default: a SQLite file.
    # Production: the Supabase Postgres connection string, e.g.
    #   postgresql+psycopg://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
    # It contains the database password -> server-side secret (backend/.env or Render env), never frontend.
    database_url: SecretStr = SecretStr("sqlite:///./data/agri_intelligence.db")

    forecast_horizon_days: int = Field(default=7, ge=1, le=30)
    min_history_days: int = Field(default=45, ge=21)
    # Rolling-origin backtest windows used to score models on held-out dates.
    backtest_windows: int = Field(default=4, ge=1, le=12)

    # ---- Automatic government market data (Phase 2) ---------------------------------------
    # Free API key from https://data.gov.in (My Account). Server-side secret; never in the frontend.
    data_gov_api_key: SecretStr | None = None
    # Optional CEDA Agmarknet API (arrival quantities). Disabled unless a token is supplied.
    ceda_api_token: SecretStr | None = None
    ceda_base_url: str = "https://api.ceda.ashoka.edu.in/v1"
    # Government data is published daily; do not poll more often than needed.
    market_sync_enabled: bool = True
    market_sync_interval_hours: int = Field(default=12, ge=1, le=168)
    market_sync_page_limit: int = Field(default=500, ge=10, le=1000)
    market_sync_max_pages: int = Field(default=4, ge=1, le=20)
    market_sync_timeout_seconds: float = Field(default=25.0, ge=5, le=120)
    # Optional shared secret for POST /market-data/refresh (header X-Sync-Token).
    sync_admin_token: SecretStr | None = None

    @property
    def market_sync_configured(self) -> bool:
        return bool(self.data_gov_api_key and self.data_gov_api_key.get_secret_value().strip())

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, v: object) -> object:
        if isinstance(v, str):
            return [o.strip().rstrip("/") for o in v.split(",") if o.strip()]
        return v

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalise_db_url(cls, v: object) -> object:
        # Supabase shows "postgresql://..." / "postgres://..."; SQLAlchemy needs the psycopg driver name.
        if isinstance(v, str):
            v = v.strip() or "sqlite:///./data/agri_intelligence.db"
            for prefix in ("postgres://", "postgresql://"):
                if v.startswith(prefix):
                    v = "postgresql+psycopg://" + v[len(prefix) :]
        return v

    def secret(self, value: SecretStr | None) -> str | None:
        if value is None:
            return None
        text = value.get_secret_value().strip()
        return text or None

    @property
    def database_kind(self) -> str:
        return "postgresql" if self.database_url.get_secret_value().startswith("postgresql") else "sqlite"


@lru_cache
def get_settings() -> Settings:
    """Cached settings; override in tests via FastAPI dependency_overrides or cache_clear()."""
    return Settings()
