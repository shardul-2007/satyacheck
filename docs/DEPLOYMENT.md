# SatyaCheck Deployment Overview

SatyaCheck uses a split deployment architecture so heavy 7B VLM inference never runs in frontend serverless functions:

1. **Backend + Patram 1.5 (`backend/`):** Deployed as a **Hugging Face Docker Space** on port `7860` with GPU hardware (>= 24 GB VRAM) or connected to an external vLLM/HF Inference Endpoint.
   - See [docs/HF_SPACES_DEPLOYMENT.md](HF_SPACES_DEPLOYMENT.md).
2. **Frontend (`frontend/`):** Deployed as a **Next.js App Router** application on **Vercel**, uploading documents directly to `NEXT_PUBLIC_API_BASE_URL` (the HF Space URL).
   - See [docs/VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md).

## Security Checklist Before Going Live
- `HF_TOKEN` is stored **only** in Hugging Face Space Secrets, never in `NEXT_PUBLIC_*` or Git.
- `ALLOWED_ORIGINS` and `ALLOWED_ORIGIN_REGEX` on the backend restrict CORS to your Vercel production and preview URLs.
- `PERSIST_UPLOADS=false` ensures raw uploads are deleted immediately after rendering.
