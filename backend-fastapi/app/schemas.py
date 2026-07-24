from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional


class ClinicSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    area: str


class ClinicListResponse(BaseModel):
    clinics: List[ClinicSchema]


class EncounterCreate(BaseModel):
    clinic_id: str = Field(..., min_length=1)
    symptom_text: str = Field(..., min_length=1)
    temperature_c: Optional[float] = Field(default=None, ge=25.0, le=45.0)
    heart_rate_bpm: Optional[float] = Field(default=None, ge=20.0, le=250.0)


class ConceptSchema(BaseModel):
    id: str
    name: str


class EncounterCreatedResponse(BaseModel):
    encounter_id: str
    normalized_concept: Optional[ConceptSchema] = None
    status: str


class InternalEncounterSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    encounter_id: str
    clinic_id: str
    raw_symptom_text: Optional[str] = None
    normalized_concept_id: Optional[str] = None
    normalized_concept_name: Optional[str] = None
    timestamp: str


class InternalEncounterListResponse(BaseModel):
    encounters: List[InternalEncounterSchema]


class BatchAdvanceResponse(BaseModel):
    batch_number: int
    encounters_added: int
    message: Optional[str] = None
