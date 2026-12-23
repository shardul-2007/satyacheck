"""Unit tests for SatyaCheck verification engine (VERIFIED, REVIEW_REQUIRED, ABSTAIN)."""

from pathlib import Path

import httpx
from PIL import Image

from app.schemas.extraction import ExtractedField
from app.schemas.verification import PageArtifact, PageQualityMetrics
from app.services.evidence_service import EvidenceService
from app.services.providers import UnconfiguredProvider, VLLMProvider
from app.services.rule_engine import RuleEngine
from app.services.targeted_recheck import TargetedRecheckService
from app.services.verification_service import VerificationService


def _make_page(
    tmp_path: Path,
    page_number: int = 1,
    readability: str = "READABLE",
) -> PageArtifact:
    img_path = tmp_path / f"page_{page_number:03d}.png"
    Image.new("RGB", (800, 1000), color="white").save(img_path, format="PNG")
    return PageArtifact(
        page_number=page_number,
        image_path=str(img_path),
        image_hash="abc123",
        width_px=800,
        height_px=1000,
        dpi=200,
        quality=PageQualityMetrics(
            blur_score=100.0 if readability == "READABLE" else 5.0,
            contrast_score=40.0 if readability == "READABLE" else 4.0,
            is_low_resolution=False,
            readability_status=readability,  # type: ignore[arg-type]
        ),
    )


def _mock_vllm_recheck(responses: dict[str, str]) -> VLLMProvider:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{"id": "bharatgenai/Patram1.5-7B"}]})
        body_text = request.content.decode("utf-8")
        for key, content in responses.items():
            if key in body_text:
                return httpx.Response(
                    200, json={"choices": [{"message": {"content": content}}]}
                )
        fallback_json = (
            '{"field_name": "unknown", "value": null, "model_abstained": true}'
        )
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": fallback_json}}]},
        )

    return VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        transport=httpx.MockTransport(handler),
    )


def test_evidence_service_detects_missing_conflicting_and_unsupported(tmp_path: Path) -> None:
    pages = [_make_page(tmp_path, 1)]
    svc = EvidenceService()

    # Missing page & quote
    missing = svc.validate(
        ExtractedField(
            field_name="invoice_number",
            value="INV-1",
            source_page=99,
            evidence_quote=None,
            extraction_method="patram_structured",
        ),
        pages,
    )
    assert missing.page_exists is False
    assert missing.evidence_missing is True
    assert missing.locator_status == "UNAVAILABLE"

    # Unsupported numeric transformation
    unsupported = svc.validate(
        ExtractedField(
            field_name="grand_total",
            value="INR 1,180.00",
            normalized_value=9999.0,
            source_page=1,
            evidence_quote="Grand Total: INR 1,180.00",
            extraction_method="patram_structured",
        ),
        pages,
    )
    assert unsupported.unsupported_transformation is True
    assert unsupported.is_self_reported_only is True


def test_rule_engine_respects_preconditions_and_never_assumes_discount_zero() -> None:
    engine = RuleEngine(required_fields=["invoice_number", "grand_total"])

    # Missing discount -> R002 must be NOT_APPLICABLE (never assumes discount = 0)
    fields_no_discount = [
        ExtractedField(
            field_name="invoice_number",
            value="INV-1",
            source_page=1,
            evidence_quote="INV-1",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="subtotal",
            value="1000",
            normalized_value=1000.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="tax_amount",
            value="180",
            normalized_value=180.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="grand_total",
            value="1180",
            normalized_value=1180.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="amount_in_words",
            value="One Thousand One Hundred Eighty Rupees Only",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="invoice_date",
            value="31/02/2026",
            extraction_method="patram_structured",
        ),
    ]
    evals = {r.rule_id: r for r in engine.evaluate(fields_no_discount)}
    assert evals["R002_TOTAL_EQUATION"].status == "NOT_APPLICABLE"
    assert evals["R005_AMOUNT_IN_WORDS"].status == "PASS"
    assert evals["R004_VALID_DATE_INVOICE_DATE"].status == "FAIL"
    assert evals["R006_REQUIRED_FIELDS"].status == "PASS"

    # Explicit discount=0 + matching line items + unit conversion
    fields_complete = [
        *fields_no_discount[:4],
        ExtractedField(
            field_name="discount",
            value="0",
            normalized_value=0.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="line_item_amount_1",
            value="600",
            normalized_value=600.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="line_item_amount_2",
            value="400",
            normalized_value=400.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="quantity",
            value="2",
            normalized_value=2.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="unit_rate",
            value="300",
            normalized_value=300.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="line_amount",
            value="600",
            normalized_value=600.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="source_quantity",
            value="2",
            normalized_value=2.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="source_unit",
            value="kg",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="target_quantity",
            value="2000",
            normalized_value=2000.0,
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="target_unit",
            value="g",
            extraction_method="patram_structured",
        ),
    ]
    evals_complete = {r.rule_id: r for r in engine.evaluate(fields_complete)}
    assert evals_complete["R001_SUBTOTAL_LINE_ITEMS"].status == "PASS"
    assert evals_complete["R002_TOTAL_EQUATION"].status == "PASS"
    assert evals_complete["R003_LINE_ITEM_PRODUCT"].status == "PASS"
    assert evals_complete["R007_UNIT_CONVERSION"].status == "PASS"


