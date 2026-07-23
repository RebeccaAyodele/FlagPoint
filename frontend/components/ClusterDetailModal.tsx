'use client';

import { useEffect, useState } from 'react';
import { ClusterDetailResponse } from '@/lib/types';
import { getClusterDetail } from '@/lib/api/clusters';
import { X, Building2, Clock, FileText, CheckCircle2 } from 'lucide-react';

interface ClusterDetailModalProps {
  clusterId: string | null;
  onClose: () => void;
}

export default function ClusterDetailModal({ clusterId, onClose }: ClusterDetailModalProps) {
  const [data, setData] = useState<ClusterDetailResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clusterId) return;

    setLoading(true);
    setError(null);

    getClusterDetail(clusterId)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load cluster detail');
        setLoading(false);
      });
  }, [clusterId]);

  if (!clusterId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-xl border border-muted/30 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-primary text-white p-6 flex items-start justify-between">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-white/80">
              Cluster Deep Dive Detail
            </div>
            <h2 className="text-2xl font-bold mt-1">
              {data ? data.symptom_concept_name : `Cluster ${clusterId}`}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {loading && (
            <div className="py-12 text-center text-muted">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-3"></div>
              <p className="font-mono text-sm">Fetching underlying encounters...</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-alert/10 border border-alert text-alert rounded-lg font-medium text-center">
              {error}
            </div>
          )}

          {data && (
            <div>
              <div className="mb-4 text-sm text-muted">
                Showing all <strong>{data.encounters.length}</strong> patient encounters contributing to this cluster signal:
              </div>

              <div className="space-y-3">
                {data.encounters.map((enc, idx) => {
                  const formattedTime = new Date(enc.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-lg border border-muted/30 bg-background hover:border-primary/40 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 text-primary font-bold">
                          <Building2 className="w-4 h-4" />
                          <span>{enc.clinic_name}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-xs font-mono text-muted">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formattedTime}</span>
                        </div>
                      </div>

                      <div className="bg-white p-3 rounded border border-muted/20 text-sm space-y-1">
                        <div className="flex items-start space-x-2">
                          <FileText className="w-4 h-4 text-muted mt-0.5 shrink-0" />
                          <div>
                            <span className="font-semibold text-ink">Raw Symptom Report: </span>
                            <span className="italic text-ink/90">"{enc.raw_symptom_text}"</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 text-xs pt-1 border-t border-muted/10">
                          <CheckCircle2 className="w-3.5 h-3.5 text-confirm shrink-0" />
                          <span className="text-muted">HOLON Matched Concept: </span>
                          <span className="font-mono font-medium text-confirm">{enc.normalized_concept_name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-background px-6 py-4 border-t border-muted/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            Close Detail View
          </button>
        </div>

      </div>
    </div>
  );
}
