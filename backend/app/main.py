"""FastAPI application entrypoint for SatyaCheck."""

import json
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.benchmarks import router as benchmarks_router
from app.api.routes.documents import router as documents_router
from app.api.routes.health import router as health_router
from app.api.routes.verification import router as verification_router
from app.config import get_settings
from app.middleware.observability import RequestObservabilityMiddleware
from app.middleware.rate_limit import RateLimitMiddleware
from app.services.document_store import get_document_store
from app.services.patram_client import get_patram_adapter
from app.services.providers.transformers_provider import PatramStartupError

_startup_logger = logging.getLogger("satyacheck.lifecycle")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Warm up Patram once per worker if configured and clean up on shutdown."""
    settings = get_settings()
    _startup_logger.info(
        json.dumps(
            {
                "event": "service_starting",
                "environment": settings.satyacheck_env,
                "patram_provider": settings.patram_provider,
                "patram_model_id": settings.patram_model_id,
                "max_concurrent_inferences": settings.max_concurrent_inferences,
                "hf_token_configured": settings.hf_token is not None,
                "load_on_startup": settings.patram_load_on_startup,
            }
        )
    )
    if settings.patram_load_on_startup:
        _startup_logger.info(
            json.dumps(
                {
                    "event": "model_loading_started",
                    "model_id": settings.patram_model_id,
                    "provider": settings.patram_provider,
                }
            )
        )
        try:
            health = get_patram_adapter(settings).warmup()
            _startup_logger.info(
                json.dumps(
                    {
                        "event": "model_loading_finished",
                        "availability_state": health.availability_state,
                        "detail": health.detail,
                    }
                )
            )
        except PatramStartupError as exc:
            _startup_logger.error(
                json.dumps(
                    {
                        "event": "model_startup_failed",
                        "availability_state": "MODEL ERROR",
                        "detail": str(exc),
                    }
                )
            )
    try:
        yield
    finally:
        _startup_logger.info(json.dumps({"event": "service_shutting_down"}))
        if not settings.persist_uploads:
            get_document_store().clear_all()


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application."""
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="SatyaCheck — The Trust Layer for Patram 1.5",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.allowed_origin_regex,
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    )
    app.add_middleware(
        RateLimitMiddleware,
        max_per_minute=(
            0 if settings.satyacheck_env == "test" else settings.rate_limit_per_minute
        ),
    )
    app.add_middleware(RequestObservabilityMiddleware)

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, _exc: Exception
    ) -> JSONResponse:
        req_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "detail": "Internal server error.",
                "request_id": req_id,
            },
        )

    app.include_router(health_router)
    app.include_router(documents_router)
    app.include_router(verification_router)
    app.include_router(benchmarks_router)
    return app


app = create_app()
