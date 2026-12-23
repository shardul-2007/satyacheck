export type ReadabilityStatus = "READABLE" | "DEGRADED" | "UNREADABLE";

export interface PageQualityMetrics {
  blur_score: number;
  contrast_score: number;
  is_low_resolution: boolean;
  readability_status: ReadabilityStatus;
}

export interface DocumentPage {
  page_number: number;
  image_hash: string;
  image_dimensions: {
    width: number;
    height: number;
  };
  render_status: "RENDERED" | "FAILED";
  quality: PageQualityMetrics | null;
  preview_url: string;
}

export interface DocumentRecord {
  document_id: string;
  original_filename: string;
  file_type: "pdf" | "png" | "jpg" | "jpeg";
  page_count: number;
  file_sha256: string;
  created_at: string;
  processing_status:
    | "PENDING"
    | "RENDERED"
    | "PATRAM_COMPLETE"
    | "PATRAM_UNAVAILABLE"
    | "FAILED";
  pages: DocumentPage[];
  patram_note: string | null;
}
