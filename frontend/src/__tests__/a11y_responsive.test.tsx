import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DecisionBadge } from "@/components/DecisionBadge";
import { DocumentPreview } from "@/components/DocumentPreview";
import { ModelStatus } from "@/components/ModelStatus";
import { Navbar } from "@/components/Navbar";
import { UploadDropzone } from "@/components/UploadDropzone";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("SatyaCheck Frontend Accessibility & Responsive UI", () => {
  it("renders accessible primary navigation and responsive mobile menu toggle", () => {
    render(<Navbar />);
    expect(screen.getByRole("navigation", { name: /primary navigation/i })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /toggle navigation menu/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("supports keyboard-accessible UploadDropzone and rejects unsupported files", () => {
    const onSelect = vi.fn();
    render(
      <UploadDropzone
        onFileSelected={onSelect}
        isUploading={false}
        progress={0}
        error={null}
      />
    );
    const dropzone = screen.getByRole("button", {
      name: /upload pdf, png, jpg, or jpeg document/i,
    });
    expect(dropzone).toHaveAttribute("tabindex", "0");

    const badFile = new File(["hello"], "malware.exe", { type: "application/octet-stream" });
    const input = dropzone.querySelector("input[type='file']") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByRole("alert")).toHaveTextContent(/unsupported file type/i);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("renders all three DecisionBadge states", () => {
    const { rerender } = render(<DecisionBadge decision="VERIFIED" />);
    expect(screen.getByText("VERIFIED")).toBeInTheDocument();
    rerender(<DecisionBadge decision="REVIEW_REQUIRED" />);
    expect(screen.getByText("REVIEW_REQUIRED")).toBeInTheDocument();
    rerender(<DecisionBadge decision="ABSTAIN" />);
    expect(screen.getByText("ABSTAIN")).toBeInTheDocument();
  });

  it("never fabricates bounding-box highlights when coordinates are unavailable", () => {
    render(
      <DocumentPreview
        pages={[
          {
            page_number: 1,
            image_hash: "abcdef123456",
            image_dimensions: { width: 800, height: 1000 },
            render_status: "RENDERED",
            quality: null,
            preview_url: "/api/v1/documents/1/pages/1",
          },
        ]}
        activePage={1}
        onSelectPage={() => {}}
        highlightBox={null}
        evidenceQuote="Grand Total: INR 1,180.00"
      />
    );
    expect(screen.queryByLabelText(/verified evidence bounding region/i)).not.toBeInTheDocument();
    expect(screen.getByText(/coordinate highlight unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Grand Total: INR 1,180.00/)).toBeInTheDocument();
  });

  it("displays explicit MODEL NOT CONFIGURED and unavailable backend states", () => {
    const { rerender } = render(
      <ModelStatus health={null} loading={false} error="Connection refused" />
    );
    expect(screen.getByRole("status")).toHaveTextContent(/backend connection unavailable/i);

    rerender(
      <ModelStatus
        loading={false}
        error={null}
        health={{
          status: "degraded",
          service: "SatyaCheck API",
          version: "0.1.0",
          environment: "test",
          patram: {
            provider: "none",
            model_id: "bharatgenai/Patram1.5-7B",
            configured: false,
            reachable: false,
            availability_state: "MODEL NOT CONFIGURED",
            status: "NOT_CONFIGURED",
            detail: "Set PATRAM_PROVIDER to vllm or transformers.",
          },
        }}
      />
    );
    expect(screen.getByText("MODEL NOT CONFIGURED")).toBeInTheDocument();
  });
});
