"""
Tests for Laboratory Report Extraction Parser
"""

from app.parsers.lab_parser import parse_lab_text

SYNTHETIC_LAB_REPORT = """
QUEST DIAGNOSTICS - CLINICAL REPORT
Specimen Collected: 2026-10-14
Patient: DOE, JOHN (SYNTHETIC RECORD)

Test Name              In Range    Out Of Range    Reference Range    Units
HEMOGLOBIN A1c                     6.1             4.0 - 5.6          %
FASTING GLUCOSE        92                          70 - 99            mg/dL
TOTAL CHOLESTEROL      185                         <200               mg/dL
HDL CHOLESTEROL        48                          >40                mg/dL
TRIGLYCERIDES                      168             <150               mg/dL
SERUM CREATININE       0.9                         0.7 - 1.3          mg/dL
eGFR                   88                          >60                mL/min/1.73m2
"""

def test_parse_lab_text_extracts_expected_candidates():
    result = parse_lab_text(SYNTHETIC_LAB_REPORT, report_id="test_rep_001")
    assert result.success is True
    assert result.detectedFacility == "Quest Diagnostics"
    assert result.collectionDate == "2026-10-14"
    assert len(result.candidates) >= 5

    names = [c.canonicalName for c in result.candidates]
    assert "Hemoglobin A1c" in names
    assert "Fasting Glucose" in names
    assert "Serum Creatinine" in names

    # Check A1c out-of-range detection
    a1c = next(c for c in result.candidates if c.canonicalName == "Hemoglobin A1c")
    assert a1c.numericValue == 6.1
    assert a1c.unit == "%"
    assert a1c.isOutOfRange is True

    # Check Fasting Glucose in-range detection
    glucose = next(c for c in result.candidates if c.canonicalName == "Fasting Glucose")
    assert glucose.numericValue == 92.0
    assert glucose.unit == "mg/dL"
    assert glucose.isOutOfRange is False

def test_empty_text_returns_safe_zero_candidates():
    result = parse_lab_text("", report_id="empty_test")
    assert result.success is False
    assert len(result.candidates) == 0
    assert result.overallConfidence == 0.0
