# BharatGen Patram 1.5 Integration Guide

SatyaCheck integrates directly with **`bharatgenai/Patram1.5-7B`** ([Hugging Face Model Card](https://huggingface.co/bharatgenai/Patram1.5-7B)) through a pluggable provider abstraction (`backend/app/services/providers/`).

---

## 1. Provider Abstraction

| Provider | Setting | How It Works |
| :--- | :--- | :--- |
| **`TransformersProvider`** | `PATRAM_PROVIDER=transformers` | Loads `AutoProcessor` and `AutoModelForImageTextToText` with `trust_remote_code=True` and backend-only `HF_TOKEN`. Runs `model.eval()` + `torch.inference_mode()` once per worker under a thread lock. |
| **`VLLMProvider`** | `PATRAM_PROVIDER=vllm` | Sends multimodal `/chat/completions` requests (base64 page PNG + strict JSON prompt) to an OpenAI-compatible vLLM server with configurable timeouts and transient retries. |
| **`UnconfiguredProvider`** | `PATRAM_PROVIDER=none` | Explicitly reports `MODEL NOT CONFIGURED` and never fakes inference. |

---

## 2. Model Operations (`PatramClient`)
1. **Document Page Understanding** (`understand_page`)
2. **Visual Question Answering** (`answer_question`)
3. **Structured Field Extraction** (`extract_structured_fields`)
4. **Targeted Field Recheck** (`recheck_field`) — independent neutral prompt on the original page image
5. **Uncertainty & Abstention Handling** — enforces `null` + `model_abstained=true` when evidence is missing, blank, or blurred, and never fabricates bounding boxes.

See [docs/PATRAM_SETUP.md](PATRAM_SETUP.md) for hardware requirements and smoke-test instructions (`scripts/patram_smoke_test.py`).
