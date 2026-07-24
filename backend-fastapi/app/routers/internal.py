from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Encounter
from app.schemas import BatchAdvanceResponse, InternalEncounterListResponse, InternalEncounterSchema
from app.seed_data import advance_seed_batch
from app.security import verify_internal_token

router = APIRouter(
    prefix="/internal",
    tags=["Internal"],
    dependencies=[Depends(verify_internal_token)],
)


@router.get("/encounters", response_model=InternalEncounterListResponse)
def get_internal_encounters(
    since: Optional[str] = Query(None, description="ISO timestamp filter, e.g. 2026-07-24T08:00:00Z"),
    db: Session = Depends(get_db),
):
    query = db.query(Encounter)
    if since:
        query = query.filter(Encounter.timestamp >= since)

    encounters = query.order_by(Encounter.timestamp.asc()).all()

    items = [
        InternalEncounterSchema(
            encounter_id=e.id,
            clinic_id=e.clinic_id,
            raw_symptom_text=e.raw_symptom_text,
            normalized_concept_id=e.normalized_concept_id,
            normalized_concept_name=e.normalized_concept_name,
            timestamp=e.timestamp,
        )
        for e in encounters
    ]
    return {"encounters": items}


@router.post("/seed/advance", response_model=BatchAdvanceResponse)
def advance_seed(db: Session = Depends(get_db)):
    result = advance_seed_batch(db)
    return result
