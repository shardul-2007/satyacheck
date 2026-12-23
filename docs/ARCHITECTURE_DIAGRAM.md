# SatyaCheck Architecture Diagrams

## 1. End-to-End Verification Pipeline

```mermaid
flowchart TB
    User["User / Browser<br/>(Next.js App Router on Vercel)"] -->|Direct HTTPS Upload| API["FastAPI Backend<br/>(HF Docker Space :7860)"]

    subgraph Ingestion["1. Safe Ingestion"]
        API --> Validate["Magic-Byte, Size & UUID Validation"]
        Validate --> Render["PyMuPDF + Pillow Page PNGs<br/>(Temp Dir outside public/)"]
        Render --> Quality["Readability Diagnostics<br/>(Blur, Contrast, Resolution)"]
    end

    subgraph Inference["2. Patram 1.5 Layer"]
        Quality --> Client["PatramClient"]
        Client -->|PATRAM_PROVIDER=transformers| HF["TransformersAdapter<br/>(bharatgenai/Patram1.5-7B)"]
        Client -->|PATRAM_PROVIDER=vllm| VLLM["VLLMAdapter<br/>(OpenAI-compatible)"]
    end

    subgraph Verification["3. Independent Verification Engine"]
        HF & VLLM --> Ev["Module 1: EvidenceService<br/>(Page, Quote, Support, No Fabricated Boxes)"]
        HF & VLLM --> Recheck["Module 2: TargetedRecheckService<br/>(High-Risk Same-Model Consistency Check)"]
        HF & VLLM --> Rules["Module 3: RuleEngine<br/>(Precondition-Guarded Math, Dates, Units)"]
        Ev & Recheck & Rules --> Dec["Module 4: DecisionEngine<br/>(VERIFIED | REVIEW_REQUIRED | ABSTAIN)"]
        Dec --> Audit["Module 5: AuditService<br/>(Immutable Audit Trail)"]
    end

    Audit -->|VerifyResponse JSON| User
```

## 2. Deployment & Security Boundary

```mermaid
flowchart LR
    Browser["Browser"] -->|NEXT_PUBLIC_API_BASE_URL| Space["HF Docker Space (:7860)<br/>FastAPI + Patram 1.5"]
    Vercel["Vercel<br/>Next.js Static/SSR UI<br/>(No HF_TOKEN, No Weights)"] -.->|Serves UI| Browser
    Secrets["HF Space Secrets<br/>(HF_TOKEN)"] -.->|Server-side only| Space
```
