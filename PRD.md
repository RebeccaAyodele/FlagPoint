# FlagPoint — Early Outbreak Cluster Detector

**Product Requirements Document**
**Event:** Ontomorph Hackathon, 19–25 July 2026
**Team:** [team name]
**Note on app name:** "FlagPoint" is the working name discussed by the team, confirm before final submission.

---

## Table of Contents

1. Overview & Purpose of This Document
2. Problem Statement
3. Goals & Non-Goals
4. User Personas & Core Flows
5. System Architecture
6. UI Specification (Frontend)
7. Data Model
8. Clustering Logic Specification
9. Functional Requirements
10. API Specification
11. Error Handling & Edge Cases
12. Demo & Seed Data Plan
13. MVP vs. Stretch Scope
14. Explicitly Out of Scope
15. Configuration & Environment
16. Open Technical Questions
17. Judging Criteria Alignment
18. Assumptions & Defaults (flagged, adjustable)

---

## 1. Overview & Purpose of This Document

This document describes everything needed to build FlagPoint end to end during the hackathon: what it does, what each screen looks like, what data it stores, and exactly which service (frontend, Python backend, or Node.js backend) owns which piece of logic and which API calls. It's written so that any team member, or an AI coding assistant given this file, can pick up a section and start building without needing to ask what's missing. Where a decision hasn't actually been made by the team yet, it's marked as an open question rather than quietly assumed.

## 2. Problem Statement

Patients with similar unusual symptoms often show up at different clinics in the same area around the same time. No single clinic or doctor sees this happening, each only sees their own patients. This is a structural blind spot, not a skill gap, nobody's role involves watching across clinics they don't work in. It's part of why outbreaks (cholera, meningitis, measles) are often noticed late in practice: the early cases are scattered and nobody has connected them yet.

## 3. Goals & Non-Goals

**Goals**
- Detect when similar symptom reports are clustering across multiple clinics faster than expected, and surface that as an early signal.
- Normalize informally-worded symptom reports into standard clinical concepts, so different phrasing of the same thing is recognized as one signal.
- Demonstrate this working live, end to end, with realistic simulated data.

**Non-Goals**
- Diagnosing any individual patient. The system flags patterns only, never a diagnosis or treatment recommendation.
- Real clinic integration or real patient data. This is a simulated demo.
- Production-grade security, authentication, or compliance work (see section 14).

## 4. User Personas & Core Flows

**Health worker** (demo: represented by one shared entry form, simulating multiple clinics)
Flow: opens the Encounter Entry screen → selects their clinic → describes the patient's symptoms → optionally enters basic vitals → submits → sees a confirmation.

**Coordinator** (demo: represented by one shared dashboard, simulating a public-health/surveillance role that can see across clinics)
Flow: opens the Cluster Dashboard → sees currently active alerts → clicks into one to see the underlying cases → watches the "building up" view as more encounters come in during the live demo.

## 5. System Architecture

Three services, each with a clear owner:

```
[Frontend: Next.js]
        |
        |  (calls only our own backend, never Ontomorph/HOLON directly)
        v
[Backend — Python / Django]  <---- owns: encounters, clinics, twins, HOLON
        |    normalization, seed script, the only real database
        |
        |  exposes an internal read endpoint
        v
[Backend — Node.js / Express]  <---- owns: clustering logic only
        |    fetches recent encounters from Django's internal
        |    endpoint, computes clusters in memory, no DB of its own
        v
   (serves cluster data back to Frontend)
```

Frontend talks to both backends directly for the endpoints each owns (see section 10). Django and Express talk to each other only through the one internal endpoint described in section 10.3. This keeps ownership clean: Django is the only service that touches Ontomorph's twin API and HOLON directly, and Express never needs its own database.

## 6. UI Specification (Frontend, Next.js)

### 6.1 Screen: Encounter Entry (`/encounter`)

Purpose: lets a health worker log one patient symptom encounter.

