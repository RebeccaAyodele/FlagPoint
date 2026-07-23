import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Clinic, Encounter, PatientClinicMapping
from app.schemas import EncounterCreate, EncounterCreatedResponse, ConceptSchema
from app.holon_client import holon_client

router = APIRouter(prefix="/api", tags=["Encounters"])

@router.post(
    "/encounters",
    response_model=EncounterCreatedResponse,
    status_code=status.HTTP_201_CREATED
)
def create_encounter(payload: EncounterCreate, db: Session = Depends(get_db)):
    # Validate required fields as per PRD §10.1 / §11
    if not payload.clinic_id or not payload.clinic_id.strip() or not payload.symptom_text or not payload.symptom_text.strip():
        return JSONResponse(
            status_code=422,
            content={"error": "clinic_id and symptom_text are required"}
        )

    # Check clinic existence
    clinic = db.query(Clinic).filter(Clinic.id == payload.clinic_id).first()
    if not clinic:
        return JSONResponse(
            status_code=422,
            content={"error": f"Clinic '{payload.clinic_id}' not found"}
        )

    # Look up or assign twin ID for clinic mapping
    mapping = db.query(PatientClinicMapping).filter(PatientClinicMapping.clinic_id == payload.clinic_id).first()
    twin_id = mapping.twin_id if mapping else f"twin_{uuid.uuid4().hex[:8]}"

    # Normalize symptom via HOLON client
    normalized = holon_client.normalize_symptom(payload.symptom_text)

    encounter_id = f"enc_{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).isoformat()

    concept_id = normalized["id"] if normalized else None
    concept_name = normalized["name"] if normalized else None

    # Post event to Ontomorph twin API
    ontomorph_evt_id = holon_client.post_twin_event(
        twin_id=twin_id,
        concept_id=concept_id,
        symptom_text=payload.symptom_text,
        temperature_c=payload.temperature_c,
        heart_rate_bpm=payload.heart_rate_bpm,
        timestamp=now_iso
    )

    # Store encounter in database
    encounter = Encounter(
        id=encounter_id,
        twin_id=twin_id,
        clinic_id=payload.clinic_id,
        raw_symptom_text=payload.symptom_text,
        normalized_concept_id=concept_id,
        normalized_concept_name=concept_name,
        temperature_c=payload.temperature_c,
        heart_rate_bpm=payload.heart_rate_bpm,
        timestamp=now_iso,
        ontomorph_event_id=ontomorph_evt_id
    )
    db.add(encounter)
    db.commit()

    if normalized:
        return {
            "encounter_id": encounter_id,
            "normalized_concept": ConceptSchema(id=normalized["id"], name=normalized["name"]),
            "status": "logged"
        }
    else:
        return {
            "encounter_id": encounter_id,
            "normalized_concept": None,
            "status": "logged_unmatched"
        }
