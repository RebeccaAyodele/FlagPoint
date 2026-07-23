import { ClinicListResponse, EncounterCreatePayload, EncounterResponse } from '../types';

const FASTAPI_URL = process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000';

export async function getClinics(): Promise<ClinicListResponse> {
  const res = await fetch(`${FASTAPI_URL}/api/clinics`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch clinics: ${res.statusText}`);
  }
  return res.json();
}

export async function postEncounter(payload: EncounterCreatePayload): Promise<EncounterResponse> {
  const res = await fetch(`${FASTAPI_URL}/api/encounters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to record encounter');
  }
  return data;
}

export async function advanceSeedBatch(): Promise<{ batch_number: number; encounters_added: number; message?: string }> {
  const res = await fetch(`${FASTAPI_URL}/internal/seed/advance`, {
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error('Failed to advance demo batch');
  }
  return res.json();
}
