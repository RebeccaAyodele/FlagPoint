'use client';

import { useState, useEffect, FormEvent } from 'react';
import { Clinic, EncounterCreatePayload } from '@/lib/types';
import { getClinics, postEncounter } from '@/lib/api/fastapi';
import { ClipboardList, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function EncounterForm() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loadingClinics, setLoadingClinics] = useState<boolean>(true);
  const [clinicError, setClinicError] = useState<string | null>(null);

  // Form Fields State
  const [clinicId, setClinicId] = useState<string>('');
  const [symptomText, setSymptomText] = useState<string>('');
  const [temperatureC, setTemperatureC] = useState<string>('');
  const [heartRateBpm, setHeartRateBpm] = useState<string>('');

  // Submission State
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [matchedConcept, setMatchedConcept] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    getClinics()
      .then((res) => {
        setClinics(res.clinics || []);
        if (res.clinics && res.clinics.length > 0) {
          setClinicId(res.clinics[0].id);
        }
        setLoadingClinics(false);
      })
      .catch((err) => {
        setClinicError('Failed to load clinic list. Is FastAPI backend running on port 8000?');
        setLoadingClinics(false);
      });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setMatchedConcept(null);

    // Client side validation
    if (!clinicId || !symptomText.trim()) {
      setErrorMsg('Clinic selection and symptom description are required.');
      return;
    }

    setSubmitting(true);

    const payload: EncounterCreatePayload = {
      clinic_id: clinicId,
      symptom_text: symptomText.trim(),
      temperature_c: temperatureC ? parseFloat(temperatureC) : undefined,
      heart_rate_bpm: heartRateBpm ? parseFloat(heartRateBpm) : undefined,
    };

    try {
      const res = await postEncounter(payload);
      setSuccessMsg(`Encounter logged successfully (ID: ${res.encounter_id})`);
      setMatchedConcept(res.normalized_concept);

      // Clear form on success
      setSymptomText('');
      setTemperatureC('');
      setHeartRateBpm('');
    } catch (err: any) {
      // Keep form filled on error per PRD §6.1 / §11
      setErrorMsg(err.message || 'Failed to log encounter');
    } finally {
      setSubmitting(false);
    }
  };

  const isSubmitDisabled = submitting || !clinicId || !symptomText.trim() || loadingClinics;

  return (
    <div className="bg-white rounded-xl border border-muted/30 p-8 shadow-lg max-w-2xl mx-auto space-y-6">
      
      <div className="border-b border-muted/20 pb-4 flex items-center space-x-3">
        <div className="p-3 bg-primary/10 text-primary rounded-lg">
          <ClipboardList className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-ink">Patient Encounter Entry</h2>
          <p className="text-sm text-muted">
            Log patient symptom presentations across participating clinics
          </p>
        </div>
      </div>

      {clinicError && (
        <div className="p-4 bg-muted/10 border border-muted text-muted rounded-lg flex items-center space-x-2 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{clinicError}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-confirm/10 border border-confirm text-confirm rounded-lg space-y-1">
          <div className="flex items-center space-x-2 font-bold text-base">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
          {matchedConcept ? (
            <p className="text-xs font-mono pl-7">
              HOLON Concept Matched: <span className="underline">{matchedConcept.name}</span> (ID: {matchedConcept.id})
            </p>
          ) : (
            <p className="text-xs font-mono pl-7 text-muted">
              Note: Unmatched symptom description (saved for audit, excluded from cluster signal).
            </p>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-alert/10 border border-alert text-alert rounded-lg flex items-center space-x-2 text-sm font-medium">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Clinic Dropdown */}
        <div className="space-y-1.5">
          <label htmlFor="clinic-select" className="block text-sm font-bold text-ink">
            Clinic Facility <span className="text-alert">*</span>
          </label>
          <select
            id="clinic-select"
            value={clinicId}
            onChange={(e) => setClinicId(e.target.value)}
            disabled={loadingClinics || submitting}
            className="w-full px-4 py-3 rounded-lg border border-muted/40 bg-background text-ink font-medium focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-60"
          >
            {loadingClinics ? (
              <option value="">Loading clinics...</option>
            ) : (
              clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.area}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Symptom Description (Textarea) */}
        <div className="space-y-1.5">
          <label htmlFor="symptom-text" className="block text-sm font-bold text-ink">
            Symptom Description <span className="text-alert">*</span>
          </label>
          <textarea
            id="symptom-text"
            rows={4}
            value={symptomText}
            onChange={(e) => setSymptomText(e.target.value)}
            disabled={submitting}
            placeholder="Describe patient reported symptoms in free text (e.g. fever and watery stool for two days)"
            className="w-full px-4 py-3 rounded-lg border border-muted/40 bg-background text-ink font-medium focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-60 resize-y min-h-[100px]"
          />
          <p className="text-xs text-muted">
            Informally worded symptom text is normalized into standard clinical concepts by HOLON.
          </p>
        </div>

        {/* Vitals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="temp-input" className="block text-sm font-bold text-ink">
              Body Temperature (°C) <span className="text-muted font-normal">(Optional)</span>
            </label>
            <input
              id="temp-input"
              type="number"
              step="0.1"
              min="30"
              max="45"
              value={temperatureC}
              onChange={(e) => setTemperatureC(e.target.value)}
              disabled={submitting}
              placeholder="e.g. 38.5"
              className="w-full px-4 py-2.5 rounded-lg border border-muted/40 bg-background text-ink font-mono text-base focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hr-input" className="block text-sm font-bold text-ink">
              Resting Heart Rate (bpm) <span className="text-muted font-normal">(Optional)</span>
            </label>
            <input
              id="hr-input"
              type="number"
              step="1"
              min="30"
              max="220"
              value={heartRateBpm}
              onChange={(e) => setHeartRateBpm(e.target.value)}
              disabled={submitting}
              placeholder="e.g. 95"
              className="w-full px-4 py-2.5 rounded-lg border border-muted/40 bg-background text-ink font-mono text-base focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-60"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-3">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="w-full py-3.5 px-6 bg-primary hover:bg-primary/90 text-white font-bold text-lg rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Normalizing & Logging Encounter...</span>
              </>
            ) : (
              <span>Submit Patient Encounter</span>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
