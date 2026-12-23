"""Backend configuration for SatyaCheck.

Secrets such as HF_TOKEN and PATRAM_VLLM_API_KEY are loaded strictly on the
backend and must never be exposed to frontend responses or logs.
"""

import json
from functools import lru_cache
from typing import Annotated, Literal

from pydantic import AliasChoices, Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

PatramProviderName = Literal["none", "vllm", "transformers"]


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    satyacheck_env: Literal["development", "staging", "production", "test"] = "development"
    app_name: str = "SatyaCheck API"
    app_version: str = "0.1.0"

    backend_host: str = "0.0.0.0"
    backend_port: int = Field(
        default=8000, validation_alias=AliasChoices("PORT", "BACKEND_PORT")
    )
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "http://localhost:3000",
            "https://frontend-seven-ecru-61la4jq9i8.vercel.app",
        ],
        validation_alias=AliasChoices("ALLOWED_ORIGINS", "CORS_ORIGINS"),
    )
    allowed_origin_regex: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ALLOWED_ORIGIN_REGEX", "CORS_ORIGIN_REGEX"),
    )
    benchmark_reports_dir: str | None = Field(
        default=None,
        validation_alias=AliasChoices("BENCHMARK_REPORTS_DIR"),
    )

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                return json.loads(stripped)
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        return value

    # Document & Inference Safety Limits
    max_upload_mb: int = 15
    max_pages: int = Field(
        default=20,
        validation_alias=AliasChoices("MAX_PDF_PAGES", "MAX_PAGES"),
    )
    render_dpi: int = 200
    max_image_dimension: int = 2048
    max_image_pixels: int = 16_000_000
    persist_uploads: bool = False
    upload_persist_dir: str = "./uploads"
    document_retention_seconds: int = 3600
    rate_limit_per_minute: int = 60
    max_concurrent_inferences: int = 1
    max_queued_inferences: int = 8

    # Patram 1.5 Inference
    patram_provider: PatramProviderName = "none"
    patram_model_id: str = Field(
        default="bharatgenai/Patram1.5-7B",
        validation_alias=AliasChoices("PATRAM_MODEL", "PATRAM_MODEL_ID", "MODEL_ID"),
    )
    patram_timeout_seconds: float = 120.0
    patram_max_retries: int = 2
    patram_load_on_startup: bool = False

    # OpenAI-compatible vLLM adapter settings
    patram_vllm_base_url: str = "http://localhost:8001/v1"
    patram_vllm_model_name: str = "bharatgenai/Patram1.5-7B"
    patram_vllm_api_key: SecretStr | None = None

    # Local Hugging Face Transformers adapter settings (backend-only secret)
    hf_token: SecretStr | None = None
    patram_device: str = "auto"
    patram_torch_dtype: str = "auto"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
