"""Abstract base interface for Patram 1.5 inference providers."""

from abc import ABC, abstractmethod
from pathlib import Path

from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse


class PatramAdapter(ABC):
    """Abstract inference interface for bharatgenai/Patram1.5-7B."""

    @abstractmethod
    def health(self) -> PatramAdapterHealth:
        """Report non-sensitive readiness and availability state of the provider."""

    @abstractmethod
    def warmup(self) -> PatramAdapterHealth:
        """Eagerly initialize the provider (if applicable) and return health."""

    @abstractmethod
    def infer(
        self,
        image_path: Path,
        prompt: str,
        *,
        max_new_tokens: int = 1024,
    ) -> PatramRawResponse:
        """Run vision-language inference on a single local document page image."""
