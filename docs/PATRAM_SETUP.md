# Patram 1.5 (`bharatgenai/Patram1.5-7B`) Setup & Hardware Guide

## 1. Model Access & Secret Handling
1. Visit [bharatgenai/Patram1.5-7B](https://huggingface.co/bharatgenai/Patram1.5-7B) on Hugging Face and accept the repository's access conditions.
2. Generate a Hugging Face read token (`HF_TOKEN`).
3. Set `HF_TOKEN` **only** in backend environment variables (`.env` on the server). Never place `HF_TOKEN` in `frontend/`, `NEXT_PUBLIC_*`, or Git.

---

## 2. Hardware Requirements

`bharatgenai/Patram1.5-7B` is a 7B-parameter vision-language model:

| Mode | Recommended Hardware | Precision | Notes |
| :--- | :--- | :--- | :--- |
| **GPU (Recommended)** | NVIDIA GPU with **16–24 GB VRAM** (e.g., A10G, L4, RTX 3090/4090, A100) + 32 GB system RAM | `bfloat16` (or `float16` on older CUDA) | Fast page inference; supports vLLM or Transformers |
| **CPU (Fallback / Dev only)** | 32 GB+ system RAM | `float32` | Very slow per page; suitable only for smoke tests |
| **Disk Space** | ~18–20 GB free | — | For Hugging Face model weights cache |

---

## 3. Startup Option A: OpenAI-Compatible vLLM Server (Recommended for Production)

```bash
# Terminal 1: Start vLLM serving bharatgenai/Patram1.5-7B
export HF_TOKEN=hf_your_token_here
vllm serve bharatgenai/Patram1.5-7B --trust-remote-code --port 8001

# Terminal 2: Start SatyaCheck Backend
cd backend
export PATRAM_PROVIDER=vllm
export PATRAM_VLLM_BASE_URL=http://localhost:8001/v1
export PATRAM_VLLM_MODEL_NAME=bharatgenai/Patram1.5-7B
.venv/Scripts/uvicorn app.main:app --port 8000
```

---

## 4. Startup Option B: Local Hugging Face Transformers

```bash
cd backend
uv pip install -e ".[dev,transformers]"
```

Configure `.env`:
```ini
PATRAM_PROVIDER=transformers
PATRAM_MODEL_ID=bharatgenai/Patram1.5-7B
HF_TOKEN=hf_your_token_here
PATRAM_DEVICE=auto
PATRAM_TORCH_DTYPE=auto
PATRAM_LOAD_ON_STARTUP=true
```

Then start the backend (loads the model once per worker):
```bash
.venv/Scripts/uvicorn app.main:app --port 8000
```

---

## 5. Smoke Test

```bash
cd backend
.venv/Scripts/python ../scripts/patram_smoke_test.py
```

`GET /api/health` reports one of four explicit states:
- `REAL MODEL AVAILABLE`
- `MODEL NOT CONFIGURED`
- `MODEL LOADING`
- `MODEL ERROR`
