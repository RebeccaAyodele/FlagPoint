# FlagPoint — Frontend (Next.js App Router)

## Responsibility
This service owns:
- Health Worker Encounter Entry Screen (`/encounter`).
- Coordinator Cluster Dashboard Screen (`/dashboard`).
- Active alerts panel, interactive detail modal, and Recharts building-up timeline chart.
- Calling FastAPI backend (`:8000`) for clinics and encounters.
- Calling Node.js backend (`:4000`) for cluster alerts, history, and details.

## Local Setup & Run Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```

3. Run development server (port 3000):
   ```bash
   npm run dev
   ```

4. Open browser:
   - `http://localhost:3000/dashboard`
   - `http://localhost:3000/encounter`
