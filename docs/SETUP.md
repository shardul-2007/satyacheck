# SatyaCheck Local Setup Guide

## Prerequisites
- **Python:** 3.11+ (tested on 3.14) and `uv` (or `pip`)
- **Node.js:** 20+ (tested on 24.x) and `npm`
- **Git**

---

## 1. Clone & Configure Environment

```bash
git clone https://github.com/<your-org>/satyacheck.git
cd satyacheck
cp .env.example .env
```

Edit `.env` for your local setup (keep `PATRAM_PROVIDER=none` if you only want to run tests/UI without GPU weights).

---

## 2. Backend Setup

```bash
cd backend
uv venv
uv pip install -e ".[dev]"
```

Run backend verification:
```bash
.venv/Scripts/ruff check app tests ../evaluation
.venv/Scripts/mypy app
.venv/Scripts/pytest -v
```

Start the backend server:
```bash
.venv/Scripts/uvicorn app.main:app --reload --port 8000
```

---

## 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
```

Run frontend checks:
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Start the frontend dev server:
```bash
npm run dev
```

Open `http://localhost:3000`.
