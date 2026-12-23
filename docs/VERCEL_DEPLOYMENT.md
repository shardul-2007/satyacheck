# Vercel Deployment Guide (SatyaCheck Frontend)

This guide covers deploying the **SatyaCheck Next.js App Router frontend** to **Vercel**, connected directly to the **Hugging Face Docker Space** backend.

> **Architecture & Security Rules:**
> - **No Patram inference in Vercel:** GPU inference (`bharatgenai/Patram1.5-7B`) runs exclusively on the Hugging Face Space backend, never inside Vercel serverless functions.
> - **No secrets in frontend:** Never place `HF_TOKEN` or `PATRAM_VLLM_API_KEY` in Vercel `NEXT_PUBLIC_*` variables.
> - **Direct uploads:** The browser uploads PDFs/images directly to `NEXT_PUBLIC_API_BASE_URL` (the HF Space backend) so large files do not hit Vercel's serverless body limits.
> - **No Vercel filesystem persistence:** The frontend is stateless; temporary rendered pages live on the backend.

---

## 1. Environment Variables

Configure in **Vercel Project → Settings → Environment Variables**:

| Variable | Environments | Example Value |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Production, Preview | `https://<your-space-name>.hf.space` |

*(For local development, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `frontend/.env.local`.)*

---

## 2. Backend CORS Configuration (Hugging Face Space)

On your Hugging Face Space backend (`satyacheck-backend`), configure CORS to allow both your Vercel production domain and preview deployments:

- **Live Vercel Production URL:** `https://frontend-seven-ecru-61la4jq9i8.vercel.app`
- **`ALLOWED_ORIGINS`:** `["https://frontend-seven-ecru-61la4jq9i8.vercel.app"]`
- **`ALLOWED_ORIGIN_REGEX`:** `https://.*\\.vercel\\.app` *(allows Vercel Preview URLs without opening `*`)*

---

## 3. Git Integration Deployment Steps

1. Push your repository to GitHub (ensure `.env`, `frontend/.env.local`, and model weights are not committed).
2. In the **Vercel Dashboard**, click **Add New → Project** and import your GitHub repository.
3. Set **Root Directory** to `frontend`.
4. Confirm **Framework Preset** is **Next.js** (Build Command: `npm run build`, Output Directory: `.next`).
5. Add `NEXT_PUBLIC_API_BASE_URL` pointing to your running Hugging Face Space URL.
6. Click **Deploy** and wait for Vercel to return a deployment URL.

---

## 4. Preview & Production Environments

- **Preview Deployments:** Automatically created for every Pull Request / branch push. Ensure `ALLOWED_ORIGIN_REGEX` is set on the backend so preview URLs can call `/api/v1/*`.
- **Production Deployment:** Triggered on pushes to `main`.
- **Post-Deploy Verification:** Open `/status` on the deployed Vercel URL and confirm:
  1. Backend connectivity succeeds (`GET /api/v1/system/status`).
  2. Patram 1.5 shows `REAL MODEL AVAILABLE`.
  3. Upload a synthetic test document on `/workspace` and verify a real extraction + audit report completes.
