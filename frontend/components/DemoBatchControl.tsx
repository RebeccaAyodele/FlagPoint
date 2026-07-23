'use client';

import { useState } from 'react';
import { advanceSeedBatch } from '@/lib/api/fastapi';
import { PlayCircle, CheckCircle2, AlertCircle } from 'lucide-react';

interface DemoBatchControlProps {
  onBatchAdvanced: () => void;
}

export default function DemoBatchControl({ onBatchAdvanced }: DemoBatchControlProps) {
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAdvance = async () => {
    setLoading(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const result = await advanceSeedBatch();
      if (result.message) {
        setStatusMsg(result.message);
      } else {
        setStatusMsg(`Advanced to Batch #${result.batch_number} (+${result.encounters_added} cluster encounters added)`);
      }
      onBatchAdvanced();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to advance demo batch');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-5 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-primary font-bold text-lg">
            <PlayCircle className="w-5 h-5" />
            <span>Live Presentation — Batch Sequence Control</span>
          </div>
          <p className="text-xs text-muted mt-0.5">
            Simulates incoming multi-clinic encounters batch-by-batch during the pitch (PRD §12).
          </p>
        </div>

        <button
          onClick={handleAdvance}
          disabled={loading}
          className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white font-medium rounded-lg shadow transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 shrink-0"
        >
          {loading ? (
            <>
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
              <span>Injecting Batch...</span>
            </>
          ) : (
            <>
              <PlayCircle className="w-5 h-5" />
              <span>Trigger Next Demo Batch</span>
            </>
          )}
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center space-x-2 text-sm text-confirm font-medium bg-confirm/10 p-2.5 rounded border border-confirm/30">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center space-x-2 text-sm text-alert font-medium bg-alert/10 p-2.5 rounded border border-alert/30">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
