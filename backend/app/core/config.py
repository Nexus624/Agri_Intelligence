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

    @property
    def database_kind(self) -> str:
        return "postgresql" if self.database_url.get_secret_value().startswith("postgresql") else "sqlite"


@lru_cache
def get_settings() -> Settings:
    """Cached settings; override in tests via FastAPI dependency_overrides or cache_clear()."""
    return Settings()
