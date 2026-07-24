# FlagPoint — Backend (Node.js / Express)

## Responsibility

This service is the **clustering engine** for FlagPoint. It owns:

- **`GET /api/clusters`** — Active clusters meeting the threshold rule (PRD §8): ≥3 cases, ≥2 distinct clinics, 24-hour rolling window.
- **`GET /api/clusters/history`** — Cumulative case count per symptom concept over time (powers the dashboard chart).
- **`GET /api/clusters/:id`** — Detail view for one cluster: all underlying encounters with clinic names and raw symptom text.
- **`GET /health`** — Health check (used to confirm the service is running).

It has **no local database**. All encounter data is fetched fresh from the FastAPI backend's internal endpoint on every request, then computed in memory.

## Architecture

```
index.ts (entry point)
 ├── Middleware: requestLogger, cors, json, errorHandler
 ├── GET /health
 └── Router: /api/clusters (routes/clusters.ts)
       └── ClusterService (services/ClusterService.ts)
             └── EncounterClient (services/EncounterClient.ts)
                   └── HTTP → FastAPI /internal/encounters
                   └── HTTP → FastAPI /api/clinics
```

## Setup

### Prerequisites

- Node.js ≥ 18
- [pnpm](https://pnpm.io/) (`npm install -g pnpm`)
- The FastAPI backend running (or configured via `.env`)

### Install & Run

```bash
# 1. Install dependencies
pnpm install

# 2. Set up environment
cp .env.example .env
# Edit .env with correct values if needed

# 3. Run in development mode (port 4000, auto-restarts on file change)
pnpm dev

# 4. Type check only (no output)
pnpm typecheck

# 5. Lint
pnpm lint
pnpm lint:fix

# 6. Format
pnpm format

# 7. Build production bundle
pnpm build

# 8. Run production build
pnpm start
```

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `4000` | Port the service listens on |
| `FASTAPI_INTERNAL_URL` | **Yes** | — | Base URL of the FastAPI backend (e.g. `http://localhost:8000`) |
| `INTERNAL_TOKEN` | **Yes** | — | Shared secret sent as `X-Internal-Token` on internal service calls |

## Error Handling

| Scenario | HTTP Status | Response |
|---|---|---|
| FastAPI backend unreachable | `503` | `{ "error": "Could not load cluster data, retrying..." }` |
| Cluster ID not found | `404` | `{ "error": "Cluster '<id>' not found" }` |
| Unexpected server error | `500` | `{ "error": "<message>" }` |
| Unknown endpoint | `404` | `{ "error": "Endpoint not found" }` |