def test_verification_outcome_verified(tmp_path: Path) -> None:
    pages = [_make_page(tmp_path, 1)]
    adapter = _mock_vllm_recheck(
        {
            "grand_total": (
                '{"field_name": "grand_total", "value": "INR 1,180.00", '
                '"normalized_value": 1180.0, "source_page": 1, '
                '"evidence_quote": "Grand Total: INR 1,180.00", "model_abstained": false}'
            )
        }
    )
    svc = VerificationService(adapter=adapter)
    fields = [
        ExtractedField(
            field_name="vendor_notes",
            value="Net 30",
            source_page=1,
            evidence_quote="Terms: Net 30",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="grand_total",
            value="INR 1,180.00",
            normalized_value=1180.0,
            source_page=1,
            evidence_quote="Grand Total: INR 1,180.00",
            extraction_method="patram_structured",
        ),
    ]
    report = svc.verify_fields(
        document_id="doc-1",
        model_id="bharatgenai/Patram1.5-7B",
        fields=fields,
        pages=pages,
    )
    assert report.trust_status == "PASS"
    assert report.summary_counts.verified == 2
    by_name = {f.field_name: f for f in report.fields}
    assert by_name["vendor_notes"].decision == "VERIFIED"
    assert by_name["vendor_notes"].targeted_recheck.executed is False
    assert by_name["grand_total"].decision == "VERIFIED"
    assert by_name["grand_total"].qualitative_evidence_status == "SUFFICIENT"
    assert (
        by_name["grand_total"].targeted_recheck.check_nature
        == "consistency_check_same_model"
    )


def test_verification_outcome_review_required_on_conflict_and_rule_fail(
    tmp_path: Path,
) -> None:
    pages = [_make_page(tmp_path, 1)]
    # Recheck disagrees with primary grand_total (1280 vs 1180)
    adapter = _mock_vllm_recheck(
        {
            "grand_total": (
                '{"field_name": "grand_total", "value": "INR 1,280.00", '
                '"normalized_value": 1280.0, "source_page": 1, '
                '"evidence_quote": "Grand Total: INR 1,280.00", "model_abstained": false}'
            ),
            "subtotal": (
                '{"field_name": "subtotal", "value": "1000", '
                '"normalized_value": 1000.0, "source_page": 1, '
                '"evidence_quote": "Subtotal: 1000", "model_abstained": false}'
            ),
            "tax_amount": (
                '{"field_name": "tax_amount", "value": "180", '
                '"normalized_value": 180.0, "source_page": 1, '
                '"evidence_quote": "Tax: 180", "model_abstained": false}'
            ),
            "discount": (
                '{"field_name": "discount", "value": "0", '
                '"normalized_value": 0.0, "source_page": 1, '
                '"evidence_quote": "Discount: 0", "model_abstained": false}'
            ),
        }
    )
    svc = VerificationService(adapter=adapter)
    fields = [
        ExtractedField(
            field_name="subtotal",
            value="1000",
            normalized_value=1000.0,
            source_page=1,
            evidence_quote="Subtotal: 1000",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="tax_amount",
            value="180",
            normalized_value=180.0,
            source_page=1,
            evidence_quote="Tax: 180",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="discount",
            value="0",
            normalized_value=0.0,
            source_page=1,
            evidence_quote="Discount: 0",
            extraction_method="patram_structured",
        ),
        ExtractedField(
            field_name="grand_total",
            value="INR 1,180.00",
            normalized_value=1180.0,
            source_page=1,
            evidence_quote="Grand Total: INR 1,180.00",
            extraction_method="patram_structured",
        ),
    ]
    report = svc.verify_fields(
        document_id="doc-2",
        model_id="bharatgenai/Patram1.5-7B",
        fields=fields,
        pages=pages,
    )
    assert report.trust_status == "ACTION_REQUIRED"
    by_name = {f.field_name: f for f in report.fields}
    assert by_name["grand_total"].decision == "REVIEW_REQUIRED"
    assert by_name["grand_total"].targeted_recheck.agrees_with_primary is False


def test_verification_outcome_abstain_on_missing_evidence_and_unreadable_page(
    tmp_path: Path,
) -> None:
    pages = [
        _make_page(tmp_path, 1, readability="READABLE"),
        _make_page(tmp_path, 2, readability="UNREADABLE"),
    ]
    svc = VerificationService(
        adapter=UnconfiguredProvider(model_id="bharatgenai/Patram1.5-7B"),
        recheck_service=TargetedRecheckService(
            UnconfiguredProvider(model_id="bharatgenai/Patram1.5-7B")
        ),
    )
    fields = [
        # Missing quote -> ABSTAIN
        ExtractedField(
            field_name="vendor_name",
            value="Acme Corp",
            source_page=1,
            evidence_quote=None,
            extraction_method="patram_structured",
        ),
        # Unreadable page -> ABSTAIN
        ExtractedField(
            field_name="stamp_present",
            value="true",
            source_page=2,
            evidence_quote="Stamp",
            extraction_method="patram_structured",
        ),
        # Model abstained -> ABSTAIN
        ExtractedField(
            field_name="tax_amount",
            value=None,
            source_page=1,
            evidence_quote=None,
            model_abstained=True,
            extraction_method="patram_structured",
        ),
    ]
    report = svc.verify_fields(
        document_id="doc-3",
        model_id="bharatgenai/Patram1.5-7B",
        fields=fields,
        pages=pages,
    )
    assert report.trust_status == "ABSTAINED_DOCUMENT"
    assert report.summary_counts.abstain == 3
    for entry in report.fields:
        assert entry.decision == "ABSTAIN"
        assert entry.qualitative_evidence_status == "UNAVAILABLE"
