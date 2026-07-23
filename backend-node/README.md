# FlagPoint — Backend (Node.js / Express)

## Responsibility
This service owns:
- In-memory 24-hour rolling window clustering algorithm (PRD §8).
- Fetching recent encounters from FastAPI's internal endpoint (`GET /internal/encounters`).
- Public endpoints for Frontend (`GET /api/clusters`, `GET /api/clusters/:id`, `GET /api/clusters/history`).
- Serves cluster data with zero local database requirements.

## Setup & Run Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment file:
   ```bash
   cp .env.example .env
   ```

3. Run in development mode (port 4000):
   ```bash
   npm run dev
   ```

4. Build and run production:
   ```bash
   npm run build
   npm start
   ```
