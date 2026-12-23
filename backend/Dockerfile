# SatyaCheck Backend (Hugging Face Docker Space)
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860 \
    HF_HOME=/tmp/hf_cache \
    PATRAM_MODEL=bharatgenai/Patram1.5-7B \
    PATRAM_PROVIDER=transformers \
    PATRAM_DEVICE=auto \
    PATRAM_TORCH_DTYPE=auto \
    PATRAM_LOAD_ON_STARTUP=true \
    MAX_CONCURRENT_INFERENCES=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Non-root user required by Hugging Face Spaces
RUN useradd -m -u 1000 user
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

COPY app ./app

RUN mkdir -p /tmp/hf_cache /tmp/satyacheck_docs \
    && chown -R user:user /app /tmp/hf_cache /tmp/satyacheck_docs

USER user

EXPOSE 7860

# Single worker so bharatgenai/Patram1.5-7B is loaded once into GPU VRAM
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1", "--timeout-graceful-shutdown", "30"]
