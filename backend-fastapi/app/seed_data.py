import random
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.holon_client import holon_client
from app.models import Clinic, Encounter, PatientClinicMapping, SeedState

CLINICS_SEED = [
    {"id": "clinic_a", "name": "Clinic A", "area": "Ile-Ife"},
    {"id": "clinic_b", "name": "Clinic B", "area": "Ile-Ife"},
    {"id": "clinic_c", "name": "Clinic C", "area": "Ile-Ife"},
    {"id": "clinic_d", "name": "Clinic D", "area": "Osogbo"},  # control clinic, PRD §12
]

BASELINE_ENCOUNTERS = [
    {
        "clinic_id": "clinic_a",
        "symptom_text": "severe headache and mild fatigue",
        "concept_id": "concept_101",
        "concept_name": "Acute headache syndrome",
        "temp": 37.1,
        "hr": 78,
        "hours_ago": 18,
    },
    {
        "clinic_id": "clinic_b",
        "symptom_text": "persistent dry cough for three days",
        "concept_id": "concept_202",
        "concept_name": "Upper respiratory tract infection",
        "temp": 37.4,
        "hr": 82,
        "hours_ago": 16,
    },
    {
        "clinic_id": "clinic_c",
        "symptom_text": "throbbing frontal headache",
        "concept_id": "concept_101",
        "concept_name": "Acute headache syndrome",
        "temp": 36.9,
        "hr": 74,
        "hours_ago": 12,
    },
    {
        "clinic_id": "clinic_d",
        "symptom_text": "sore throat and runny nose",
        "concept_id": "concept_202",
        "concept_name": "Upper respiratory tract infection",
        "temp": 37.2,
        "hr": 80,
        "hours_ago": 10,
    },
    {
        "clinic_id": "clinic_d",
        "symptom_text": "unmatched unusual leg numbness",
        "concept_id": None,
        "concept_name": None,
        "temp": 36.8,
        "hr": 72,
        "hours_ago": 8,
    },
]

# Triggered cluster pre-authored batches (PRD §12)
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
            "hours_ago": 6,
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
            "hours_ago": 4,
        },
        {
            "id": "enc_cluster_3",
            "clinic_id": "clinic_c",
            "raw_symptom_text": "fever, loose stools and abdominal cramps",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.4,
            "hr": 92,
            "hours_ago": 3,
        },
        {
            "id": "enc_cluster_4",
            "clinic_id": "clinic_a",
            "raw_symptom_text": "fever with watery diarrhea since yesterday",
            "concept_id": "concept_456",
            "concept_name": "Diarrheal disease with fever",
            "temp": 38.6,
            "hr": 96,
            "hours_ago": 1,
        },
    ],
}

# PRD §16: exact accepted values for `sex` / `skinTone` are unconfirmed
# against real platform docs. These are placeholders for demo purposes --
# swap in confirmed enum values once platform access is available.
_SEXES = ["male", "female"]
_SKIN_TONES = ["I", "II", "III", "IV", "V", "VI"]
_ANCESTRIES = ["Yoruba", "Igbo", "Hausa", "Fulani"]
_HAIR_COLORS = ["black", "dark brown"]


def _dummy_personalisation_profile(seed_index: int) -> dict:
    """Deterministic-but-varied dummy personalisationProfile for a demo twin."""
    rng = random.Random(seed_index)  # deterministic per-twin, reproducible seed runs
    return {
        "age": rng.randint(18, 65),
        "sex": rng.choice(_SEXES),
        "heightCm": rng.randint(150, 190),
        "weightKg": rng.randint(45, 95),
        "bmi": round(rng.uniform(18.5, 30.0), 1),
        "skinTone": rng.choice(_SKIN_TONES),
        "ancestry": rng.choice(_ANCESTRIES),
        "hairColor": rng.choice(_HAIR_COLORS),
    }


def seed_initial_data(db: Session):
    """Seed initial clinics, twins, and baseline noise encounters if not already seeded."""
    if db.query(Clinic).count() == 0:
        for c in CLINICS_SEED:
            db.add(Clinic(id=c["id"], name=c["name"], area=c["area"]))
        db.commit()

    # Seed demo twins (20 twins across clinics), each registered with
    # Ontomorph via POST /twins/ (FR-10). holon_client.create_twin()
    # falls back to a local id if the platform call fails, so this stays
    # safe to run without live credentials.
    if db.query(PatientClinicMapping).count() == 0:
        for i in range(1, 21):
            clinic_id = f"clinic_{['a', 'b', 'c', 'd'][(i - 1) % 4]}"
            twin_id = holon_client.create_twin(_dummy_personalisation_profile(i))
            db.add(PatientClinicMapping(twin_id=twin_id, clinic_id=clinic_id))
        db.commit()

    if db.query(Encounter).count() == 0:
        now = datetime.now(timezone.utc)
        mappings = db.query(PatientClinicMapping).all()
        for i, item in enumerate(BASELINE_ENCOUNTERS, start=1):
            clinic_twins = [m.twin_id for m in mappings if m.clinic_id == item["clinic_id"]]
            twin_id = random.choice(clinic_twins) if clinic_twins else f"twin_base_{i}"
            enc_time = (now - timedelta(hours=item["hours_ago"])).isoformat()
            db.add(
                Encounter(
                    id=f"enc_base_{i}",
                    twin_id=twin_id,
                    clinic_id=item["clinic_id"],
                    raw_symptom_text=item["symptom_text"],
                    normalized_concept_id=item["concept_id"],
                    normalized_concept_name=item["concept_name"],
                    temperature_c=item["temp"],
                    heart_rate_bpm=item["hr"],
                    timestamp=enc_time,
                    ontomorph_event_id=f"evt_base_{i}",
                )
            )
        db.commit()

    state = db.query(SeedState).first()
    if not state:
        state = SeedState(id=1, current_batch=0)
        db.add(state)
        db.commit()


def advance_seed_batch(db: Session) -> dict:
    """Advances to the next pre-authored batch of demo encounters (FR-11)."""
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
            "message": f"All pre-authored demo batches ({len(TRIGGERED_BATCHES)}) have already been advanced.",
        }

    now = datetime.now(timezone.utc)
    batch_encounters = TRIGGERED_BATCHES[next_batch]
    mappings = db.query(PatientClinicMapping).all()
    added_count = 0

    for item in batch_encounters:
        # Re-runnable without double-inserting (PRD §11: seed script safe to re-run)
        existing = db.query(Encounter).filter(Encounter.id == item["id"]).first()
        if existing:
            continue

        clinic_twins = [m.twin_id for m in mappings if m.clinic_id == item["clinic_id"]]
        twin_id = random.choice(clinic_twins) if clinic_twins else f"twin_cluster_{item['id']}"

        enc_time = (now - timedelta(hours=item["hours_ago"])).isoformat()
        db.add(
            Encounter(
                id=item["id"],
                twin_id=twin_id,
                clinic_id=item["clinic_id"],
                raw_symptom_text=item["raw_symptom_text"],
                normalized_concept_id=item["concept_id"],
                normalized_concept_name=item["concept_name"],
                temperature_c=item["temp"],
                heart_rate_bpm=item["hr"],
                timestamp=enc_time,
                ontomorph_event_id=f"evt_cluster_{item['id']}",
            )
        )
        added_count += 1

    state.current_batch = next_batch
    db.commit()

    return {"batch_number": next_batch, "encounters_added": added_count}
