from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Clinic
from app.schemas import ClinicListResponse, ClinicSchema

router = APIRouter(prefix="/api", tags=["Clinics"])


@router.get("/clinics", response_model=ClinicListResponse)
def get_clinics(db: Session = Depends(get_db)):
    clinics = db.query(Clinic).order_by(Clinic.name.asc()).all()
    return {"clinics": [ClinicSchema.model_validate(c) for c in clinics]}
