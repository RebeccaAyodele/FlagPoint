'use client';

import { useState, useEffect, useCallback } from 'react';
import { Cluster, HistorySeriesItem } from '@/lib/types';
import { getClusters, getClusterHistory } from '@/lib/api/clusters';
import ActiveAlertsPanel from '@/components/ActiveAlertsPanel';
import BuildingUpChart from '@/components/BuildingUpChart';
import ClusterDetailModal from '@/components/ClusterDetailModal';
import DemoBatchControl from '@/components/DemoBatchControl';
import { RefreshCw, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [historySeries, setHistorySeries] = useState<HistorySeriesItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchData = useCallback(async () => {
    try {
      const [clustersRes, historyRes] = await Promise.all([
        getClusters(),
        getClusterHistory(),
      ]);

      setClusters(clustersRes.clusters || []);
      setHistorySeries(historyRes.series || []);
      setError(null);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err: any) {
      // Error state routing through muted color per design system rules (PRD §6.2 / Design System)
      setError("couldn't load cluster data, retrying...");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Poll GET /api/clusters every 5 seconds per PRD §6.2
    const interval = setInterval(() => {
      fetchData();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Top Status & Presenter Control Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-muted/30 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-ink">Cluster Dashboard</h1>
          <p className="text-muted text-sm mt-1">
            Real-time cross-clinic syndromic surveillance & outbreak detector
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs font-mono text-muted bg-background px-4 py-2 rounded-lg border border-muted/20">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : 'text-muted'}`} />
          <span>Polling Node Backend (5s interval)</span>
          {lastUpdated && <span className="text-ink font-semibold">| Last: {lastUpdated}</span>}
        </div>
      </div>

      {/* Demo Batch Trigger Controller */}
      <DemoBatchControl onBatchAdvanced={fetchData} />

      {/* Error / Retrying Banner (Uses muted styling per design guide) */}
      {error && (
        <div className="p-4 bg-muted/10 border border-muted text-muted rounded-lg flex items-center space-x-2 font-mono text-sm shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && clusters.length === 0 && !error ? (
        <div className="bg-white rounded-xl border border-muted/30 p-12 text-center text-muted shadow-sm">
          <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="font-mono text-base font-medium">Initializing cluster detection telemetry...</p>
        </div>
      ) : (
        <>
          {/* Active Alerts Panel */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-ink flex items-center space-x-2">
              <span>Active Cluster Signals</span>
              <span className="text-xs font-mono bg-alert text-white px-2 py-0.5 rounded-full">
                {clusters.length} Active
              </span>
            </h2>
            <ActiveAlertsPanel
              clusters={clusters}
              onSelectCluster={(id) => setSelectedClusterId(id)}
            />
          </section>

          {/* Building-Up Accumulated Chart */}
          <section className="pt-4">
            <BuildingUpChart series={historySeries} />
          </section>
        </>
      )}

      {/* Detail View Modal */}
      <ClusterDetailModal
        clusterId={selectedClusterId}
        onClose={() => setSelectedClusterId(null)}
      />

    </div>
  );
}
