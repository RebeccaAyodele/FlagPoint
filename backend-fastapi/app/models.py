from sqlalchemy import Column, String, Float, ForeignKey, Integer
from sqlalchemy.orm import relationship
from app.database import Base

class Clinic(Base):
    __tablename__ = "clinics"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    area = Column(String, nullable=False)

    encounters = relationship("Encounter", back_populates="clinic")
    patient_mappings = relationship("PatientClinicMapping", back_populates="clinic")


class PatientClinicMapping(Base):
    __tablename__ = "patient_clinic_mappings"

    twin_id = Column(String, primary_key=True, index=True)
    clinic_id = Column(String, ForeignKey("clinics.id"), nullable=False)

    clinic = relationship("Clinic", back_populates="patient_mappings")


class Encounter(Base):
    __tablename__ = "encounters"

    id = Column(String, primary_key=True, index=True)
    twin_id = Column(String, nullable=False)
    clinic_id = Column(String, ForeignKey("clinics.id"), nullable=False)
    raw_symptom_text = Column(String, nullable=False)
    normalized_concept_id = Column(String, nullable=True)
    normalized_concept_name = Column(String, nullable=True)
    temperature_c = Column(Float, nullable=True)
    heart_rate_bpm = Column(Float, nullable=True)
    timestamp = Column(String, nullable=False) # ISO formatted timestamp string
    ontomorph_event_id = Column(String, nullable=True)

    clinic = relationship("Clinic", back_populates="encounters")


class SeedState(Base):
    __tablename__ = "seed_state"

    id = Column(Integer, primary_key=True, default=1)
    current_batch = Column(Integer, default=0)
