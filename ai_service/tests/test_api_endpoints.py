"""
Tests for AI Service FastAPI Endpoints
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

SYNTHETIC_LAB_TEXT = """
LABCORP - PATIENT REPORT
Collected: 2026-09-18
Test Name         Result    Flag    Reference
Fasting Glucose   112       HIGH    70-99 mg/dL
Hemoglobin A1c    5.4               4.0-5.6 %
"""

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "HEALTHY"
    assert data["service"] == "smart-medication-ai"

def test_extract_lab_report_unauthorized_without_secret():
    payload = {
        "reportId": "rep_test_unauth",
        "rawText": SYNTHETIC_LAB_TEXT
    }
    response = client.post("/extract/lab-report", json=payload)
    assert response.status_code == 401

def test_extract_lab_report_success_with_internal_secret():
    payload = {
        "reportId": "rep_test_auth",
        "rawText": SYNTHETIC_LAB_TEXT
    }
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    response = client.post("/extract/lab-report", json=payload, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["reportId"] == "rep_test_auth"
    assert len(data["candidates"]) >= 2

    biomarker_names = [c["canonicalName"] for c in data["candidates"]]
    assert "Fasting Glucose" in biomarker_names
    assert "Hemoglobin A1c" in biomarker_names

def test_extract_lab_report_upload_multipart():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    files = {
        "file": ("lab_report.txt", SYNTHETIC_LAB_TEXT.encode("utf-8"), "text/plain")
    }
    data = {
        "reportId": "rep_multipart_test"
    }
    response = client.post("/extract/lab-report/upload", files=files, data=data, headers=headers)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    assert res_data["reportId"] == "rep_multipart_test"
    assert len(res_data["candidates"]) >= 2

def test_recognize_medication_endpoint():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    data = {
        "rawText": "Prescription: Metformin 500 mg oral tablet twice daily"
    }
    response = client.post("/recognize/medication", data=data, headers=headers)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    assert res_data["detectedName"] == "Metformin"
    assert "500 mg" in res_data["detectedStrength"]
    assert res_data["detectedForm"] == "TABLET"

