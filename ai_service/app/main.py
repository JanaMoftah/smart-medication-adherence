"""
Smart Medication Adherence Platform — AI & Document Extraction Microservice
FastAPI Application Entrypoint
"""

import os
from typing import Optional
from fastapi import FastAPI, Header, HTTPException, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.parsers.lab_parser import parse_lab_text, ExtractionResult

app = FastAPI(
    title="Smart Medication AI Service",
    description="Stateless OCR and clinical document extraction engine",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

INTERNAL_SECRET = os.getenv("INTERNAL_SERVICE_SECRET", "development-internal-shared-secret-32-chars-min")

def verify_internal_secret(x_internal_secret: Optional[str] = Header(None)):
    # In production, enforce non-empty secret match
    if x_internal_secret != INTERNAL_SECRET:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Internal-Secret header"
        )

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "HEALTHY",
        "service": "smart-medication-ai",
        "version": "1.0.0",
        "ocrEngines": ["pdf_text_layer", "catalog_parser"]
    }

class LabExtractionRequest(BaseModel):
    reportId: str
    rawText: Optional[str] = None
    fileUrl: Optional[str] = None

@app.post("/extract/lab-report", response_model=ExtractionResult, tags=["Extraction"])
async def extract_lab_report(
    payload: LabExtractionRequest,
    x_internal_secret: Optional[str] = Header(None)
):
    verify_internal_secret(x_internal_secret)

    if not payload.rawText:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="payload.rawText must be provided"
        )

    result = parse_lab_text(payload.rawText, report_id=payload.reportId)
    return result

@app.post("/extract/lab-report/upload", response_model=ExtractionResult, tags=["Extraction"])
async def extract_lab_report_upload(
    file: UploadFile = File(...),
    reportId: Optional[str] = Form(None),
    x_internal_secret: Optional[str] = Header(None)
):
    verify_internal_secret(x_internal_secret)

    content = await file.read()
    doc_text = content.decode("utf-8", errors="ignore")
    rep_id = reportId or file.filename or "rep_upload"

    result = parse_lab_text(doc_text, report_id=rep_id)
    return result

class MedicationRecognitionResult(BaseModel):
    success: bool
    detectedName: Optional[str] = None
    detectedStrength: Optional[str] = None
    detectedForm: Optional[str] = None
    confidence: float
    disclaimer: str

@app.post("/recognize/medication", response_model=MedicationRecognitionResult, tags=["Medication"])
async def recognize_medication(
    image: Optional[UploadFile] = File(None),
    rawText: Optional[str] = Form(None),
    x_internal_secret: Optional[str] = Header(None)
):
    verify_internal_secret(x_internal_secret)

    text_to_parse = rawText or ""
    if image:
        content = await image.read()
        text_to_parse += " " + content.decode("utf-8", errors="ignore")

    # Basic regex parsing
    import re
    detected_name = None
    detected_strength = None
    detected_form = "TABLET"

    # Match common medications
    med_match = re.search(r"\b(Metformin|Lisinopril|Atorvastatin|Amlodipine|Omeprazole|Levothyroxine|Amoxicillin)\b", text_to_parse, re.IGNORECASE)
    if med_match:
        detected_name = med_match.group(1).capitalize()

    str_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(mg|mcg|ml)\b", text_to_parse, re.IGNORECASE)
    if str_match:
        detected_strength = f"{str_match.group(1)} {str_match.group(2).lower()}"

    form_match = re.search(r"\b(tablet|tablets|capsule|capsules|liquid|injection|inhaler)\b", text_to_parse, re.IGNORECASE)
    if form_match:
        detected_form = form_match.group(1).upper().rstrip("S")

    return MedicationRecognitionResult(
        success=bool(detected_name or detected_strength),
        detectedName=detected_name or "Unknown Medication",
        detectedStrength=detected_strength or "Unspecified",
        detectedForm=detected_form,
        confidence=0.88 if detected_name else 0.50,
        disclaimer="Candidate recognition only. User must confirm prescription details."
    )
