# FlagPoint — Backend (Python / FastAPI)

## Responsibility
This service owns:
- Database storage (Clinics, Encounters, Patient Clinic Mappings, Seed State) in SQLite.
- HOLON symptom concept normalization & Ontomorph Twin API event creation.
- Public endpoints for Frontend (`GET /api/clinics`, `POST /api/encounters`).
- Internal read endpoint for Node.js clustering service (`GET /internal/encounters`).
- Demo seed data initialization & manual batch-advance endpoint (`POST /internal/seed/advance`).

## Local Setup & Run Instructions

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Copy environment file:
   ```bash
   cp .env.example .env
   ```

3. Run server standalone on port 8000:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

4. Interactive API Documentation:
   - `http://localhost:8000/docs`
