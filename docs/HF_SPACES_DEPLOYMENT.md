# Hugging Face Spaces Deployment Guide (SatyaCheck Backend)

This guide covers deploying the **SatyaCheck FastAPI backend + `bharatgenai/Patram1.5-7B`** as a **Hugging Face Docker Space** listening on port `7860`.

> **Important Cost & Verification Notice:**
> - **GPU hardware on Hugging Face Spaces is NOT free.** Running a 7B vision-language model (`bharatgenai/Patram1.5-7B`) requires a paid GPU Space (at least **24 GB VRAM**, such as **Nvidia A10G** or **Nvidia L4**).
> - **Do not** claim deployment success until the Space is running, `/ready` returns `200`, and a real sample document inference succeeds.

---

## Step-by-Step Manual Deployment

1. **Create or open a Hugging Face account**
   - Sign in at [huggingface.co](https://huggingface.co).
2. **Accept access conditions on the Patram 1.5 model page**
   - Visit [`bharatgenai/Patram1.5-7B`](https://huggingface.co/bharatgenai/Patram1.5-7B), review the license/access terms, and click **Agree / Access repository**.
   - Create a **Read** access token (`HF_TOKEN`) under **Settings → Access Tokens**.
3. **Create a new Space**
   - Go to **Spaces → Create new Space**.
   - Name it **`satyacheck-backend`** and choose **Docker** as the Space SDK (Blank Docker template).
4. **Select compatible GPU hardware**
   - Choose a GPU tier with **>= 24 GB VRAM** (e.g., **Nvidia L4 (24 GB)** or **Nvidia A10G (24 GB)**).
   - *(Optional)* Attach **Persistent Storage** and set `HF_HOME=/data/.cache/huggingface` so model weights are cached across restarts without re-downloading.
5. **Configure Space Secrets and Environment Variables**
   - Under **Settings → Variables and secrets**:
     - **Secret:** `HF_TOKEN` = `<your_hf_read_token>` (never put this in Variables or Git)
     - **Variable:** `PATRAM_MODEL` = `bharatgenai/Patram1.5-7B` (also accepts `MODEL_ID`)
     - **Variable:** `PATRAM_PROVIDER` = `transformers`
     - **Variable:** `PATRAM_LOAD_ON_STARTUP` = `true`
     - **Variable:** `MAX_CONCURRENT_INFERENCES` = `1`
     - **Variable:** `ALLOWED_ORIGINS` = `["https://frontend-seven-ecru-61la4jq9i8.vercel.app"]`
6. **Push only the `backend/` folder to the Space repository**
   ```bash
   git clone https://huggingface.co/spaces/<your-username>/satyacheck-api
   cp -r satya-check/backend/* satyacheck-api/
   cp satya-check/backend/.dockerignore satyacheck-api/
   cd satyacheck-api
   git add .
   git commit -m "Deploy SatyaCheck backend for Patram 1.5"
   git push
   ```
   *(Verify no `.venv/`, `.env`, or model weight files are staged.)*
7. **Wait for the Space to build and start**
   - Watch the Space **Logs** tab for:
     - `{"event": "service_starting", ...}`
     - `{"event": "model_loading_started", ...}`
     - `{"event": "model_loading_finished", "availability_state": "REAL MODEL AVAILABLE", ...}`
8. **Verify `/health` and `/ready`**
   ```bash
   curl https://<your-space-url>.hf.space/health
   # Expected: {"status":"alive","service":"SatyaCheck API","version":"0.1.0"}

   curl https://<your-space-url>.hf.space/ready
   # Expected HTTP 200: {"ready":true,"availability_state":"REAL MODEL AVAILABLE",...}
   ```
9. **Run a real sample document inference**
   - Upload a synthetic document (`POST /api/v1/documents?run_patram=false`) and run `POST /api/v1/documents/{document_id}/verify` (or point the Next.js frontend `NEXT_PUBLIC_API_BASE_URL` to `https://<your-space-url>.hf.space`).

---

## Fallback if Docker Space GPU Memory / Compatibility Is Insufficient

If `transformers` fails on a smaller GPU (e.g., 16 GB T4 OOM during `bfloat16` weight loading or custom architecture incompatibility):
1. **Option 1 — External vLLM GPU Host (Recommended):**
   - Run `vllm serve bharatgenai/Patram1.5-7B --trust-remote-code --port 8001` on a dedicated 24 GB+ GPU VM/provider.
   - Set `PATRAM_PROVIDER=vllm`, `PATRAM_VLLM_BASE_URL=https://<gpu-host>/v1`, and `PATRAM_VLLM_API_KEY` (as a Space Secret) on a lightweight CPU Space.
2. **Option 2 — Hugging Face Dedicated Inference Endpoint:**
   - Deploy `bharatgenai/Patram1.5-7B` as a Hugging Face Inference Endpoint with OpenAI-compatible serving, and connect the SatyaCheck backend via `PATRAM_PROVIDER=vllm` + `PATRAM_VLLM_BASE_URL`.
