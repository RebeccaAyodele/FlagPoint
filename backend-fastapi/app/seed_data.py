import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.models import Clinic, PatientClinicMapping, Encounter, SeedState

CLINICS_SEED = [
    {"id": "clinic_a", "name": "Clinic A", "area": "Ile-Ife"},
    {"id": "clinic_b", "name": "Clinic B", "area": "Ile-Ife"},
    {"id": "clinic_c", "name": "Clinic C", "area": "Ile-Ife"},
    {"id": "clinic_d", "name": "Clinic D", "area": "Osogbo"},
]

BASELINE_ENCOUNTERS = [
    {
        "clinic_id": "clinic_a",
        "symptom_text": "severe headache and mild fatigue",
        "concept_id": "concept_101",
        "concept_name": "Acute headache syndrome",
        "temp": 37.1,
        "hr": 78,
        "hours_ago": 18
    },
    {
        "clinic_id": "clinic_b",
        "symptom_text": "persistent dry cough for three days",
        "concept_id": "concept_202",
        "concept_name": "Upper respiratory tract infection",
        "temp": 37.4,
        "hr": 82,
        "hours_ago": 16
    },
    {
        "clinic_id": "clinic_c",
        "symptom_text": "throbbing frontal headache",
        "concept_id": "concept_101",
        "concept_name": "Acute headache syndrome",
        "temp": 36.9,
        "hr": 74,
        "hours_ago": 12
    },
    {
        "clinic_id": "clinic_d",
        "symptom_text": "sore throat and runny nose",
        "concept_id": "concept_202",
        "concept_name": "Upper respiratory tract infection",
        "temp": 37.2,
        "hr": 80,
        "hours_ago": 10
    },
    {
        "clinic_id": "clinic_d",
        "symptom_text": "unmatched unusual leg numbness",
        "concept_id": None,
        "concept_name": None,
        "temp": 36.8,
        "hr": 72,
        "hours_ago": 8
    }
]

# Triggered cluster pre-authored batches (§12)
TRIGGERED_BATCHES = {
    1: [
        {
            "id": "enc_cluster_1",
            "clinic_id": "clinic_a",
            "raw_symptom_text": "fever and watery stool for two days",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.5,
            "hr": 95,
            "hours_ago": 6
        }
    ],
    2: [
        {
            "id": "enc_cluster_2",
            "clinic_id": "clinic_b",
            "raw_symptom_text": "high fever with acute watery diarrhea",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.8,
            "hr": 98,
            "hours_ago": 4
        },
        {
            "id": "enc_cluster_3",
            "clinic_id": "clinic_c",
            "raw_symptom_text": "fever, loose stools and abdominal cramps",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.4,
            "hr": 92,
            "hours_ago": 3
        },
        {
            "id": "enc_cluster_4",
            "clinic_id": "clinic_a",
            "raw_symptom_text": "fever with watery diarrhea since yesterday",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.6,
            "hr": 96,
            "hours_ago": 1
        }
    ]
}


def seed_initial_data(db: Session):
    """Seed initial clinics, twins, and baseline noise encounters if not already seeded."""
    # Check if clinics exist
    if db.query(Clinic).count() == 0:
        for c in CLINICS_SEED:
            db.add(Clinic(id=c["id"], name=c["name"], area=c["area"]))
        db.commit()

    # Seed demo twins (20 twins across clinics)
    if db.query(PatientClinicMapping).count() == 0:
        for i in range(1, 21):
            twin_id = f"twin_{i:03d}"
            clinic_id = f"clinic_{['a', 'b', 'c', 'd'][(i - 1) % 4]}"
            db.add(PatientClinicMapping(twin_id=twin_id, clinic_id=clinic_id))
        db.commit()

    # Seed baseline noise encounters if table is empty
    if db.query(Encounter).count() == 0:
        now = datetime.now(timezone.utc)
        for i, item in enumerate(BASELINE_ENCOUNTERS, start=1):
            enc_time = (now - timedelta(hours=item["hours_ago"])).isoformat()
            enc = Encounter(
                id=f"enc_base_{i}",
                twin_id=f"twin_{i:03d}",
                clinic_id=item["clinic_id"],
                raw_symptom_text=item["symptom_text"],
                normalized_concept_id=item["concept_id"],
                normalized_concept_name=item["concept_name"],
                temperature_c=item["temp"],
                heart_rate_bpm=item["hr"],
                timestamp=enc_time,
                ontomorph_event_id=f"evt_base_{i}"
            )
            db.add(enc)
        db.commit()

    # Ensure SeedState table has entry
    state = db.query(SeedState).first()
    if not state:
        state = SeedState(id=1, current_batch=0)
        db.add(state)
        db.commit()


def advance_seed_batch(db: Session) -> dict:
    """Advances to the next pre-authored batch of demo encounters."""
    state = db.query(SeedState).first()
    if not state:
        state = SeedState(id=1, current_batch=0)
        db.add(state)
        db.commit()

    next_batch = state.current_batch + 1
    if next_batch not in TRIGGERED_BATCHES:
        return {
            "batch_number": state.current_batch,
            "encounters_added": 0,
            "message": f"All pre-authored demo batches ({len(TRIGGERED_BATCHES)}) have already been advanced."
        }

    now = datetime.now(timezone.utc)
    batch_encounters = TRIGGERED_BATCHES[next_batch]
    added_count = 0

    for item in batch_encounters:
        # Check if already added to avoid double insertion
        existing = db.query(Encounter).filter(Encounter.id == item["id"]).first()
        if not existing:
            enc_time = (now - timedelta(hours=item["hours_ago"])).isoformat()
            enc = Encounter(
                id=item["id"],
                twin_id=f"twin_cluster_{added_count+1}",
                clinic_id=item["clinic_id"],
                raw_symptom_text=item["raw_symptom_text"],
                normalized_concept_id=item["concept_id"],
                normalized_concept_name=item["concept_name"],
                temperature_c=item["temp"],
                heart_rate_bpm=item["hr"],
                timestamp=enc_time,
                ontomorph_event_id=f"evt_cluster_{item['id']}"
            )
            db.add(enc)
            added_count += 1

    state.current_batch = next_batch
    db.commit()

    return {
        "batch_number": next_batch,
        "encounters_added": added_count
    }
