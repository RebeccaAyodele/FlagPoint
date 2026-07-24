import { EncounterClient } from './EncounterClient.js';
import {
  RawEncounter,
  Cluster,
  ClusterDetailResponse,
  DetailedEncounterItem,
  HistorySeriesItem,
} from '../types.js';

/**
 * Implements FlagPoint's clustering logic (PRD §8).
 * Rule: a symptom concept is an active cluster when ≥3 encounters sharing
 * the same normalized_concept_id appear across ≥2 distinct clinics within
 * a rolling 24-hour window. All data is fetched from FastAPI on each request —
 * no local persistence.
 */
export class ClusterService {
  private static readonly CLUSTER_MIN_CASES = 3;
  private static readonly CLUSTER_MIN_CLINICS = 2;
  private static readonly WINDOW_HOURS = 24;

  private readonly client: EncounterClient;

  constructor(client: EncounterClient) {
    this.client = client;
  }

  async getActiveClusters(): Promise<Cluster[]> {
    const encounters = await this.client.fetchRecentEncounters(this.since24h());
    return this.computeActiveClusters(encounters);
  }

  /**
   * @throws Error prefixed with 'NOT_FOUND:' when concept ID has no encounters —
   * the route handler maps this to a 404 response.
   */
  async getClusterDetail(conceptId: string): Promise<ClusterDetailResponse> {
    const [encounters, clinicMap] = await Promise.all([
      this.client.fetchRecentEncounters(this.since24h()),
      this.client.fetchClinicMap(),
    ]);

    const matching = encounters.filter((e) => e.normalized_concept_id === conceptId);

    if (matching.length === 0) {
      throw new Error(`NOT_FOUND: No encounters found for cluster '${conceptId}'`);
    }

    const conceptName = matching[0].normalized_concept_name ?? 'Unknown Symptom Concept';

    const detailedEncounters: DetailedEncounterItem[] = matching.map((e) => ({
      clinic_name: clinicMap[e.clinic_id]?.name ?? `Clinic ${e.clinic_id}`,
      raw_symptom_text: e.raw_symptom_text || conceptName,
      normalized_concept_name: e.normalized_concept_name ?? conceptName,
      timestamp: e.timestamp,
    }));

    return { cluster_id: conceptId, symptom_concept_name: conceptName, encounters: detailedEncounters };
  }

  // No since= filter here — history endpoint shows all-time data for the chart
  async getClusterHistory(): Promise<HistorySeriesItem[]> {
    const encounters = await this.client.fetchRecentEncounters();
    return this.computeHistory(encounters);
  }

  private computeActiveClusters(encounters: RawEncounter[]): Cluster[] {
    const cutoffMs = Date.now() - ClusterService.WINDOW_HOURS * 60 * 60 * 1000;

    const valid = encounters.filter(
      (e) => e.normalized_concept_id && new Date(e.timestamp).getTime() >= cutoffMs
    );

    const groups = this.groupBy(valid, (e) => e.normalized_concept_id as string);
    const active: Cluster[] = [];

    for (const [conceptId, group] of Object.entries(groups)) {
      const caseCount = group.length;
      const distinctClinics = new Set(group.map((e) => e.clinic_id));

      if (caseCount >= ClusterService.CLUSTER_MIN_CASES && distinctClinics.size >= ClusterService.CLUSTER_MIN_CLINICS) {
        const timestamps = group.map((e) => new Date(e.timestamp).getTime());
        active.push({
          cluster_id: conceptId,
          symptom_concept_name: group[0].normalized_concept_name ?? 'Unknown Symptom Concept',
          case_count: caseCount,
          clinics_involved: Array.from(distinctClinics),
          window_start: new Date(Math.min(...timestamps)).toISOString(),
          window_end: new Date(Math.max(...timestamps)).toISOString(),
        });
      }
    }

    return active.sort((a, b) => new Date(b.window_end).getTime() - new Date(a.window_end).getTime());
  }

  private computeHistory(encounters: RawEncounter[]): HistorySeriesItem[] {
    const valid = encounters
      .filter((e) => e.normalized_concept_id !== null)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const running: Record<string, number> = {};
    const series: HistorySeriesItem[] = [];

    for (const enc of valid) {
      const id = enc.normalized_concept_id as string;
      running[id] = (running[id] ?? 0) + 1;
      series.push({
        timestamp: enc.timestamp,
        symptom_concept_name: enc.normalized_concept_name ?? 'Unknown Concept',
        cumulative_count: running[id],
      });
    }

    return series;
  }

  private groupBy<T>(items: T[], keyFn: (item: T) => string): Record<string, T[]> {
    const result: Record<string, T[]> = {};
    for (const item of items) {
      const key = keyFn(item);
      (result[key] ??= []).push(item);
    }
    return result;
  }

  private since24h(): string {
    return new Date(Date.now() - ClusterService.WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  }
}
