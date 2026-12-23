"use client";

import React, { useRef, useState } from "react";
import { FolderOpen, Upload } from "lucide-react";

import { MiniScanIllustration } from "@/components/DocumentIllustrations";

const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  isUploading: boolean;
  progress: number;
  error: string | null;
}

export function UploadDropzone({
  onFileSelected,
  isUploading,
  progress,
  error,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const validateAndEmit = (file: File) => {
    setClientError(null);
    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setClientError(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
      return;
    }
    if (file.size === 0) {
      setClientError("Selected file is empty.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setClientError("File exceeds the 25 MB upload limit.");
      return;
    }
    onFileSelected(file);
  };

  const displayError = clientError ?? error;

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload PDF, PNG, JPG, or JPEG document"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) validateAndEmit(file);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-[#D95D39] bg-[#FDF1EC]"
            : "border-[#D6CEC0] bg-white hover:border-[#D95D39]/60 hover:bg-[#FAF8F4]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) validateAndEmit(file);
          }}
        />
        <div className="mx-auto flex w-fit items-center gap-3">
          <MiniScanIllustration className="h-10 w-9" />
          <Upload className="h-6 w-6 text-[#D95D39]" aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-semibold text-[#1C1917]">
          Drag and drop a synthetic or permitted public document
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D39] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm">
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Browse Files
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#57534E]">
          <span className="rounded-md bg-[#F3EFE6] px-2 py-0.5 font-medium">
            Formats: PDF, PNG, JPG, JPEG
          </span>
          <span className="rounded-md bg-[#F3EFE6] px-2 py-0.5 font-medium">
            Max size: 25 MB (20 pages)
          </span>
        </div>

        {isUploading && (
          <div className="mx-auto mt-5 max-w-sm" role="status" aria-live="polite">
            <div className="flex justify-between text-xs text-[#57534E]">
              <span>Validating &amp; rendering pages…</span>
              <span className="font-mono font-medium text-[#1C1917]">{progress}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
              <div
                className="h-full bg-[#D95D39] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {displayError && (
        <div
          role="alert"
          className="rounded-lg border border-[#E8B8B8] bg-[#FDF0F0] p-3 text-xs font-medium text-[#B33A3A]"
        >
          {displayError}
        </div>
      )}
    </div>
  );
}
