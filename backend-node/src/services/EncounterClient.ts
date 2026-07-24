import { RawEncounter, Clinic } from '../types.js';

/**
 * Handles all HTTP communication with the FastAPI backend.
 * Attaches X-Internal-Token on every request for lightweight service-to-service auth.
 */
export class EncounterClient {
  private readonly baseUrl: string;
  private readonly internalToken: string;

  constructor(baseUrl: string, internalToken: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.internalToken = internalToken;
  }

  async fetchRecentEncounters(since?: string): Promise<RawEncounter[]> {
    const url = new URL(`${this.baseUrl}/internal/encounters`);
    if (since) url.searchParams.set('since', since);

    let response: Response;
    try {
      response = await fetch(url.toString(), { headers: this.buildInternalHeaders() });
    } catch (networkErr: unknown) {
      const message = networkErr instanceof Error ? networkErr.message : String(networkErr);
      throw new Error(
        `Could not reach the FastAPI backend at ${this.baseUrl}. Is it running? (${message})`
      );
    }

    if (!response.ok) {
      throw new Error(
        `FastAPI /internal/encounters returned HTTP ${response.status} ${response.statusText}`
      );
    }

    const data = (await response.json()) as { encounters: RawEncounter[] };
    return Array.isArray(data.encounters) ? data.encounters : [];
  }

  // Returns empty map on failure — clinic names are non-critical for the detail view
  async fetchClinicMap(): Promise<Record<string, Clinic>> {
    try {
      const response = await fetch(`${this.baseUrl}/api/clinics`, {
        headers: this.buildInternalHeaders(),
      });

      if (!response.ok) {
        console.warn(`[EncounterClient] /api/clinics returned HTTP ${response.status}, skipping`);
        return {};
      }

      const data = (await response.json()) as { clinics: Clinic[] };
      const map: Record<string, Clinic> = {};
      for (const clinic of data.clinics ?? []) {
        map[clinic.id] = clinic;
      }
      return map;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[EncounterClient] Could not fetch clinics: ${message}`);
      return {};
    }
  }

  private buildInternalHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'X-Internal-Token': this.internalToken,
    };
  }
}