| Field | Type | Notes |
|---|---|---|
| Clinic | Dropdown | Populated from `GET /api/clinics` at page load, not hardcoded |
| Symptom description | Free text (textarea) | Intentionally free text, not a fixed list, since real symptom reporting is informal and normalization is meant to handle that |
| Temperature (optional) | Number | Celsius |
| Resting heart rate (optional) | Number | Beats per minute |
| Submit button | Button | Disabled while submitting, to avoid duplicate submissions |

States:
- **Idle** — form empty, submit enabled once clinic + symptom description are filled.
- **Submitting** — submit button shows a loading spinner, disabled.
- **Success** — shows a confirmation message ("Encounter logged") and clears the form for the next entry.
- **Error** — shows the error message returned by the backend (see section 11), form stays filled so the health worker doesn't lose what they typed.

### 6.2 Screen: Cluster Dashboard (`/dashboard`)

Purpose: shows the coordinator view of clusters as they build and cross threshold.

Components:
- **Active alerts panel** — list of currently active clusters, each showing: normalized symptom concept name, case count, number of distinct clinics involved, and the time window. Sorted by most recently updated first. Polls `GET /api/clusters` every 5 seconds.
- **Cluster detail view** — clicking an alert calls `GET /api/clusters/{id}` and shows each underlying encounter: clinic name, approximate time, raw symptom text next to the normalized concept it matched to.
- **Building-up chart** — a simple line or bar chart from `GET /api/clusters/history`, showing case counts per symptom concept accumulating over the demo's timeline, so the audience can visually see a cluster forming, not just appearing instantly.

States:
- **Loading** — skeleton/placeholder while the first fetch completes.
- **No active clusters** — empty state message, e.g. "No clusters detected", so the dashboard doesn't look broken before the demo's seed sequence starts.
- **Error / can't reach backend** — a visible "couldn't load cluster data, retrying..." message, keeps polling in the background rather than showing a blank or crashed screen.

### 6.3 Shared

- No login or authentication (explicit non-goal, see section 14). Simple nav between the two screens.
- Keep visual design plain and readable for a live demo on a projector, high contrast, large enough text and chart elements to read from the back of a room.

## 7. Data Model

Owned entirely by the Python/Django backend (the only service with a real database).

**Clinic**
| Field | Type |
|---|---|
| id | string/UUID |
| name | string |
| area | string (town/region, for display and future grouping) |

**PatientClinicMapping** (our own table, since the twin API has no location field)
| Field | Type |
|---|---|
| twin_id | string (from Ontomorph) |
| clinic_id | string (FK → Clinic) |

**Encounter**
| Field | Type |
|---|---|
| id | string/UUID |
| twin_id | string |
| clinic_id | string (FK → Clinic) |
| raw_symptom_text | string |
| normalized_concept_id | string, nullable (null if HOLON found no match) |
| normalized_concept_name | string, nullable |
| temperature_c | number, nullable |
| heart_rate_bpm | number, nullable |
| timestamp | datetime |
| ontomorph_event_id | string (reference to the actual twin event created via the platform) |

Cluster data is **not** stored, it's computed on demand by the Node.js service from Encounter data (see section 8), which is why there's no Cluster table here.

## 8. Clustering Logic Specification

**Rule:** a symptom concept is marked as an **active cluster** when 3 or more encounters carrying that same `normalized_concept_id` have occurred across 2 or more distinct clinics, within a rolling 24-hour window measured by encounter `timestamp` (not the time it happened to be submitted).

Honest flag: this is a simplified, fixed-count rule chosen because it's transparent and easy to compute and explain in a short demo. Real syndromic surveillance systems typically compare current case counts against a historical baseline for that condition and area, rather than a flat number. If a judge asks, it's better to describe this rule accurately as a demo simplification than to imply it's a validated epidemiological method.

