export interface RawEncounter {
  encounter_id: string;
  clinic_id: string;
  clinic_name?: string;
  normalized_concept_id: string | null;
  normalized_concept_name: string | null;
  raw_symptom_text: string;
  timestamp: string;
}

export interface Clinic {
  id: string;
  name: string;
  area: string;
}

export interface Cluster {
  cluster_id: string;
  symptom_concept_name: string;
  case_count: number;
  clinics_involved: string[];
  window_start: string;
  window_end: string;
}

export interface DetailedEncounterItem {
  clinic_name: string;
  raw_symptom_text: string;
  normalized_concept_name: string;
  timestamp: string;
}

export interface ClusterDetailResponse {
  cluster_id: string;
  symptom_concept_name: string;
  encounters: DetailedEncounterItem[];
}

export interface HistorySeriesItem {
  timestamp: string;
  symptom_concept_name: string;
  cumulative_count: number;
}

export interface ApiErrorResponse {
  error: string;
}
