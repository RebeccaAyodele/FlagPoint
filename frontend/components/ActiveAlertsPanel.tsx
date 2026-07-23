'use client';

import { Cluster } from '@/lib/types';
import { AlertTriangle, Building2, Clock, ChevronRight } from 'lucide-react';

interface ActiveAlertsPanelProps {
  clusters: Cluster[];
  onSelectCluster: (clusterId: string) => void;
}

export default function ActiveAlertsPanel({ clusters, onSelectCluster }: ActiveAlertsPanelProps) {
  if (!clusters || clusters.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-muted/30 p-8 text-center shadow-sm">
        <div className="inline-flex p-3 rounded-full bg-muted/10 text-muted mb-3">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-ink">No active clusters detected</h3>
        <p className="text-muted mt-1 max-w-md mx-auto">
          All logged symptoms are within baseline thresholds. Clusters trigger when 3+ cases occur across 2+ distinct clinics within 24 hours.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {clusters.map((cluster) => {
        const startTime = new Date(cluster.window_start).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const endTime = new Date(cluster.window_end).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <div
            key={cluster.cluster_id}
            onClick={() => onSelectCluster(cluster.cluster_id)}
            className="bg-white rounded-lg border-2 border-alert shadow-md hover:shadow-lg transition-all cursor-pointer overflow-hidden group"
          >
            {/* Top Alert Banner */}
            <div className="bg-alert text-white px-5 py-2.5 flex items-center justify-between font-medium">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
                <span className="font-bold tracking-wide uppercase text-sm">
                  Active Epidemiological Signal
                </span>
              </div>
              <span className="text-xs font-mono bg-white/20 px-2.5 py-0.5 rounded">
                ID: {cluster.cluster_id}
              </span>
            </div>

            {/* Main Content */}
            <div className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                
                {/* Concept & Metadata */}
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-ink group-hover:text-primary transition-colors">
                    {cluster.symptom_concept_name}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                    <div className="flex items-center space-x-1.5 font-medium">
                      <Building2 className="w-4 h-4 text-primary" />
                      <span>{cluster.clinics_involved.length} Distinct Clinics Involved</span>
                    </div>

                    <div className="flex items-center space-x-1.5 font-mono text-xs">
                      <Clock className="w-4 h-4 text-muted" />
                      <span>Window: {startTime} – {endTime}</span>
                    </div>
                  </div>
                </div>

                {/* Big Metric Display */}
                <div className="flex items-center space-x-4 bg-background border border-muted/20 px-5 py-3 rounded-lg self-start md:self-auto">
                  <div className="text-center">
                    <div className="text-3xl font-bold font-mono text-alert">
                      {cluster.case_count}
                    </div>
                    <div className="text-xs font-medium text-muted uppercase tracking-wider">
                      Cases
                    </div>
                  </div>

                  <ChevronRight className="w-6 h-6 text-muted group-hover:translate-x-1 transition-transform" />
                </div>

              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