**Computation, owned by Node.js/Express:**
1. Fetch recent encounters from Django's internal endpoint (`GET /internal/encounters`, see 10.3), filtered to the last 24 hours.
2. Group by `normalized_concept_id`, excluding any encounter where it's null (unmatched symptoms don't count toward a cluster).
3. Within each group, count distinct `clinic_id` values.
4. If case count ≥ 3 and distinct clinic count ≥ 2, mark that concept as an active cluster and compute its window (earliest to latest timestamp in the group).
5. Recompute on every request (no persistence needed, given the demo's scale).

## 9. Functional Requirements

| ID | Requirement | Owner |
|---|---|---|
| FR-1 | Health worker can select a clinic from a list of seeded clinics | Frontend |
| FR-2 | Health worker can enter free-text symptom description, optional vitals | Frontend |
| FR-3 | System normalizes submitted symptom text into a HOLON concept via concept search | Backend (Python/Django) |
| FR-4 | If no matching HOLON concept is found, encounter is stored with `normalized_concept_id = null`, excluded from clustering, but still viewable in the cluster detail / raw log | Backend (Python/Django) |
| FR-5 | Encounter is written as a twin event via `POST /twins/{id}/events/` | Backend (Python/Django) |
| FR-6 | Encounter data (clinic, concept, timestamp) is retrievable via an internal endpoint | Backend (Python/Django) |
| FR-7 | Clustering logic fetches recent encounters and computes active clusters per the rule in section 8 | Backend (Node.js/Express) |
| FR-8 | Dashboard displays active clusters, polling every 5 seconds | Frontend |
| FR-9 | Clicking a cluster shows its underlying encounters | Frontend + Backend (Node.js/Express) |
| FR-10 | Seed script creates demo twins (with valid `personalisationProfile` data) and clinics, and prepares a pre-authored batch sequence of encounters | Backend (Python/Django) |
| FR-11 | Team member can trigger the next batch of pre-authored demo encounters on demand during the live presentation | Backend (Python/Django) |

## 10. API Specification

### 10.1 Frontend → Backend (Python/Django)

**`GET /api/clinics`**
Response 200:
```json
{ "clinics": [ { "id": "clinic_a", "name": "Clinic A", "area": "Ile-Ife" } ] }
```

**`POST /api/encounters`**
Request:
```json
{
  "clinic_id": "clinic_a",
  "symptom_text": "fever and watery stool for two days",
  "temperature_c": 38.5,
  "heart_rate_bpm": 95
}
```
Response 201:
```json
{
  "encounter_id": "enc_123",
  "normalized_concept": { "id": "concept_456", "name": "Diarrheal disease with fever" },
  "status": "logged"
}
```
Response 201 (unmatched symptom):
```json
{ "encounter_id": "enc_124", "normalized_concept": null, "status": "logged_unmatched" }
```
Response 422 (validation error):
```json
{ "error": "clinic_id and symptom_text are required" }
```

### 10.2 Frontend → Backend (Node.js/Express)

**`GET /api/clusters`**
Response 200:
```json
{
  "clusters": [
    {
      "cluster_id": "concept_456",
      "symptom_concept_name": "Diarrheal disease with fever",
      "case_count": 4,
      "clinics_involved": ["clinic_a", "clinic_b", "clinic_c"],
      "window_start": "2026-07-24T08:00:00Z",
      "window_end": "2026-07-24T14:00:00Z"
    }
  ]
}
```

**`GET /api/clusters/{id}`**
Response 200:
```json
{
  "cluster_id": "concept_456",
  "symptom_concept_name": "Diarrheal disease with fever",
  "encounters": [
    {
      "clinic_name": "Clinic A",
      "raw_symptom_text": "fever and watery stool for two days",
      "normalized_concept_name": "Diarrheal disease with fever",
      "timestamp": "2026-07-24T08:00:00Z"
    }
  ]
}
```

**`GET /api/clusters/history`**
Response 200:
```json
{
  "series": [
    { "timestamp": "2026-07-24T08:00:00Z", "symptom_concept_name": "Diarrheal disease with fever", "cumulative_count": 1 },
    { "timestamp": "2026-07-24T10:00:00Z", "symptom_concept_name": "Diarrheal disease with fever", "cumulative_count": 2 }
  ]
}
```

### 10.3 Backend (Node.js/Express) → Backend (Python/Django), internal only

**`GET /internal/encounters?since={timestamp}`**
Response 200:
```json
{
  "encounters": [
    {
      "encounter_id": "enc_123",
      "clinic_id": "clinic_a",
      "normalized_concept_id": "concept_456",
      "normalized_concept_name": "Diarrheal disease with fever",
      "timestamp": "2026-07-24T08:00:00Z"
    }
  ]
}
```
This endpoint should not be exposed to the frontend, internal service-to-service only. If time allows, protect it with a shared internal token, not full auth infrastructure.

**`POST /internal/seed/advance`**
Triggers the next pre-authored batch of demo encounters. No request body needed. Response 200:
```json
{ "batch_number": 2, "encounters_added": 3 }
```

### 10.4 Backend (Python/Django) → Ontomorph platform (external)

- `POST /twins/` — create a demo twin per simulated patient (seed script only).
- `POST /twins/{id}/events/` — write each patient encounter as a twin event, after HOLON normalization.
- HOLON concept search (via `@ontomorph/holon-client` or REST to `holon-api.ontomorph.com/concepts`) — normalize raw symptom text into a standard concept.

### 10.5 Explicitly not used
Genomics/VCF endpoints, secondary findings/ACMG workflow, FHIR export, and `/simulations/` are not relevant to this idea and should be ignored.

## 11. Error Handling & Edge Cases

| Case | Handling |
|---|---|
| HOLON returns no matching concept for submitted text | Store encounter with `normalized_concept_id = null`; exclude from clustering; still visible in raw/detail views (FR-4) |
| Health worker submits with no clinic or empty symptom text | Frontend blocks submit client-side; backend also validates and returns 422 if it somehow gets through |
| Double-submit (accidental double click) | Submit button disables immediately on click; full idempotency keys are out of scope for the week, accepted risk for a demo |
| Node.js can't reach Django's internal endpoint | Express returns a clear 5xx with a message; frontend dashboard shows "couldn't load cluster data, retrying" rather than crashing or showing a blank screen |
| Seed script run twice by accident | Should be safe to re-run; each run creates new twins rather than erroring, but team should avoid double-running right before the live demo to prevent a confusing double cluster |

## 12. Demo & Seed Data Plan

**Clinics (4 total):**
- Clinic A — Ile-Ife
- Clinic B — Ile-Ife
- Clinic C — Ile-Ife
- Clinic D — Osogbo (control clinic, not part of the triggered cluster, to show the system isn't just alerting on everything)

**Demo twins:** roughly 20 total, split across the 4 clinics, each created via `POST /twins/` with a valid `personalisationProfile` (dummy but valid age, sex, height, weight, bmi, skin tone, ancestry, hair color, since the platform requires this object, see section 16 for unconfirmed field values).

**Baseline noise:** a handful of unrelated encounters (headache, cough, minor complaints) logged normally across all 4 clinics, so the dashboard visibly isn't just flagging everything, only the real cluster.

**The triggered cluster:** 4 pre-authored encounters describing fever + watery diarrhea (worded slightly differently each time, to show off normalization), spread across Clinic A, B, and C (not D), timestamped within a simulated 24-hour window.

**Live demo mechanic:** these 4 encounters are held back in the seed script and inserted one batch at a time via `POST /internal/seed/advance`, triggered manually by a team member at the right moment in the pitch. This means the dashboard visibly updates in front of the judges exactly when you want it to, rather than depending on a timer that might fire at the wrong moment.

**Suggested demo narrative:** show the empty dashboard → submit or trigger one baseline unrelated encounter to show normal logging works → trigger the first batch of the cluster sequence, showing count 1 → trigger the next batch live, narrating what's happening as the count crosses threshold and the alert appears → click into the alert to show the underlying cases and how differently-worded reports were matched to the same concept.

## 13. MVP vs. Stretch Scope

**MVP (must work end to end):**
- Encounter Entry screen, wired to Django.
- HOLON symptom normalization.
- Encounters stored as twin events plus our own clinic/encounter tables.
- Clustering logic (Node.js/Express) computing active clusters per section 8.
- Cluster Dashboard: active alerts, detail view, building-up chart.
- Seed script with manual batch-advance control for the live demo.

**Stretch (only after MVP fully works):**
- Individual-patient threshold alerts using the platform's own `/twins/{id}/alert-rules/` and `/alert-rules/evaluate`, layered next to the cross-clinic clustering (separate feature, not a replacement).
- Real-time push (SSE/WebSocket) instead of polling.
- A clinic-facing view showing "other clinics nearby are seeing something similar."
- Enriching a single patient's detail view with `/provider/twins/{id}/clinical-summary` or `/v1/cdss/calculate-news2`.

## 14. Explicitly Out of Scope

- Login/authentication of any kind.
- Any real diagnosis, treatment recommendation, or clinical advice, this system only flags patterns.
- Real clinic integration or real patient data, simulated demo data only.
- Production security hardening, and formal patient consent/grant flows (the platform's real grant system would matter a lot for a production version of this, since real deployment would need patients to actually consent to their data being used this way, but for a simulated demo where we control all the data ourselves, this is out of scope for the week).

## 15. Configuration & Environment

Per the platform's quickstart docs, expect to need:
- `DTP_KEY` — main API key, shown once at registration.
- `HOLON_API_URL` — `https://holon-api.ontomorph.com`
- `HOLON_KEY` — separate HOLON key, created on the platform's keys page.

Both backends will need these as environment variables (only Django calls the platform directly per this design, but keep them documented for whichever service ends up needing them). Do not commit these to version control, use `.env` files excluded via `.gitignore`.

## 16. Open Technical Questions

To confirm once you have real API access, not guessed at here:
- Exact accepted values for `personalisationProfile.sex` (only `"male"` shown as an example in the docs) and `personalisationProfile.skinTone` (only `"I"` shown, possibly a Fitzpatrick I–VI scale, not confirmed).
- Whether `POST /twins/{id}/events/` accepts custom/arbitrary metadata fields, or only fixed fields, affects how cleanly symptom/vitals data attaches to an event versus staying in our own tables.
- Exact request/response shape of `/twins/{id}/alert-rules/` and `/alert-rules/evaluate` (only known to exist, shape not shown in docs available), needed before starting the stretch integration.
- Whether HOLON's concept search returns any kind of confidence/relevance score. Not shown in the docs available. If it does, consider using a minimum confidence threshold instead of always taking the top result; if not, taking the top result is the simplest default.
- Any rate limits on HOLON concept search, relevant since the seed script will normalize many encounters in a short span.

## 17. Judging Criteria Alignment

- **Innovation:** cross-clinic symptom clustering isn't one of the hackathon's suggested ideas and is a different shape from single-patient tools.
- **Clinical value:** outbreak detection is a real, recurring, high-stakes problem in Nigeria specifically, not a rare or invented scenario.
- **Execution:** MVP is scoped to be fully workable end to end by the deadline, and the manual batch-advance mechanic is specifically designed to make the live demo reliable rather than timer-dependent.
- **Use of platform:** twin events and HOLON concept normalization are central to the app's actual logic; the stretch alert-rules integration adds further platform depth if time allows.

## 18. Assumptions & Defaults (flagged, adjustable)

These were chosen to keep the team moving, not dictated as final, change any of them if the team disagrees:
- Cluster threshold: 3+ cases, 2+ clinics, 24-hour window (section 8).
- SQLite for Django's database (zero setup for a one-week build; swap to Postgres if the team prefers).
- Node.js/Express holds no persistent database of its own, computes clusters fresh from Django's internal endpoint each time.
- Dashboard polls every 5 seconds rather than using a push mechanism (push is stretch scope).
- Demo uses a manual "advance batch" trigger rather than a timer.
- HOLON concept matching takes the top search result by default, pending confirmation of whether a confidence score is available.
