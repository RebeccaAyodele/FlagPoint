import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.holon_client import holon_client
from app.models import Clinic, Encounter, PatientClinicMapping
from app.schemas import ConceptSchema, EncounterCreate, EncounterCreatedResponse

router = APIRouter(prefix="/api", tags=["Encounters"])


def _select_twin_id(db: Session, clinic_id: str) -> str:
    """
    Picks a twin to attribute this encounter to.

    The Encounter Entry form (PRD §6.1) has no patient-identity field, so
    we simulate "some patient at this clinic" by picking at random among
    the twins seeded for that clinic (PatientClinicMapping). Previously
    this always took the first mapping, which meant every encounter
    logged at a given clinic was silently attributed to the *same* twin.
    Falls back to a fresh twin id if the clinic somehow has no mappings.
    """
    mappings = (
        db.query(PatientClinicMapping)
        .filter(PatientClinicMapping.clinic_id == clinic_id)
        .all()
    )
    if mappings:
        return random.choice(mappings).twin_id
    return f"twin_{uuid.uuid4().hex[:8]}"


@router.post(
    "/encounters",
    response_model=EncounterCreatedResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_encounter(payload: EncounterCreate, db: Session = Depends(get_db)):
    # Pydantic already enforces non-empty clinic_id/symptom_text (min_length=1),
    # but we keep an explicit check for whitespace-only strings (PRD §11).
    if not payload.clinic_id.strip() or not payload.symptom_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="clinic_id and symptom_text are required",
        )

    clinic = db.query(Clinic).filter(Clinic.id == payload.clinic_id).first()
    if not clinic:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Clinic '{payload.clinic_id}' not found",
        )

    twin_id = _select_twin_id(db, payload.clinic_id)

    # FR-3 / FR-4: normalize via HOLON, tolerate no match
    normalized = holon_client.normalize_symptom(payload.symptom_text)
    concept_id = normalized["id"] if normalized else None
    concept_name = normalized["name"] if normalized else None

    encounter_id = f"enc_{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).isoformat()

    # FR-5: write as a twin event
    ontomorph_evt_id = holon_client.post_twin_event(
        twin_id=twin_id,
        concept_id=concept_id,
        symptom_text=payload.symptom_text,
        temperature_c=payload.temperature_c,
        heart_rate_bpm=payload.heart_rate_bpm,
        timestamp=now_iso,
    )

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
        ontomorph_event_id=ontomorph_evt_id,
    )
    db.add(encounter)
    db.commit()

    return EncounterCreatedResponse(
        encounter_id=encounter_id,
        normalized_concept=ConceptSchema(id=normalized["id"], name=normalized["name"]) if normalized else None,
        status="logged" if normalized else "logged_unmatched",
    )
