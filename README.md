# FlagPoint — Early Outbreak Cluster Detector

FlagPoint is an early outbreak cluster detector built for the **Ontomorph Hackathon 2026**. It connects patient symptom encounters across independent clinics, normalizes informally worded reports using HOLON clinical concepts, and computes cross-clinic epidemiological clusters before traditional surveillance systems detect them.

---

## Service Architecture & Ownership Boundaries

```
flagpoint/
├── frontend/                # Next.js (App Router), TypeScript, TailwindCSS
│   ├── app/                 # /encounter and /dashboard routes
│   ├── components/          # Active alerts, Detail modal, Recharts chart, Form
│   └── lib/api/             # Typed API clients for FastAPI & Node backends
├── backend-fastapi/         # Python/FastAPI + SQLite (port 8000)
│   ├── app/models.py        # Database models (Clinics, Encounters, Twins)
│   ├── app/holon_client.py  # HOLON normalization & Ontomorph Twin API client
│   └── app/seed_data.py     # Demo seed script & pre-authored batch system
├── backend-node/            # Node.js/Express + TypeScript (port 4000)
│   ├── src/clustering.ts    # Pure 24-hour rolling window clustering engine
│   └── src/routes/          # /api/clusters, /api/clusters/:id, /api/clusters/history
└── README.md
```

- **`backend-fastapi` (Port 8000)**: Owns the SQLite database, clinics, encounters, twin mappings, HOLON symptom normalization, and pre-authored demo batch sequence (`POST /internal/seed/advance`).
- **`backend-node` (Port 4000)**: Has no database. Fetches recent encounters from FastAPI's internal endpoint (`GET /internal/encounters`) and computes active clusters in memory on every request.
- **`frontend` (Port 3000)**: Next.js App Router UI designed for high contrast and readability on projector displays. Interacts only with backend APIs according to domain ownership.

---

## Environment Variables & `.env` Setup

Copy `.env.example` to `.env` in each service folder:

1. **`backend-fastapi/.env`**:
   ```env
   DTP_KEY=your_dtp_key_here
   HOLON_API_URL=https://holon-api.ontomorph.com
   HOLON_KEY=your_holon_key_here
   INTERNAL_TOKEN=flagpoint_internal_secret_key
   PORT=8000
   ```

2. **`backend-node/.env`**:
   ```env
   PORT=4000
   FASTAPI_INTERNAL_URL=http://localhost:8000
   INTERNAL_TOKEN=flagpoint_internal_secret_key
   ```

3. **`frontend/.env.local`**:
   ```env
   NEXT_PUBLIC_FASTAPI_URL=http://localhost:8000
   NEXT_PUBLIC_NODE_URL=http://localhost:4000
   ```

---

## How to Run All Three Services Locally

> **Important**: Start both backends (`backend-fastapi` and `backend-node`) before starting `frontend`.

### 1. Start `backend-fastapi` (Port 8000)
```bash
cd backend-fastapi
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Start `backend-node` (Port 4000)
```bash
cd backend-node
npm install
npm run dev
```

### 3. Start `frontend` (Port 3000)
```bash
cd frontend
npm install
npm run dev
```

---

## Live Demo Walkthrough Narrative (§12)

1. **Initial Clean State**: Open `http://localhost:3000/dashboard`. Notice the initial state showing **"No active clusters detected"** with baseline noise data.
2. **Log Manual Encounter**: Navigate to `http://localhost:3000/encounter`. Select **Clinic A** and log a symptom (e.g., `"headache and fatigue"`). Observe the green confirmation message with HOLON concept mapping.
3. **Trigger Demo Batch 1**: On `/dashboard`, click **"Trigger Next Demo Batch"** (or send `POST http://localhost:8000/internal/seed/advance`). Batch #1 inserts 1 fever + watery diarrhea encounter at Clinic A. Case count becomes 1 (no alert triggered yet because threshold is 3+ cases & 2+ clinics).
4. **Trigger Demo Batch 2**: Click **"Trigger Next Demo Batch"** again. Batch #2 inserts 3 fever + diarrhea encounters across Clinic B, Clinic C, and Clinic A.
5. **Active Cluster Signal Triggered**: Within 5 seconds, the dashboard automatically updates to display an **Active Epidemiological Signal** alert card in high-contrast red (`#D7263D`) for **Diarrheal disease with fever** (4 cases across 3 clinics).
6. **Timeline Accumulation Chart**: The **Cluster Accumulation Over Time** chart reflects the case count rising across batches.
7. **Inspect Case Detail**: Click on the active alert card to open the **Cluster Deep Dive Detail** modal. View individual clinic reports and see how differently phrased raw symptom descriptions were normalized into the same clinical concept.
