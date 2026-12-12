"""FastAPI application factory for AGRI INTELLIGENCE.

Run locally:  uvicorn app.main:app --reload --port 8000
Docs:         http://localhost:8000/docs
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import API_PREFIX, APP_NAME, APP_VERSION, Settings, get_settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.schemas.common import ErrorResponse
from app.services import scheduler

DESCRIPTION = """
Agricultural supply-demand mismatch and price-volatility prediction engine
(HackIgnite 1.0 · PS02).

**Data-integrity contract:** every response distinguishes *observed* historical
records from *forecast* (modelled) and *simulated* (what-if) values. Synthetic
demonstration data is always labelled as such.

Units: prices in **₹ per quintal**, quantities in **quintals**.
"""


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        task = scheduler.start(settings)
        try:
            yield
        finally:
            if task is not None:
                task.cancel()

    app = FastAPI(
        title=APP_NAME,
        version=APP_VERSION,
        description=DESCRIPTION,
        lifespan=lifespan,
        responses={500: {"model": ErrorResponse, "description": "Unexpected server error"}},
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_exception_handlers(app)
    app.include_router(api_router, prefix=API_PREFIX)

    @app.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "service": APP_NAME,
            "version": APP_VERSION,
            "docs": "/docs",
            "health": f"{API_PREFIX}/health",
        }

    return app


app = create_app()
