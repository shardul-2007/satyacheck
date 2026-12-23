"""In-memory sliding-window rate limiter per client IP."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable

from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Simple per-IP sliding window rate limiter."""

    def __init__(self, app: ASGIApp, *, max_per_minute: int = 60) -> None:
        super().__init__(app)
        self.max_per_minute = max_per_minute
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    async def dispatch(
        self, request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        if self.max_per_minute <= 0 or request.url.path in ("/health", "/api/health"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        cutoff = now - 60.0

        with self._lock:
            q = self._hits[client_ip]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= self.max_per_minute:
                req_id = getattr(request.state, "request_id", None)
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={
                        "detail": "Rate limit exceeded. Please retry in a minute.",
                        "request_id": req_id,
                    },
                )
            q.append(now)

        return await call_next(request)
