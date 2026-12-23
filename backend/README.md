---
title: SatyaCheck API
emoji: 🛡️
colorFrom: indigo
colorTo: slate
sdk: docker
app_port: 7860
pinned: false
license: apache-2.0
---

# SatyaCheck Backend — Hugging Face Docker Space

FastAPI verification backend for **`bharatgenai/Patram1.5-7B`**.

## Required Space Secrets & Variables
- **Secret:** `HF_TOKEN` (Hugging Face token with access accepted on `bharatgenai/Patram1.5-7B`)
- **Variables:**
  - `PATRAM_MODEL=bharatgenai/Patram1.5-7B`
  - `PATRAM_PROVIDER=transformers` (or `vllm` if pointing to an external vLLM server)
  - `PATRAM_LOAD_ON_STARTUP=true`
  - `MAX_CONCURRENT_INFERENCES=1`
  - `CORS_ORIGINS=["https://your-frontend-domain.com"]`
  - `HF_HOME=/data/.cache/huggingface` (recommended if Persistent Storage is attached)

See [docs/HF_SPACES_DEPLOYMENT.md](../docs/HF_SPACES_DEPLOYMENT.md) for the complete deployment guide.
