# Contributing to SatyaCheck

Thank you for contributing to **SatyaCheck — The Trust Layer for Patram 1.5** (BharatGen Patram Innovision Hackathon 2026, Track 3: Zero Silent Errors).

## Core Integrity Rules
1. **Never fake Patram inference:** Do not simulate model outputs or substitute another AI model for `bharatgenai/Patram1.5-7B`.
2. **Never invent evidence:** Every page number, quote, or bounding box must come from real document artifacts or be explicitly marked `unavailable`.
3. **Separate model output from verification output:** Raw Patram responses and SatyaCheck verification verdicts must remain distinct in schemas, APIs, and UI.
4. **No sensitive data:** Use only synthetic or permitted public documents for datasets, tests, and demos.
5. **No secrets in code or frontend:** Keep `HF_TOKEN` and inference credentials strictly on the backend.

## Development Workflow
- Backend: Python 3.11+ with `FastAPI`, `Pydantic`, `PyMuPDF`, `Pillow`, `pytest`, `ruff`, `mypy`.
- Frontend: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui.
- Always run linters, type checks, and tests before submitting a PR.
