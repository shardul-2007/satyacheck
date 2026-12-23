import type {
  BenchmarkSummary,
  HealthResponse,
  SystemStatusResponse,
  VerifyResponse,
} from "@/types/audit";
import type { DocumentRecord } from "@/types/document";

export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/+$/, "");

const DEFAULT_TIMEOUT_MS = 45_000;
const INFERENCE_TIMEOUT_MS = 130_000;

function formatConnectionError(err: unknown): Error {
  if (err instanceof DOMException && err.name === "AbortError") {
    return new Error(
      `Request to SatyaCheck backend (${API_BASE_URL}) timed out. If the backend is waking from a cold start, please retry in a few seconds.`
    );
  }
  const msg = err instanceof Error ? err.message : "Network error";
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    API_BASE_URL.includes("localhost")
  ) {
    return new Error(
      `Backend URL is not configured for production (currently ${API_BASE_URL}). Set NEXT_PUBLIC_API_BASE_URL to your deployed SatyaCheck backend URL.`
    );
  }
  return new Error(
    `Unable to connect to SatyaCheck backend at ${API_BASE_URL} (${msg}). Ensure the FastAPI server is running.`
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    throw formatConnectionError(err);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/health`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Backend health check failed (HTTP ${res.status})`);
  }
  return (await res.json()) as HealthResponse;
}

export async function fetchSystemStatus(): Promise<SystemStatusResponse> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/system/status`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`System status check failed (HTTP ${res.status})`);
  }
  return (await res.json()) as SystemStatusResponse;
}

export async function uploadDocument(
  file: File,
  onProgress?: (pct: number) => void
): Promise<DocumentRecord> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/api/v1/documents?run_patram=false`);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 70));
      }
    };

    xhr.onload = () => {
      if (onProgress) onProgress(100);
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as DocumentRecord);
        } else {
          reject(new Error(data?.detail ?? `Upload failed (HTTP ${xhr.status})`));
        }
      } catch {
        reject(new Error(`Unexpected response (HTTP ${xhr.status})`));
      }
    };

    xhr.timeout = INFERENCE_TIMEOUT_MS;
    xhr.ontimeout = () => {
      reject(
        new Error(
          `Upload to SatyaCheck backend (${API_BASE_URL}) timed out. If the backend is waking from a cold start, please retry.`
        )
      );
    };
    xhr.onerror = () => {
      reject(formatConnectionError(new Error("Network error")));
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

export async function fetchDocument(documentId: string): Promise<DocumentRecord> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/v1/documents/${encodeURIComponent(documentId)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.detail ?? `Document not found (HTTP ${res.status})`);
  }
  return (await res.json()) as DocumentRecord;
}

export async function deleteDocument(documentId: string): Promise<void> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/v1/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE" }
  );
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete document (HTTP ${res.status})`);
  }
}

export async function runVerification(payload: {
  document_id: string;
  extraction_template: "invoice" | "form" | "custom";
  selected_fields?: string[];
  question?: string;
  verification_mode?: "standard" | "strict";
}): Promise<VerifyResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/v1/documents/${encodeURIComponent(payload.document_id)}/verify`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    INFERENCE_TIMEOUT_MS
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.detail ?? `Verification failed (HTTP ${res.status})`);
  }
  return data as VerifyResponse;
}

export async function fetchVerification(
  verificationId: string
): Promise<VerifyResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/v1/verifications/${encodeURIComponent(verificationId)}`,
    { cache: "no-store" }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.detail ?? `Verification not found (HTTP ${res.status})`);
  }
  return data as VerifyResponse;
}

export async function fetchLatestBenchmark(): Promise<BenchmarkSummary> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/benchmark/summary`, {
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.detail ?? `Benchmark summary unavailable (HTTP ${res.status})`);
  }
  return data as BenchmarkSummary;
}
