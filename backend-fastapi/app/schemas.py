from pydantic import BaseModel, Field
from typing import List, Optional

class ClinicSchema(BaseModel):
    id: str
    name: str
    area: str

    class Config:
        from_attributes = True

class ClinicListResponse(BaseModel):
    clinics: List[ClinicSchema]


class EncounterCreate(BaseModel):
    clinic_id: str
    symptom_text: str
    temperature_c: Optional[float] = None
    heart_rate_bpm: Optional[float] = None


class ConceptSchema(BaseModel):
    id: str
    name: str


class EncounterCreatedResponse(BaseModel):
    encounter_id: str
    normalized_concept: Optional[ConceptSchema] = None
    status: str


class InternalEncounterSchema(BaseModel):
    encounter_id: str
    clinic_id: str
    raw_symptom_text: Optional[str] = None
    normalized_concept_id: Optional[str] = None
    normalized_concept_name: Optional[str] = None
    timestamp: str

    class Config:
        from_attributes = True


class InternalEncounterListResponse(BaseModel):
    encounters: List[InternalEncounterSchema]


class BatchAdvanceResponse(BaseModel):
    batch_number: int
    encounters_added: int
    message: Optional[str] = None
