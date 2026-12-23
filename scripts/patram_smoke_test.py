"""Smoke-test script for real BharatGen Patram 1.5 integration.

Usage:
    cd backend
    .venv/Scripts/python ../scripts/patram_smoke_test.py --image path/to/page.png

If --image is omitted, a temporary synthetic sample invoice PNG is generated.
Never simulates or fakes Patram output if no real model is configured/available.
"""

from __future__ import annotations

import argparse
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import get_settings  # noqa: E402
from app.services.patram_client import PatramClient, get_patram_adapter  # noqa: E402


def _create_synthetic_sample(path: Path) -> Path:
    img = Image.new("RGB", (800, 500), color="white")
    draw = ImageDraw.Draw(img)
    draw.text((40, 40), "SYNTHETIC SAMPLE INVOICE", fill="black")
    draw.text((40, 90), "Invoice Number: INV-SYN-2026-001", fill="black")
    draw.text((40, 130), "Invoice Date: 2026-03-15", fill="black")
    draw.text((40, 170), "Subtotal: INR 1000.00", fill="black")
    draw.text((40, 210), "Tax (18%): INR 180.00", fill="black")
    draw.text((40, 250), "Grand Total: INR 1180.00", fill="black")
    img.save(path, format="PNG")
    return path


def main() -> int:
    parser = argparse.ArgumentParser(description="SatyaCheck Patram 1.5 Smoke Test")
    parser.add_argument("--image", type=Path, default=None, help="Path to sample PNG/JPG")
    args = parser.parse_args()

    settings = get_settings()
    adapter = get_patram_adapter(settings)
    health = adapter.health()
    print(f"Provider:           {health.provider}")
    print(f"Model ID:           {health.model_id}")
    print(f"Availability State: {health.availability_state}")
    print(f"Detail:             {health.detail}")

    if health.availability_state == "MODEL NOT CONFIGURED":
        print("Exiting cleanly: configure PATRAM_PROVIDER=vllm or transformers to run.")
        return 0

    if settings.patram_provider == "transformers":
        print("Warming up local Transformers model...")
        health = adapter.warmup()
        print(f"Post-warmup State:  {health.availability_state}")

    if health.availability_state != "REAL MODEL AVAILABLE":
        print(f"Model not ready ({health.availability_state}): {health.detail}")
        return 1

    client = PatramClient(adapter)
    with tempfile.TemporaryDirectory(prefix="patram_smoke_") as tmp:
        image_path = args.image or _create_synthetic_sample(Path(tmp) / "sample.png")
        print(f"Running structured extraction on: {image_path}")
        result = client.extract_structured_fields(
            image_path,
            fields=["invoice_number", "invoice_date", "grand_total"],
            page_number=1,
        )
        print(f"Inference status: {result.raw_response.status}")
        print(f"Latency (ms):     {result.raw_response.latency_ms}")
        print("Extracted fields:")
        for field in result.fields:
            print(f"  - {field.field_name}: {field.value!r} (abstained={field.model_abstained})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
