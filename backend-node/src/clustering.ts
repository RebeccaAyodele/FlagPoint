import { RawEncounter, Cluster, HistorySeriesItem } from './types.js';

/**
 * Pure function computing active clusters based on PRD §8 rules:
 * - 3+ cases
 * - 2+ distinct clinics
 * - Rolling 24-hour window by encounter timestamp
 * - Excludes encounters where normalized_concept_id is null
 */
export function computeClusters(encounters: RawEncounter[], referenceTimeMs?: number): Cluster[] {
  if (!encounters || encounters.length === 0) {
    return [];
  }

  // Determine cutoff time for rolling 24-hour window
  // Use referenceTimeMs if provided, else use latest encounter timestamp or current time
  const nowMs = referenceTimeMs || Date.now();
  const window24hMs = 24 * 60 * 60 * 1000;
  const cutoffMs = nowMs - window24hMs;

  // 1. Filter encounters within 24h window and non-null normalized_concept_id
  const validEncounters = encounters.filter(enc => {
    if (!enc.normalized_concept_id) return false;
    const encTimeMs = new Date(enc.timestamp).getTime();
    return encTimeMs >= cutoffMs;
  });

  // 2. Group by normalized_concept_id
  const groups: Record<string, RawEncounter[]> = {};
  for (const enc of validEncounters) {
    const conceptId = enc.normalized_concept_id!;
    if (!groups[conceptId]) {
      groups[conceptId] = [];
    }
    groups[conceptId].push(enc);
  }

  const activeClusters: Cluster[] = [];

  // 3. Evaluate cluster thresholds (case count >= 3, distinct clinics >= 2)
  for (const [conceptId, group] of Object.entries(groups)) {
    const caseCount = group.length;
    const distinctClinics = new Set(group.map(e => e.clinic_id));

    if (caseCount >= 3 && distinctClinics.size >= 2) {
      // Find window_start (earliest) and window_end (latest)
      const timestamps = group.map(e => new Date(e.timestamp).getTime());
      const windowStartMs = Math.min(...timestamps);
      const windowEndMs = Math.max(...timestamps);
      const conceptName = group[0].normalized_concept_name || 'Unknown Symptom Concept';

      activeClusters.push({
        cluster_id: conceptId,
        symptom_concept_name: conceptName,
        case_count: caseCount,
        clinics_involved: Array.from(distinctClinics),
        window_start: new Date(windowStartMs).toISOString(),
        window_end: new Date(windowEndMs).toISOString()
      });
    }
  }

  // Sort active clusters by window_end descending (most recently updated first)
  return activeClusters.sort((a, b) => new Date(b.window_end).getTime() - new Date(a.window_end).getTime());
}

/**
 * Computes historical cumulative case series per symptom concept over time.
 */
export function computeClusterHistory(encounters: RawEncounter[]): HistorySeriesItem[] {
  const valid = encounters
    .filter(e => e.normalized_concept_id !== null)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const cumulativeCounts: Record<string, number> = {};
  const series: HistorySeriesItem[] = [];

  for (const enc of valid) {
    const conceptId = enc.normalized_concept_id!;
    const conceptName = enc.normalized_concept_name || 'Unknown Concept';

    cumulativeCounts[conceptId] = (cumulativeCounts[conceptId] || 0) + 1;

    series.push({
      timestamp: enc.timestamp,
      symptom_concept_name: conceptName,
      cumulative_count: cumulativeCounts[conceptId]
    });
  }

  return series;
}
