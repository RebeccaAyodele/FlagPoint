export interface Clinic {
  id: string;
  name: string;
  area: string;
}

export interface ClinicListResponse {
  clinics: Clinic[];
}

export interface EncounterCreatePayload {
  clinic_id: string;
  symptom_text: string;
  temperature_c?: number;
  heart_rate_bpm?: number;
}

export interface NormalizedConcept {
  id: string;
  name: string;
}

export interface EncounterResponse {
  encounter_id: string;
  normalized_concept: NormalizedConcept | null;
  status: string;
  error?: string;
}

export interface Cluster {
  cluster_id: string;
  symptom_concept_name: string;
  case_count: number;
  clinics_involved: string[];
  window_start: string;
  window_end: string;
}

export interface ClusterListResponse {
  clusters: Cluster[];
}

export interface DetailedEncounter {
  clinic_name: string;
  raw_symptom_text: string;
  normalized_concept_name: string;
  timestamp: string;
}

export interface ClusterDetailResponse {
  cluster_id: string;
  symptom_concept_name: string;
  encounters: DetailedEncounter[];
}

export interface HistorySeriesItem {
  timestamp: string;
  symptom_concept_name: string;
  cumulative_count: number;
}

export interface ClusterHistoryResponse {
  series: HistorySeriesItem[];
}
