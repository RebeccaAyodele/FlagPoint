import { FASTAPI_INTERNAL_URL } from './config.js';
import { RawEncounter, Clinic } from './types.js';

export async function fetchInternalEncounters(since?: string): Promise<RawEncounter[]> {
  try {
    const url = new URL(`${FASTAPI_INTERNAL_URL}/internal/encounters`);
    if (since) {
      url.searchParams.append('since', since);
    }
    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`FastAPI returned status ${response.status}`);
    }
    const data = await response.json();
    return data.encounters || [];
  } catch (error: any) {
    console.error('[FastAPI Client] Error fetching internal encounters:', error.message);
    throw new Error(`Could not reach FastAPI internal endpoint: ${error.message}`);
  }
}

export async function fetchClinics(): Promise<Record<string, Clinic>> {
  try {
    const response = await fetch(`${FASTAPI_INTERNAL_URL}/api/clinics`);
    if (!response.ok) {
      return {};
    }
    const data = await response.json();
    const map: Record<string, Clinic> = {};
    for (const c of (data.clinics || [])) {
      map[c.id] = c;
    }
    return map;
  } catch {
    return {};
  }
}
