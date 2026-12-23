"use client";

import React, { useRef, useState } from "react";
import { Upload } from "lucide-react";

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
        className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
          isDragging
            ? "border-indigo-400 bg-indigo-950/30"
            : "border-slate-700 bg-slate-900/60 hover:border-slate-500"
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
        <Upload className="mx-auto h-8 w-8 text-indigo-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-100">
          Drag and drop a synthetic or public document, or press Enter to browse
        </p>
        <p className="mt-1 text-xs text-slate-400">
          PDF, PNG, JPG, JPEG · Max 25 MB · Stored temporarily outside public/
        </p>

        {isUploading && (
          <div className="mx-auto mt-5 max-w-sm" role="status" aria-live="polite">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Validating & rendering pages…</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-indigo-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {displayError && (
        <div
          role="alert"
          className="rounded-md border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200"
        >
          {displayError}
        </div>
      )}
    </div>
  );
}
