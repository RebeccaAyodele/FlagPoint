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
    clinic_id = Column(String, ForeignKey("clinics.id"), nullable=False, index=True)

    clinic = relationship("Clinic", back_populates="patient_mappings")


class Encounter(Base):
    __tablename__ = "encounters"

    id = Column(String, primary_key=True, index=True)
    twin_id = Column(String, nullable=False, index=True)
    clinic_id = Column(String, ForeignKey("clinics.id"), nullable=False, index=True)
    raw_symptom_text = Column(String, nullable=False)
    normalized_concept_id = Column(String, nullable=True, index=True)
    normalized_concept_name = Column(String, nullable=True)
    temperature_c = Column(Float, nullable=True)
    heart_rate_bpm = Column(Float, nullable=True)
    # ISO-8601 string, per PRD §7. Kept as a string (not DateTime) so it can
    # be lexicographically compared for the `since` filter in §10.3 --
    # this only works because we always write UTC ISO-8601 with the same
    # precision; see seed_data.py / encounters.py.
    timestamp = Column(String, nullable=False, index=True)
    ontomorph_event_id = Column(String, nullable=True)

    clinic = relationship("Clinic", back_populates="encounters")


class SeedState(Base):
    __tablename__ = "seed_state"

    id = Column(Integer, primary_key=True, default=1)
    current_batch = Column(Integer, default=0)
